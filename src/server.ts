import { Hono } from "hono";
import startHandler from "@tanstack/react-start/server-entry";
import { CONTENT_VERSION } from "./content-generated/data";
import {
  telemetryMiddleware,
  type TelemetryVariables,
} from "./server/middleware/telemetry";
import { apiRoutes } from "./server/routes/api";
import { feedRoutes } from "./server/routes/feeds";
import { rawPostRoutes } from "./server/routes/raw-posts";
import type { WorkerEnv } from "./server/types";

const HTML_CACHE_CONTROL =
  "public, max-age=0, must-revalidate, s-maxage=3600, stale-while-revalidate=86400";

const BLOCKED_SCANNER_RE =
  /^\/(?:\.env(?:[./_-].*)?|\.environment|\.git(?:\/.*|-credentials)?|\.vscode(?:\/.*)?|\.config(?:\/.*)?|\.travis\.yml|wp-(?:admin|login|content|includes)(?:\/.*)?|xmlrpc\.php|aws(?:_credentials\.php|\.env)|env(?:-config|\.production)\.js|config\.staging\.js|htdocs\.zip|backup\.tar\.gz)|(?:\.(?:php|asp|aspx|jsp))$/i;

const TRACKING_PARAMS = new Set(["fbclid", "gclid", "mc_cid", "mc_eid", "ref"]);

function isBlockedScannerPath(pathname: string): boolean {
  return BLOCKED_SCANNER_RE.test(pathname);
}

function getDefaultCache(): Cache | null {
  try {
    const cacheStorage = caches as CacheStorage & { default?: Cache };
    return cacheStorage.default ?? null;
  } catch {
    return null;
  }
}

function isCacheableHtmlRequest(request: Request, url: URL): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (url.pathname.startsWith("/_server")) return false;
  if (url.searchParams.has("_serverFn")) return false;
  return true;
}

function buildEdgeCacheKey(url: URL): Request {
  const cacheUrl = new URL(url.origin + url.pathname);
  // 仅 /search 与 /projects/* 的 HTML 依赖查询参数；其他页面忽略随机/追踪参数防止缓存碎片化。
  if (url.pathname === "/search" || url.pathname.startsWith("/projects/")) {
    const entries: Array<[string, string]> = [];
    for (const [key, value] of url.searchParams.entries()) {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || TRACKING_PARAMS.has(lower)) continue;
      entries.push([key, value]);
    }
    entries.sort(([aKey, aVal], [bKey, bVal]) =>
      aKey === bKey ? aVal.localeCompare(bVal) : aKey.localeCompare(bKey),
    );
    for (const [key, value] of entries) {
      cacheUrl.searchParams.append(key, value);
    }
  }
  cacheUrl.searchParams.set("__swv", CONTENT_VERSION);
  return new Request(cacheUrl.toString(), { method: "GET" });
}

const app = new Hono<{
  Bindings: WorkerEnv;
  Variables: TelemetryVariables;
}>();

app.use("*", telemetryMiddleware);

// Canonicalize www.ty1547.com -> ty1547.com
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname === "www.ty1547.com") {
    url.hostname = "ty1547.com";
    return c.redirect(url.toString(), 308);
  }
  return next();
});

app.route("/api", apiRoutes);
app.route("/", feedRoutes);
app.route("/", rawPostRoutes);

// Fall through to TanStack Start SSR for all HTML pages and server functions.
app.all("*", async (c) => {
  const url = new URL(c.req.url);
  if (isBlockedScannerPath(url.pathname)) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }
  const cacheable = isCacheableHtmlRequest(c.req.raw, url);
  const edgeCache = cacheable ? getDefaultCache() : null;
  const cacheKey = edgeCache ? buildEdgeCacheKey(url) : null;

  if (edgeCache && cacheKey) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("cache-control", HTML_CACHE_CONTROL);
      headers.set("vary", "Accept");
      headers.set("x-sw-cache", "HIT");
      return new Response(c.req.method === "HEAD" ? null : cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers,
      });
    }
  }

  const upstream = await startHandler.fetch(c.req.raw);
  const contentType = upstream.headers.get("content-type") ?? "";
  const canStore =
    cacheable &&
    upstream.status === 200 &&
    contentType.includes("text/html") &&
    !upstream.headers.has("set-cookie");

  if (!canStore) {
    return upstream;
  }

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.set("cache-control", HTML_CACHE_CONTROL);
  responseHeaders.set("vary", "Accept");
  responseHeaders.set("x-sw-cache", edgeCache ? "MISS" : "BYPASS");

  const response = new Response(
    c.req.method === "HEAD" ? null : upstream.body,
    {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    },
  );

  if (edgeCache && cacheKey && c.req.method === "GET") {
    const cacheHeaders = new Headers(upstream.headers);
    cacheHeaders.set("cache-control", HTML_CACHE_CONTROL);
    cacheHeaders.delete("vary");
    const toStore = new Response(response.clone().body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: cacheHeaders,
    });
    const putPromise = edgeCache.put(cacheKey, toStore).catch(() => {});
    try {
      c.executionCtx.waitUntil(putPromise);
    } catch {
      await putPromise;
    }
  }

  return response;
});

const worker: ExportedHandler<WorkerEnv> = {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};

export default worker;

export type { ApiRoutesType } from "./server/routes/api";
