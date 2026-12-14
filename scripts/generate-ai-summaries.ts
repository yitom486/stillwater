import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type {
  LocalizedAiSummary,
  PostAiSummary,
  PostType,
  SummaryLocale,
} from "../src/lib/content-types";

const IGNORED_DOCS = new Set([
  "README",
  "AGENTS",
  "CLAUDE",
  "LICENSE",
  "CONTRIBUTING",
  "CHANGELOG",
]);
const SUMMARY_LOCALES: SummaryLocale[] = ["zh", "en", "ja", "ko"];
const SUMMARY_CACHE_PATH = path.resolve("src/ai-summaries.json");

interface ProviderConfig {
  provider: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

function resolveContentRoot(): string {
  if (process.env.CONTENT_DIR) {
    return path.resolve(process.env.CONTENT_DIR);
  }
  const siblingRepo = path.resolve("../blog-content");
  if (existsSync(path.join(siblingRepo, "articles"))) {
    return siblingRepo;
  }
  return path.resolve("content");
}

function resolveProvider(): ProviderConfig | null {
  const explicitKey =
    process.env.AI_SUMMARY_API_KEY?.trim() ||
    process.env.OPENCODE_API_KEY?.trim();

  if (explicitKey) {
    const baseUrl = (
      process.env.AI_SUMMARY_BASE_URL?.trim() ||
      "https://opencode.ai/inference/go/openai/v1"
    ).replace(/\/+$/, "");
    const model =
      process.env.AI_SUMMARY_MODEL?.trim() || "deepseek-v4.1-flash";
    const provider =
      process.env.AI_SUMMARY_PROVIDER?.trim() ||
      (baseUrl.includes("opencode.ai") ? "opencode-go" : "openai-compatible");
    return { provider, baseUrl, apiKey: explicitKey, model };
  }

  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const cfToken =
    process.env.CLOUDFLARE_AI_API_TOKEN?.trim() ||
    process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (cfAccount && cfToken) {
    return {
      provider: "cloudflare-workers-ai",
      baseUrl: `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/v1`,
      apiKey: cfToken,
      model:
        process.env.AI_SUMMARY_MODEL?.trim() ||
        "@cf/qwen/qwen2.5-72b-instruct",
    };
  }

  return null;
}

function parseSourceFile(
  rawText: string,
  isHtml: boolean,
): { meta: Record<string, unknown>; body: string } {
  if (isHtml) {
    const commentFm = rawText.match(
      /^\uFEFF?\s*<!--\s*\r?\n(---[\s\S]*?\r?\n---)\s*\r?\n?-->\s*/,
    );
    if (commentFm?.[1]) {
      const parsed = matter(commentFm[1]);
      return {
        meta: (parsed.data ?? {}) as Record<string, unknown>,
        body: rawText.slice(commentFm[0].length).trim(),
      };
    }
  }
  const parsed = matter(rawText);
  return {
    meta: (parsed.data ?? {}) as Record<string, unknown>,
    body: parsed.content.trim(),
  };
}

function stripToPlainText(text: string, isHtml: boolean): string {
  const cleaned = isHtml
    ? text
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ")
    : text
        .replace(/```[\s\S]*?```/g, " [code] ")
        .replace(/<[A-Z][A-Za-z0-9]*[\s\S]*?\/>/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");

  return cleaned.replace(/\s+/g, " ").trim();
}

function walkContentFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkContentFiles(full, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      const stem = path.basename(entry.name, ext).toUpperCase();
      if (
        (ext === ".md" || ext === ".mdx" || ext === ".html") &&
        stem !== "INDEX" &&
        !IGNORED_DOCS.has(stem)
      ) {
        out.push(full);
      }
    }
  }
  return out;
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function normalizeLocaleBlock(value: unknown): LocalizedAiSummary | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  const tldr = typeof obj.tldr === "string" ? obj.tldr.trim() : "";
  const rawPoints = Array.isArray(obj.keyPoints) ? obj.keyPoints : [];
  const keyPoints = rawPoints
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);
  const readingNote =
    typeof obj.readingNote === "string" && obj.readingNote.trim()
      ? obj.readingNote.trim()
      : undefined;

  if (!tldr || keyPoints.length === 0) return null;
  return { tldr, keyPoints, ...(readingNote ? { readingNote } : {}) };
}

