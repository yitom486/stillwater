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
const PROMPT_VERSION = "v3-objective-brief";

interface ProviderConfig {
  provider: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  reasoningEffort?: string;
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
    const reasoningEffort =
      process.env.AI_SUMMARY_REASONING_EFFORT?.trim() ||
      (model.startsWith("deepseek") ? "high" : undefined);
    return { provider, baseUrl, apiKey: explicitKey, model, reasoningEffort };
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

export function isCategoryHidden(categoryDir: string): boolean {
  const indexPath = path.join(categoryDir, "index.md");
  if (!existsSync(indexPath)) return false;
  try {
    const parsed = matter(readFileSync(indexPath, "utf-8"));
    return Boolean((parsed.data as Record<string, unknown> | undefined)?.hidden);
  } catch {
    return false;
  }
}

export function walkContentFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  if (isCategoryHidden(dir)) return out;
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

export function extractJsonObject(raw: string): Record<string, unknown> | null {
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

export function hasValidSummaryLocales(entry: PostAiSummary | undefined): boolean {
  if (!entry || entry.promptVersion !== PROMPT_VERSION || !entry.locales) {
    return false;
  }
  return SUMMARY_LOCALES.every(
    (loc) => typeof entry.locales[loc] === "string" && entry.locales[loc].trim().length >= 20,
  );
}

function buildContextExcerpt(plainBody: string, budget = 16000): string {
  if (plainBody.length <= budget) return plainBody;
  const head = plainBody.slice(0, 6000);
  const tail = plainBody.slice(-4500);
  const midStart = 6000;
  const midSpan = plainBody.length - 10500;
  const sliceLen = 2750;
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

async function generateFourLanguageNotes(
  config: ProviderConfig,
  post: {
    postType: PostType;
    slug: string;
    title: string;
    excerpt: string;
    plainBody: string;
  },
  options: {
    attempt: number;
    reasoningEffort?: string;
    timeoutMs: number;
  },
): Promise<Record<SummaryLocale, string>> {
  const systemPrompt = [
    '请客观、理性、平实地梳理下面这篇文章，分别用中文（zh）、英文（en）、日文（ja）、韩文（ko）输出，放入 JSON 对象 {"zh": "...", "en": "...", "ja": "...", "ko": "..."}（每个值为自由格式的 Markdown）。',
    "",
    "原则：",
    "1. 直接就事论事陈述核心概念、主线逻辑与关键结论；不要夸赞、不要拍马屁、不要抒情或情绪化评价。",
    "2. 禁止出现“作者”“本文”“这篇文章”“读完”“我”“戳到”“金句”“挺诚实”“适合……阅读”等元话语与第一人称感想，直接陈述问题与观点本身。",
    "3. 格式与篇幅按内容自然组织，不套固定模板，不强行分段或凑条数。",
    "4. 若原文存在未展开的边界条件、隐含假设或论述缺口，客观补注一两句即可；没有则不必硬凑。",
    "5. 四种语言各自用自然、克制的母语书面表达完成。",
  ].join("\n");

  const sampledBody = buildContextExcerpt(post.plainBody, 16000);
  const userPrompt = [
    `标题：${post.title}`,
    post.excerpt ? `引言：${post.excerpt}` : "",
    "",
    sampledBody,
  ]
    .filter((line, idx) => idx === 2 || Boolean(line))
    .join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };
  if (config.baseUrl.includes("opencode.ai")) {
    headers["x-opencode-session"] = `stillwater-notes-${post.slug}-a${options.attempt}`;
  }

  const payload: Record<string, unknown> = {
    model: config.model,
    temperature: 0.35,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (options.reasoningEffort) {
    payload.reasoning_effort = options.reasoningEffort;
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(options.timeoutMs),
    headers,
    body: JSON.stringify(payload),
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

  const locales = {} as Record<SummaryLocale, string>;
  for (const loc of SUMMARY_LOCALES) {
    const raw = parsed[loc];
    if (typeof raw !== "string" || raw.trim().length < 20) {
      throw new Error(`Missing or invalid "${loc}" reader note`);
    }
    locales[loc] = raw.trim();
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
      "[stillwater:ai] No AI credentials configured (OPENCODE_API_KEY / AI_SUMMARY_API_KEY / CLOUDFLARE_AI_API_TOKEN). Skipping reader notes generation.",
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

  const activeSlugs = new Set<string>();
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

      const title =
        typeof meta.title === "string" && meta.title.trim()
          ? meta.title.trim()
          : path.basename(filePath, path.extname(filePath));
      const excerpt =
        typeof meta.excerpt === "string" ? meta.excerpt.trim() : "";
      const plainBody = stripToPlainText(body, isHtml);
      if (plainBody.length < 160) continue;

      activeSlugs.add(slug);
      if (slugArg && slug !== slugArg) continue;

      const contentHash = createHash("sha256")
        .update(`${postType}\n${title}\n${excerpt}\n${plainBody}`)
        .digest("hex")
        .slice(0, 16);

      const existing = cache[slug];
      if (!force && existing?.contentHash === contentHash && hasValidSummaryLocales(existing)) {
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

  let pruned = 0;
  if (!slugArg) {
    for (const cachedSlug of Object.keys(cache)) {
      if (!activeSlugs.has(cachedSlug)) {
        delete cache[cachedSlug];
        pruned += 1;
      }
    }
  }

  const persistCache = () => {
    const sorted: Record<string, PostAiSummary> = {};
    for (const key of Object.keys(cache).sort()) {
      sorted[key] = cache[key]!;
    }
    writeFileSync(
      SUMMARY_CACHE_PATH,
      `${JSON.stringify(sorted, null, 2)}\n`,
      "utf-8",
    );
  };

  if (candidates.length === 0) {
    if (pruned > 0) {
      persistCache();
      console.log(
        `[stillwater:ai] Pruned ${pruned} stale/hidden reader note(s) from src/ai-summaries.json (${Object.keys(cache).length} active).`,
      );
    } else {
      console.log(
        `[stillwater:ai] All published posts already have up-to-date ${PROMPT_VERSION} reader notes (${Object.keys(cache).length} cached).`,
      );
    }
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
    `[stillwater:ai] Generating ${PROMPT_VERSION} 4-language reader notes for ${batch.length}/${candidates.length} post(s) via ${config.provider} (${config.model}, effort=${config.reasoningEffort ?? "default"}, concurrency=${concurrency})...`,
  );

  const attemptPlans = [
    { reasoningEffort: config.reasoningEffort, timeoutMs: 180_000 },
    { reasoningEffort: config.reasoningEffort, timeoutMs: 210_000 },
    ...(config.reasoningEffort === "high"
      ? [{ reasoningEffort: "medium", timeoutMs: 180_000 }]
      : []),
  ];

  let updated = 0;
  let cursor = 0;

  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (cursor < batch.length) {
        const post = batch[cursor++]!;
        let lastErr: unknown;
        for (let idx = 0; idx < attemptPlans.length; idx += 1) {
          const attempt = idx + 1;
          const plan = attemptPlans[idx]!;
          try {
            const locales = await generateFourLanguageNotes(config, post, {
              attempt,
              reasoningEffort: plan.reasoningEffort,
              timeoutMs: plan.timeoutMs,
            });
            cache[post.slug] = {
              contentHash: post.contentHash,
              promptVersion: PROMPT_VERSION,
              provider: config.provider,
              model: config.model,
              ...(plan.reasoningEffort
                ? { reasoningEffort: plan.reasoningEffort }
                : {}),
              generatedAt: new Date().toISOString(),
              locales,
            };
            updated += 1;
            const suffix =
              plan.reasoningEffort && plan.reasoningEffort !== config.reasoningEffort
                ? ` (effort=${plan.reasoningEffort})`
                : "";
            console.log(`[stillwater:ai] ✓ ${post.slug}${suffix}`);
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            const msg = err instanceof Error ? err.message : String(err);
            if (attempt < attemptPlans.length) {
              console.warn(
                `[stillwater:ai] ↻ Retry ${post.slug} (attempt ${attempt}/${attemptPlans.length} failed: ${msg})`,
              );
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

  if (updated > 0 || pruned > 0) {
    persistCache();
    console.log(
      `[stillwater:ai] Saved ${updated} updated${pruned > 0 ? `, pruned ${pruned} stale` : ""} reader note(s) to src/ai-summaries.json (${Object.keys(cache).length} active)`,
    );
  }
}

if (import.meta.main) {
  void main();
}
