import type { MiddlewareHandler } from "hono";
import type { WorkerEnv } from "../types";

export type RequestSurface = "api" | "feed" | "raw" | "html" | "ssr";

export interface TelemetryContext {
  requestId: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  sampled: boolean;
}

const TRACEPARENT_PATTERN =
  /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const ALL_ZERO_TRACE = "00000000000000000000000000000000";
const ALL_ZERO_SPAN = "0000000000000000";
const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|headless|lighthouse|pingdom|curl|wget|gptbot|claudebot|perplexitybot|oai-searchbot/i;

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

function parseSampleRate(raw?: string): number {
  if (!raw) return 1;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 1;
  return Math.max(0, Math.min(1, parsed));
}

function formatTraceparent(trace: TelemetryContext): string {
  return `00-${trace.traceId}-${trace.spanId}-${trace.sampled ? "01" : "00"}`;
}

function parseTraceContext(request: Request, sampleRate = 1): TelemetryContext {
  const requestId = request.headers.get("cf-ray") ?? crypto.randomUUID();
  const incoming = request.headers.get("traceparent")?.trim();
  const match = incoming ? TRACEPARENT_PATTERN.exec(incoming) : null;

  if (match) {
    const traceId = match[1]!.toLowerCase();
    const parentSpanId = match[2]!.toLowerCase();
    const flags = Number.parseInt(match[3]!, 16);
    if (traceId !== ALL_ZERO_TRACE && parentSpanId !== ALL_ZERO_SPAN) {
      return {
        requestId,
        traceId,
        spanId: randomHex(8),
        parentSpanId,
        sampled: (flags & 1) === 1,
      };
    }
  }

  return {
    requestId,
    traceId: randomHex(16),
    spanId: randomHex(8),
    sampled: sampleRate >= 1 || Math.random() < sampleRate,
  };
}

function resolveTracesUrl(rawEndpoint: string): string | null {
  try {
    const url = new URL(rawEndpoint.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.pathname.endsWith("/v1/traces")) {
      url.pathname = `${url.pathname.replace(/\/$/, "")}/v1/traces`;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function toOtlpAttributes(attrs: Record<string, string | number | boolean | undefined>) {
  const out: Array<{
    key: string;
    value: { stringValue?: string; intValue?: string; doubleValue?: number; boolValue?: boolean };
  }> = [];
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined) continue;
    if (typeof value === "string") out.push({ key, value: { stringValue: value } });
    else if (typeof value === "boolean") out.push({ key, value: { boolValue: value } });
    else if (typeof value === "number" && Number.isFinite(value)) {
      out.push(
        Number.isInteger(value)
          ? { key, value: { intValue: String(value) } }
          : { key, value: { doubleValue: value } },
      );
    }
  }
  return out;
}

async function exportStillwaterOtlpSpan(
  env: WorkerEnv | undefined,
  span: {
    name: string;
    trace: TelemetryContext;
    startTimeMs: number;
    endTimeMs: number;
    isError: boolean;
    errorMessage?: string;
    attributes: Record<string, string | number | boolean | undefined>;
  },
): Promise<void> {
  if (!span.trace.sampled || !env?.OTLP_ENDPOINT) return;
  const endpoint = resolveTracesUrl(env.OTLP_ENDPOINT);
  if (!endpoint) return;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (env.OTLP_AUTH_HEADER?.trim()) {
    headers.Authorization = env.OTLP_AUTH_HEADER.trim();
  }

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: toOtlpAttributes({
            "service.name": "stillwater",
            "cloud.provider": "cloudflare",
            "cloud.platform": "cloudflare.workers",
          }),
        },
        scopeSpans: [
          {
            scope: { name: "stillwater-otel", version: "1.0.0" },
            spans: [
              {
                traceId: span.trace.traceId,
                spanId: span.trace.spanId,
                ...(span.trace.parentSpanId ? { parentSpanId: span.trace.parentSpanId } : {}),
                name: span.name,
                kind: 2,
                startTimeUnixNano: String(BigInt(Math.max(0, Math.round(span.startTimeMs))) * 1_000_000n),
                endTimeUnixNano: String(BigInt(Math.max(0, Math.round(span.endTimeMs))) * 1_000_000n),
                attributes: toOtlpAttributes(span.attributes),
                status: {
                  code: span.isError ? 2 : 1,
                  ...(span.errorMessage ? { message: span.errorMessage } : {}),
                },
              },
            ],
          },
        ],
      },
    ],
  };

  try {
    await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // 导出失败不影响主请求
  }
}

function classifyRequest(pathname: string, accept: string): {
  surface: RequestSurface;
  slug?: string;
} {
  if (pathname.startsWith("/api/")) {
    const metricsMatch = /^\/api\/metrics\/([^/]+)/.exec(pathname);
    return { surface: "api", slug: metricsMatch?.[1] };
  }

  if (
    pathname === "/rss.xml" ||
    pathname === "/sitemap.xml" ||
    pathname === "/llms.txt" ||
    pathname === "/llms-full.txt"
  ) {
    return { surface: "feed" };
  }

  if (pathname.startsWith("/content-html/")) {
    const slug = pathname.slice("/content-html/".length).replace(/\.html$/i, "");
    return { surface: "html", slug: slug || undefined };
  }

  const rawMatch =
    /^\/posts\/(?:articles|ideas)\/([^/]+)(?:\/(?:raw|read|txt)(?:\/[^/]+)?|\.(?:md|txt))$/.exec(
      pathname,
    );
  if (rawMatch) {
    return { surface: "raw", slug: rawMatch[1] };
  }

  const postMatch = /^\/posts\/(?:articles|ideas)\/([^/]+)$/.exec(pathname);
  if (postMatch && postMatch[1] !== "categories") {
    const wantsRaw =
      (accept.includes("text/markdown") || accept.includes("text/plain")) &&
      !accept.includes("text/html");
    return {
      surface: wantsRaw ? "raw" : "ssr",
      slug: postMatch[1],
    };
  }

  return { surface: "ssr" };
}

