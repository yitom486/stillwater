import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { parseMarkdown } from "@tanstack/markdown";
import katex from "katex";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import { formulaPattern, summaryMath } from "../src/lib/summary-math";
import { parseSourceFile, publication, resolveContentRoot } from "./publication";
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
export const CLOUD_NOTES = path.resolve("src/ai-summaries.json");
const PROMPT_VERSION = "v4-objective-brief";
const MATH_PROMPT_VERSION = "v5-math";

interface ProviderConfig {
  provider: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  reasoningEffort?: string;
}

export function localProvider(env: NodeJS.ProcessEnv): ProviderConfig {
  const url = new URL(env.AI_SUMMARY_LOCAL_BASE_URL || "http://127.0.0.1:11434/v1");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("AI_SUMMARY_LOCAL_BASE_URL must point to a loopback HTTP endpoint");
  }
  const model = env.AI_SUMMARY_LOCAL_MODEL?.trim();
  if (!model) throw new Error("Set AI_SUMMARY_LOCAL_MODEL to an installed model or import a reviewed note with --import. No cloud request was made.");
  return {
    provider: "local",
    baseUrl: url.href.replace(/\/+$/, ""),
    apiKey: env.AI_SUMMARY_LOCAL_API_KEY?.trim() || "",
    model,
  };
}