function hasAllLocales(entry: PostAiSummary | undefined): boolean {
  if (!entry?.locales) return false;
  return SUMMARY_LOCALES.every((loc) => Boolean(normalizeLocaleBlock(entry.locales[loc])));
}

function buildContextExcerpt(plainBody: string, budget = 14000): string {
  if (plainBody.length <= budget) return plainBody;
  const head = plainBody.slice(0, 5000);
  const tail = plainBody.slice(-4000);
  const midStart = 5000;
  const midSpan = plainBody.length - 9000;
  const sliceLen = 2500;
  const mid1Pos = midStart + Math.floor(midSpan * 0.25);
  const mid2Pos = midStart + Math.floor(midSpan * 0.65);
  const mid1 = plainBody.slice(mid1Pos, mid1Pos + sliceLen);
  const mid2 = plainBody.slice(mid2Pos, mid2Pos + sliceLen);
  return [
    head,
    "\n[... middle excerpt 1 ...]\n",
    mid1,
    "\n[... middle excerpt 2 ...]\n",
    mid2,
    "\n[... closing section ...]\n",
    tail,
  ].join("");
}

async function generateFourLanguageSummary(
  config: ProviderConfig,
  post: {
    postType: PostType;
    slug: string;
    title: string;
    excerpt: string;
    plainBody: string;
  },
): Promise<Record<SummaryLocale, LocalizedAiSummary>> {
  const isEssay = post.postType === "ideas";
  const toneGuide = isEssay
    ? "This is a reflective personal essay. Capture the central question and core observations concisely without sounding robotic or spoiling narrative endings."
    : "This is a technical engineering column article. Lead with the main engineering conclusion, architectural tradeoffs, and concrete practices grounded strictly in the text.";

  const systemPrompt = [
    "You are an editorial assistant for Stillwater, a technical engineering & digital garden blog.",
    toneGuide,
    "Rules:",
    "1. Stay 100% faithful to the source text. Never invent numbers, benchmarks, or claims not present in the article.",
    "2. Avoid stiff AI clichés (such as '本文主要探讨了', '综上所述', 'In conclusion', 'delve into'). Write crisp, natural, publishable prose.",
    "3. Return ONLY a valid JSON object with exactly 4 top-level keys: \"zh\", \"en\", \"ja\", \"ko\".",
    "4. Each locale value must match: { \"tldr\": string (1-2 concise sentences), \"keyPoints\": string[] (3-4 crisp bullet points), \"readingNote\": string (1 short sentence on who/why to read) }.",
  ].join("\n");

  const sampledBody = buildContextExcerpt(post.plainBody, 14000);
  const userPrompt = [
    `Title: ${post.title}`,
    post.excerpt ? `Excerpt: ${post.excerpt}` : "",
    `Type: ${post.postType}`,
    "--- SOURCE TEXT ---",
    sampledBody,
  ]
    .filter(Boolean)
    .join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };
  if (config.baseUrl.includes("opencode.ai")) {
    headers["x-opencode-session"] = `stillwater-summary-${post.slug}`;
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(90_000),
    headers,
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `HTTP ${response.status} from ${config.provider}: ${errText.slice(0, 240)}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(`Empty completion content from ${config.provider}`);
  }

  const parsed = extractJsonObject(content);
  if (!parsed) {
    throw new Error("Could not parse JSON object from model response");
  }

  const locales = {} as Record<SummaryLocale, LocalizedAiSummary>;
  for (const loc of SUMMARY_LOCALES) {
    const block = normalizeLocaleBlock(parsed[loc]);
    if (!block) {
      throw new Error(`Missing or invalid "${loc}" summary block`);
    }
    locales[loc] = block;
  }

  return locales;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const slugArg = args
    .find((a) => a.startsWith("--slug="))
    ?.slice("--slug=".length);
  const limitRaw = args
    .find((a) => a.startsWith("--limit="))
    ?.slice("--limit=".length);
  const maxPerRun = limitRaw ? Math.max(1, Number.parseInt(limitRaw, 10)) : 50;

  const config = resolveProvider();
  if (!config) {
    console.log(
      "[stillwater:ai] No AI credentials configured (OPENCODE_API_KEY / AI_SUMMARY_API_KEY / CLOUDFLARE_AI_API_TOKEN). Skipping summary generation.",
    );
    return;
  }

  const contentRoot = resolveContentRoot();
  const cache: Record<string, PostAiSummary> = existsSync(SUMMARY_CACHE_PATH)
    ? (JSON.parse(readFileSync(SUMMARY_CACHE_PATH, "utf-8")) as Record<
        string,
        PostAiSummary
      >)
    : {};

  const candidates: Array<{
    postType: PostType;
    slug: string;
    title: string;
    excerpt: string;
    plainBody: string;
    contentHash: string;
  }> = [];

  for (const postType of ["articles", "ideas"] as const) {
    const files = walkContentFiles(path.join(contentRoot, postType));
    for (const filePath of files) {
      const isHtml = path.extname(filePath).toLowerCase() === ".html";
      const rawText = readFileSync(filePath, "utf-8");
      const { meta, body } = parseSourceFile(rawText, isHtml);

      if (meta.status === "draft" || meta.status === "archived") continue;
      if (meta.ai_summary === false || meta.aiSummary === false) continue;

      const slug = typeof meta.slug === "string" ? meta.slug.trim() : "";
      if (!slug) continue;
      if (slugArg && slug !== slugArg) continue;

      const title =
        typeof meta.title === "string" && meta.title.trim()
          ? meta.title.trim()
          : path.basename(filePath, path.extname(filePath));
      const excerpt =
        typeof meta.excerpt === "string" ? meta.excerpt.trim() : "";
      const plainBody = stripToPlainText(body, isHtml);
      if (plainBody.length < 160) continue;

      const contentHash = createHash("sha256")
        .update(`${postType}\n${title}\n${excerpt}\n${plainBody}`)
        .digest("hex")
        .slice(0, 16);

      const existing = cache[slug];
      if (!force && existing?.contentHash === contentHash && hasAllLocales(existing)) {
        continue;
      }

      candidates.push({
        postType,
        slug,
        title,
        excerpt,
        plainBody,
        contentHash,
      });
    }
  }

  if (candidates.length === 0) {
    console.log(
      `[stillwater:ai] All published posts already have up-to-date 4-language summaries (${Object.keys(cache).length} cached).`,
    );
    return;
  }

  const envConcurrency = Number.parseInt(
    process.env.AI_SUMMARY_CONCURRENCY ?? "",
    10,
  );
  const targetConcurrency =
    Number.isFinite(envConcurrency) && envConcurrency > 0
      ? Math.min(20, envConcurrency)
      : 10;

  const batch = candidates.slice(0, maxPerRun);
  const concurrency = Math.min(targetConcurrency, batch.length);
  console.log(
    `[stillwater:ai] Generating 4-language summaries for ${batch.length}/${candidates.length} changed post(s) via ${config.provider} (${config.model}, concurrency=${concurrency})...`,
  );

  let updated = 0;
  let cursor = 0;

  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (cursor < batch.length) {
        const post = batch[cursor++]!;
        let lastErr: unknown;
        for (let attempt = 1; attempt <= 2; attempt += 1) {
          try {
            const locales = await generateFourLanguageSummary(config, post);
            cache[post.slug] = {
              contentHash: post.contentHash,
              provider: config.provider,
              model: config.model,
              generatedAt: new Date().toISOString(),
              locales,
            };
            updated += 1;
            console.log(`[stillwater:ai] ✓ ${post.slug}`);
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            if (attempt < 2) {
              await new Promise((resolve) =>
                setTimeout(resolve, 1500 + Math.floor(Math.random() * 1000)),
              );
            }
          }
        }
        if (lastErr) {
          console.warn(
            `[stillwater:ai] ⚠ Skipped ${post.slug}: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`,
          );
        }
      }
    }),
  );

  if (updated > 0) {
    const sorted: Record<string, PostAiSummary> = {};
    for (const key of Object.keys(cache).sort()) {
      sorted[key] = cache[key]!;
    }
    writeFileSync(
      SUMMARY_CACHE_PATH,
      `${JSON.stringify(sorted, null, 2)}\n`,
      "utf-8",
    );
    console.log(
      `[stillwater:ai] Saved ${updated} updated summary record(s) to src/ai-summaries.json`,
    );
  }
}

void main();