function getCfMetadata(request: Request): {
  colo?: string;
  country?: string;
  asn?: number;
} {
  const cf = (request as Request & { cf?: Record<string, unknown> }).cf;
  if (!cf || typeof cf !== "object") return {};
  return {
    colo: typeof cf.colo === "string" ? cf.colo : undefined,
    country: typeof cf.country === "string" ? cf.country : undefined,
    asn: typeof cf.asn === "number" ? cf.asn : undefined,
  };
}

export interface TelemetryVariables {
  telemetry: TelemetryContext;
}

export const telemetryMiddleware: MiddlewareHandler<{
  Bindings: WorkerEnv;
  Variables: TelemetryVariables;
}> = async (c, next) => {
  const startTimeMs = Date.now();
  const start = performance.now();
  const trace = parseTraceContext(
    c.req.raw,
    parseSampleRate(c.env?.OTLP_SAMPLE_RATE),
  );
  c.set("telemetry", trace);

  const url = new URL(c.req.url);
  const accept = c.req.header("accept") ?? "";
  const userAgent = c.req.header("user-agent") ?? "";
  const { surface, slug } = classifyRequest(url.pathname, accept);
  const isBot = BOT_UA_PATTERN.test(userAgent);
  const cf = getCfMetadata(c.req.raw);

  let caughtError: unknown;

  try {
    await next();
  } catch (err) {
    caughtError = err;
    throw err;
  } finally {
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    const status = caughtError ? 500 : c.res.status;
    const cacheState = caughtError
      ? "ERROR"
      : (c.res.headers.get("x-sw-cache") ?? "BYPASS");

    if (!caughtError) {
      c.header("traceparent", formatTraceparent(trace));
      c.header("x-request-id", trace.requestId);
      c.header("x-trace-id", trace.traceId);
      c.header("server-timing", `total;dur=${durationMs}`);
    }

    const record: Record<string, unknown> = {
      event: "http.request",
      "service.name": "stillwater",
      "trace.id": trace.traceId,
      "span.id": trace.spanId,
      ...(trace.parentSpanId ? { "parent.span.id": trace.parentSpanId } : {}),
      "request.id": trace.requestId,
      "http.request.method": c.req.method,
      "url.path": url.pathname,
      "http.response.status_code": status,
      duration_ms: durationMs,
      "stillwater.surface": surface,
      "stillwater.cache": cacheState,
      ...(slug ? { "stillwater.slug": slug } : {}),
      "stillwater.is_bot": isBot,
      ...(cf.colo ? { "cloudflare.colo": cf.colo } : {}),
      ...(cf.country ? { "cloudflare.country": cf.country } : {}),
      ...(cf.asn ? { "cloudflare.asn": cf.asn } : {}),
    };

    if (caughtError) {
      record["error.type"] =
        caughtError instanceof Error ? caughtError.name : "UnknownError";
      record["error.message"] =
        caughtError instanceof Error
          ? caughtError.message
          : String(caughtError);
      console.error(record);
    } else if (status >= 500) {
      console.error(record);
    } else if (status >= 400) {
      console.warn(record);
    } else {
      console.log(record);
    }

    if (c.env?.OTLP_ENDPOINT && status !== 404) {
      const exportPromise = exportStillwaterOtlpSpan(c.env, {
        name: `${c.req.method} ${surface}`,
        trace,
        startTimeMs,
        endTimeMs: startTimeMs + durationMs,
        isError: Boolean(caughtError) || status >= 500,
        errorMessage:
          caughtError instanceof Error
            ? caughtError.message
            : caughtError
              ? String(caughtError)
              : undefined,
        attributes: {
          "http.request.method": c.req.method,
          "url.path": url.pathname,
          "http.response.status_code": status,
          "stillwater.surface": surface,
          "stillwater.cache": cacheState,
          ...(slug ? { "stillwater.slug": slug } : {}),
          "stillwater.is_bot": isBot,
          ...(cf.colo ? { "cloudflare.colo": cf.colo } : {}),
          ...(cf.country ? { "cloudflare.country": cf.country } : {}),
          ...(cf.asn ? { "cloudflare.asn": cf.asn } : {}),
        },
      });
      try {
        c.executionCtx.waitUntil(exportPromise);
      } catch {
        // non-Worker test runtime fallback
      }
    }
  }
};

export async function observeD1<T>(
  operation: string,
  slug: string,
  trace: TelemetryContext | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  const start = performance.now();
  try {
    const result = await fn();
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    console.log({
      event: "db.query",
      "service.name": "stillwater",
      ...(trace
        ? {
            "trace.id": trace.traceId,
            "parent.span.id": trace.spanId,
            "request.id": trace.requestId,
          }
        : {}),
      "db.system": "sqlite",
      "db.name": "stillwater-db",
      "db.operation.name": operation,
      "stillwater.slug": slug,
      duration_ms: durationMs,
      ok: true,
    });
    return result;
  } catch (err) {
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    console.error({
      event: "db.query",
      "service.name": "stillwater",
      ...(trace
        ? {
            "trace.id": trace.traceId,
            "parent.span.id": trace.spanId,
            "request.id": trace.requestId,
          }
        : {}),
      "db.system": "sqlite",
      "db.name": "stillwater-db",
      "db.operation.name": operation,
      "stillwater.slug": slug,
      duration_ms: durationMs,
      ok: false,
      "error.type": err instanceof Error ? err.name : "UnknownError",
      "error.message": err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