function cloudProvider(): ProviderConfig | null {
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

// KaTeX includes both MathML and a visual HTML copy. Keep the TeX source once.
function readMathHtml(html: string) {
  type Node = DefaultTreeAdapterTypes.Node;
  function findTex(node: Node): string | undefined {
    if (!("childNodes" in node)) return;
    if (node.nodeName === "annotation" && "attrs" in node &&
        node.attrs.some(a => a.name === "encoding" && a.value === "application/x-tex")) {
      return node.childNodes.map(child => "value" in child ? child.value : "").join("").trim();
    }
    for (const child of node.childNodes) {
      const tex = findTex(child);
      if (tex) return tex;
    }
  }
  function read(node: Node): string {
    if ("value" in node) return node.value;
    if (!("childNodes" in node) || /^(script|style|noscript|svg|template)$/.test(node.nodeName)) return "";
    if ("attrs" in node) {
      const classes = node.attrs.find(a => a.name === "class")?.value.split(/\s+/) ?? [];
      const display = classes.includes("katex-display") ||
        node.attrs.some(a => a.name === "display" && a.value === "block");
      if (display || classes.includes("katex") || node.tagName === "math") {
        const tex = findTex(node);
        const marker = display ? "$$" : "$";
        if (tex) return marker + tex + marker;
      }
    }
    return node.childNodes.map(read).join(" ");
  }
  return read(parse(html)).replace(/\s+/g, " ").trim();
}

export function stripToPlainText(text: string, isHtml: boolean): string {
  if (isHtml && text.includes("application/x-tex")) return readMathHtml(text);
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
  return Boolean(parseSourceFile(readFileSync(indexPath, "utf8"), false).meta.hidden);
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

export function summaryVersion(body: string): string {
  if (!body.includes("$")) return PROMPT_VERSION;
  let hasMath = false;
  parseMarkdown(body, { allowHtml: false, extensions: [summaryMath(() => { hasMath = true; })] });
  return hasMath ? MATH_PROMPT_VERSION : PROMPT_VERSION;
}

export function validateSummaryMath(note: string, locale: SummaryLocale) {
  if (/[\b\f]/.test(note)) throw new Error("Invalid JSON escape in " + locale + " reader note");
  let count = 0;
  parseMarkdown(note, {
    allowHtml: false,
    extensions: [summaryMath((latex, displayMode) => {
      if (/[\r\t]/.test(latex)) throw new Error("Invalid JSON escape in " + locale + " formula");
      katex.renderToString(latex, { displayMode, throwOnError: true, trust: false, maxSize: 20 });
      count++;
    })],
  });
  if (!count) throw new Error("Missing delimited math in " + locale + " reader note");
  return count;
}

export function hasValidSummaryLocales(entry: PostAiSummary | undefined, version = PROMPT_VERSION): boolean {
  if (!entry || entry.promptVersion !== version || !entry.locales) {
    return false;
  }
  return SUMMARY_LOCALES.every(
    (loc) => typeof entry.locales[loc] === "string" && entry.locales[loc].trim().length >= 20,
  );
}

export function loadNotes(file: string): Record<string, PostAiSummary> {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

export function summaryPath(file: string) {
  return file.slice(0, -path.extname(file).length) + ".summary.yaml";
}

export function sourceDigest(source: string) {
  return createHash("sha256").update(source.replaceAll("\r\n", "\n")).digest("hex");
}

type NoteSource = { filePath: string; sourceSha256: string; promptVersion: string; contentHash: string };

export function readArticleNote(source: NoteSource): PostAiSummary | null {
  const file = summaryPath(source.filePath);
  if (!existsSync(file)) return null;
  try {
    const note = parseYaml(readFileSync(file, "utf8"), { maxAliasCount: 0 });
    if (typeof note?.author !== "string" || !note.author.trim()) throw new Error("Missing author");
    if (note.model !== undefined && (typeof note.model !== "string" || !note.model.trim())) {
      throw new Error("Invalid summary model");
    }
    if (note.sourceSha256 !== source.sourceSha256) {
      console.warn("[stillwater:ai] Review outdated summary: " + file);
      return null;
    }
    return {
      provider: "editorial",
      author: note.author.trim(),
      model: (note.model ?? note.author).trim(),
      contentHash: source.contentHash,
      promptVersion: source.promptVersion,
      locales: validateLocales(note.locales, source.promptVersion),
    };
  } catch (error) {
    throw new Error(file + ": " + (error as Error).message, { cause: error });
  }
}

function writeArticleNote(source: NoteSource, model: string, locales: PostAiSummary["locales"], author = model) {
  if (typeof author !== "string" || !author.trim()) throw new Error("Invalid summary author");
  const note = { author: author.trim(), model, sourceSha256: source.sourceSha256, locales };
  writeFileSync(summaryPath(source.filePath), stringifyYaml(note, { lineWidth: 0 }), "utf8");
}

export function summaryInput(postType: PostType, file: string, meta: Record<string, unknown>, body: string) {
  const title = typeof meta.title === "string" && meta.title.trim()
    ? meta.title.trim() : path.basename(file, path.extname(file));
  const summary = meta.excerpt ?? meta.summary ?? meta.description;
  const excerpt = typeof summary === "string" ? summary.trim() : "";
  const plainBody = stripToPlainText(body, path.extname(file).toLowerCase() === ".html");
  const contentHash = createHash("sha256")
    .update([postType, title, excerpt, plainBody].join("\n"))
    .digest("hex").slice(0, 16);
  return { title, excerpt, plainBody, contentHash, promptVersion: summaryVersion(plainBody) };
}

export function selectSummary(input: { contentHash: string; promptVersion: string }, ...notes: (PostAiSummary | undefined)[]) {
  return notes.find(note => note?.contentHash === input.contentHash &&
    hasValidSummaryLocales(note, input.promptVersion)) ?? null;
}

export function buildContextExcerpt(plainBody: string): string {
  if (plainBody.length <= 16000) return plainBody;
  const formulas = Array.from(plainBody.matchAll(formulaPattern));
  function excerpt(start: number, end: number) {
    for (const match of formulas) {
      const after = match.index + match[0].length;
      if (match.index < start && start < after) start = after;
      if (match.index < end && end < after) end = match.index;
    }
    return plainBody.slice(start, end);
  }
  const head = excerpt(0, 6000);
  const tail = excerpt(plainBody.length - 4500, plainBody.length);
  const midStart = 6000;
  const midSpan = plainBody.length - 10500;
  const sliceLen = 2750;
  const mid1Pos = midStart + Math.floor(midSpan * 0.25);
  const mid2Pos = midStart + Math.floor(midSpan * 0.65);
  const mid1 = excerpt(mid1Pos, mid1Pos + sliceLen);
  const mid2 = excerpt(mid2Pos, mid2Pos + sliceLen);
  const sampled = [
    head,
    "\n[... middle excerpt 1 ...]\n",
    mid1,
    "\n[... middle excerpt 2 ...]\n",
    mid2,
    "\n[... closing section ...]\n",
    tail,
  ].join("");
  // A long essay may have a single mathematical example outside all four slices.
  if (formulas.length && summaryVersion(sampled) !== MATH_PROMPT_VERSION) {
    const first = formulas[0];
    return sampled + "\n[...]\n" + excerpt(Math.max(0, first.index - 120), first.index + first[0].length + 120);
  }
  return sampled;
}

async function generateFourLanguageNotes(
  config: ProviderConfig,
  post: {
    postType: PostType;
    slug: string;
    title: string;
    excerpt: string;
    plainBody: string;
    promptVersion: string;
  },
  options: {
    attempt: number;
    reasoningEffort?: string;
    timeoutMs: number;
  },
): Promise<Pick<PostAiSummary, "model" | "locales">> {
  const systemPrompt = [
    '请深入理解下面这篇文章并提炼核心摘要，分别用中文（zh）、英文（en）、日文（ja）、韩文（ko）输出，放入 JSON 对象 {"zh": "...", "en": "...", "ja": "...", "ko": "..."}（每个值为自由格式的 Markdown）。',
    "",
    "要求：",
    "1. 归纳提炼而非流水账：先读透全文的深层命题、内在张力与真正落脚点，再按思想逻辑与关键洞察重构层次、突出重点（核心判断可加粗）；严禁按自然段顺序逐段压缩复述剧情、新闻过程或目录式流水账，也不要把列表短介换个说法敷衍了事。",
    "2. 体现对文章的真正理解：开篇直指全文最核心的问题意识与结论骨架，分节讲清最关键的观点、推理转折、取舍边界与最终落脚点；例子只精选最能击穿逻辑或标示转折的锚点，避免面面俱到地罗列全部情节。第一人称随笔可保留原文的克制语气与立场边界，但同样以提炼骨架与突出重点为主；技术文章直接交代要解决的根问题、核心机制、工程取舍与适用边界。忠于原文事实与不确定性，不拔高、不替作者补立场。",
    "3. 禁止添加模型自己的经历、感想、吹捧、鸡汤和导购腔。避免以下套话：",
    "   - 夸赞/情绪词：“深刻”“犀利”“一针见血”“通透”“发人深省”“醍醐灌顶”“戳中”“金句”“挺诚实”“精彩”“难得”“干货满满”“值得反复阅读”“强烈推荐”“适合……阅读”",
    "   - 元话语套话：“本文探讨了”“这篇文章”“作者指出”“文章认为”“读完”",
    "   请直接陈述问题、机制与观点本身。",
    "4. 四语自然表达：中、英、日、韩各自用流畅、克制的母语书面语独立完成，四语均遵守上述深度归纳、反流水账与去套话约束。",
    ...(post.promptVersion === MATH_PROMPT_VERSION ? [
      "5. 四种语言各自保留关键公式和变量，使用 KaTeX 支持的 LaTeX。行内公式写成 $X_n$，独立公式用 $$...$$ 并在前后留空行。不要用代码、裸下标或 Unicode 符号拼公式。无需抄录所有推导。",
      '6. 输出合法 JSON，公式中的反斜杠须转义。示例 {"zh":"设边长为 $s_n$。\\n\\n$$D_N=\\\\sum_{n=3}^{N}s_n$$"}。',
    ] : []),
  ].join("\n");

  const sampledBody = buildContextExcerpt(post.plainBody);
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
  };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  if (config.baseUrl.includes("opencode.ai")) {
    headers["x-opencode-session"] = `stillwater-notes-${post.slug}-a${options.attempt}`;
  }

  const payload: Record<string, unknown> = {
    model: config.model,
    temperature: 0.55,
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
    redirect: "error",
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
    model?: string;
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

  return {
    model: typeof data.model === "string" && data.model.trim() ? data.model.trim() : config.model,
    locales: validateLocales(parsed, post.promptVersion),
  };
}

export function validateLocales(parsed: Record<string, unknown>, promptVersion: string) {
  const locales = {} as Record<SummaryLocale, string>;
  for (const loc of SUMMARY_LOCALES) {
    const raw = parsed[loc];
    if (typeof raw !== "string" || raw.trim().length < 20) {
      throw new Error(`Missing or invalid "${loc}" reader note`);
    }
    if (promptVersion === MATH_PROMPT_VERSION) validateSummaryMath(raw, loc);
    locales[loc] = raw.trim();
  }

  return locales;
}

async function main() {
  const args = process.argv.slice(2);
  const cloud = args.includes("--cloud");
  const importing = args.includes("--import");
  const force = args.includes("--force") || importing;
  const slugArg = args
    .find((a) => a.startsWith("--slug="))
    ?.slice("--slug=".length);
  const limitRaw = args
    .find((a) => a.startsWith("--limit="))
    ?.slice("--limit=".length);
  const maxPerRun = limitRaw ? Math.max(1, Number.parseInt(limitRaw, 10)) : 50;

  if (importing && (!slugArg || cloud)) throw new Error("--import requires --slug and cannot use --cloud");
  const cache = cloud ? loadNotes(CLOUD_NOTES) : {};
  const contentRoot = resolveContentRoot();

  const now = Date.now();
  const activeSlugs = new Set<string>();
  const candidates: Array<NoteSource & {
    postType: PostType;
    slug: string;
    title: string;
    excerpt: string;
    plainBody: string;
  }> = [];

  for (const postType of ["articles", "ideas"] as const) {
    const files = walkContentFiles(path.join(contentRoot, postType));
    for (const filePath of files) {
      const isHtml = path.extname(filePath).toLowerCase() === ".html";
      const rawText = readFileSync(filePath, "utf-8");
      const { meta, body } = parseSourceFile(rawText, isHtml);

      if (path.relative(contentRoot, filePath).split(path.sep).length !== 3 ||
          !existsSync(path.join(path.dirname(filePath), "index.md"))) continue;
      if (!publication(meta, filePath, now).visible) continue;
      if (meta.ai_summary === false || meta.aiSummary === false) continue;

      const slug = typeof meta.slug === "string" ? meta.slug.trim() : "";
      if (!slug) continue;

      if (slugArg && slug !== slugArg) continue;
      const input = summaryInput(postType, filePath, meta, body);
      if (input.plainBody.length < 160) continue;

      activeSlugs.add(slug);
      const post = { postType, slug, filePath, sourceSha256: sourceDigest(rawText), ...input };
      if ((cloud || !force) && readArticleNote(post)) continue;
      if (cloud && !force && selectSummary(input, cache[slug])) continue;
      candidates.push(post);
    }
  }

  let pruned = 0;
  if (slugArg && !activeSlugs.has(slugArg)) throw new Error("No eligible published post for " + slugArg);
  if (cloud && !slugArg) {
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
      CLOUD_NOTES,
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
        "[stillwater:ai] All matched posts have up-to-date reader notes.",
      );
    }
    return;
  }

  if (importing) {
    const post = candidates[0]!;
    const data = JSON.parse(readFileSync(0, "utf8"));
    if (typeof data.model !== "string" || !data.model.trim()) throw new Error("A model name is required");
    writeArticleNote(post, data.model.trim(), validateLocales(data.locales, post.promptVersion), data.author);
    console.log("[stillwater:ai] Imported " + post.slug);
    return;
  }

  const config = cloud ? cloudProvider() : localProvider(process.env);
  if (!config) throw new Error("No cloud AI credentials configured.");
  const envConcurrency = Number.parseInt(
    process.env.AI_SUMMARY_CONCURRENCY ?? "",
    10,
  );
  const targetConcurrency =
    Number.isFinite(envConcurrency) && envConcurrency > 0
      ? Math.min(20, envConcurrency)
      : cloud ? 10 : 1;

  const batch = candidates.slice(0, maxPerRun);
  const concurrency = Math.min(targetConcurrency, batch.length);
  console.log(
    `[stillwater:ai] Generating 4-language reader notes for ${batch.length}/${candidates.length} post(s) via ${config.provider} (${config.model}, effort=${config.reasoningEffort ?? "default"}, concurrency=${concurrency})...`,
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
            const { locales, model } = await generateFourLanguageNotes(config, post, {
              attempt,
              reasoningEffort: plan.reasoningEffort,
              timeoutMs: plan.timeoutMs,
            });
            if (!cloud) {
              writeArticleNote(post, model, locales);
            } else cache[post.slug] = {
              contentHash: post.contentHash,
              promptVersion: post.promptVersion,
              provider: config.provider,
              model,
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
    if (cloud) persistCache();
    console.log(
      `[stillwater:ai] Saved ${updated} reader note(s) to ${cloud ? CLOUD_NOTES : "adjacent .summary.yaml files"}.`,
    );
  }
  if (updated < batch.length) process.exitCode = 1;
}

if (import.meta.main) {
  void main();
}
