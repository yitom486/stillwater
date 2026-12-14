import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { compile } from "@mdx-js/mdx";
import rehypeKatex from "rehype-katex";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkCjkFriendlyGfmStrikethrough from "remark-cjk-friendly-gfm-strikethrough";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import { parseMarkdown } from "@tanstack/markdown/parser";
import type {
  ContentCategory,
  ContentMedia,
  ContentPost,
  ContentTag,
  HtmlRenderMode,
  PostAiSummary,
  PostFormat,
  PostSortOrder,
  PostStatus,
  PostType,
  SearchDocument,
  TocHeading,
} from "../src/lib/content-types";

const IGNORED_DOCS = new Set([
  "README",
  "AGENTS",
  "CLAUDE",
  "LICENSE",
  "CONTRIBUTING",
  "CHANGELOG",
]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_POST_TYPES = new Set<PostType>(["articles", "ideas"]);
const VALID_SORT_ORDERS = new Set<PostSortOrder>([
  "published_at_desc",
  "published_at_asc",
  "title_asc",
  "title_desc",
]);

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

const contentRoot = resolveContentRoot();
const generatedDir = path.resolve("src/content-generated");
const generatedMdxDir = path.join(generatedDir, "mdx");
const publicMediaDir = path.resolve("public/content-media");
const publicHtmlDir = path.resolve("public/content-html");
const aiSummariesPath = path.resolve("src/ai-summaries.json");

function loadAiSummaries(): Record<string, PostAiSummary> {
  if (!existsSync(aiSummariesPath)) return {};
  try {
    return JSON.parse(readFileSync(aiSummariesPath, "utf8")) as Record<
      string,
      PostAiSummary
    >;
  } catch {
    return {};
  }
}

const aiSummariesMap = loadAiSummaries();

const articleExtensions = docsMarkdownExtensions();

function toPosix(p: string): string {
  return p.split(path.sep).join("/");
}

function isContentFile(relPosix: string): boolean {
  const parts = relPosix.split("/");
  if (parts.some((part) => part.startsWith("."))) return false;
  const ext = path.posix.extname(relPosix).toLowerCase();
  if (ext !== ".md" && ext !== ".mdx" && ext !== ".html") return false;
  const stem = path.posix.basename(relPosix, ext).toUpperCase();
  return !IGNORED_DOCS.has(stem);
}

function parseSourceFile(rawText: string, isHtml: boolean): { meta: Record<string, unknown>; body: string } {
  if (isHtml) {
    // Support HTML-comment wrapped frontmatter so standalone .html opens cleanly in any browser:
    // <!--\n---\ntitle: ...\nslug: ...\n---\n-->
    const commentFm = rawText.match(/^\uFEFF?\s*<!--\s*\r?\n(---[\s\S]*?\r?\n---)\s*\r?\n?-->\s*/);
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

function extractHtmlTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1]?.replace(/\s+/g, " ").trim() || null;
}

function extractHtmlPlainText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractHtmlHeadings(html: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const regex = /<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(html)) !== null) {
    const level = Number(match[1]);
    const attrs = match[2] ?? "";
    const title = extractHtmlPlainText(match[3] ?? "");
    if (!title) continue;
    const idMatch = attrs.match(/\bid=["']([^"']+)["']/i);
    const id = idMatch?.[1] || `section-${++idx}`;
    headings.push({ id, title, level });
  }
  return headings;
}

function buildHtmlBridgeScript(slug: string): string {
  const safeSlug = JSON.stringify(slug);
  return `<script data-stillwater-bridge="1">
(() => {
  const SLUG = ${safeSlug};
  const TOKENS = {
    light: {
      bg: "#f8f6f1",
      fg: "#1d2226",
      muted: "#646d73",
      primary: "#2d6a65",
      border: "#e3dfd6",
    },
    dark: {
      bg: "#0f1417",
      fg: "#e8e6e0",
      muted: "#8f9a9e",
      primary: "#63b3a6",
      border: "#232c31",
    },
  };
  const applyTheme = (theme, customTokens) => {
    if (theme !== "dark" && theme !== "light") return;
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    const palette = customTokens || TOKENS[theme];
    if (palette) {
      root.style.setProperty("--sw-theme", theme);
      if (palette.bg) root.style.setProperty("--sw-bg", palette.bg);
      if (palette.fg) root.style.setProperty("--sw-fg", palette.fg);
      if (palette.muted) root.style.setProperty("--sw-muted", palette.muted);
      if (palette.primary) root.style.setProperty("--sw-primary", palette.primary);
      if (palette.border) root.style.setProperty("--sw-border", palette.border);
    }
  };
  try {
    const initialTheme = new URLSearchParams(window.location.search).get("theme");
    if (initialTheme) applyTheme(initialTheme);
  } catch {}
  const ensureHeadingIds = () => {
    let idx = 0;
    document.querySelectorAll("h2, h3").forEach((el) => {
      if (!el.textContent || !el.textContent.trim()) return;
      if (!el.id) {
        el.id = "section-" + (++idx);
      }
    });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureHeadingIds);
  } else {
    ensureHeadingIds();
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "stillwater:theme") {
      applyTheme(msg.theme, msg.tokens);
    } else if (msg.type === "stillwater:scroll-to" && typeof msg.id === "string") {
      ensureHeadingIds();
      const el = document.getElementById(msg.id);
      if (!el) return;
      if (msg.mode === "internal") {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (window.parent && window.parent !== window) {
        const offsetTop = el.getBoundingClientRect().top + window.scrollY;
        window.parent.postMessage(
          { type: "stillwater:scroll-offset", slug: SLUG, offsetTop },
          window.location.origin
        );
      }
    } else if (msg.type === "stillwater:scroll-top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  // Prevent iframe inception: keep #anchors inside the iframe, send internal links to _top,
  // and open external links in a new tab.
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!target || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const rawHref = target.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;
    if (target.getAttribute("target")) return;
    try {
      const url = new URL(rawHref, window.location.href);
      if (url.origin !== window.location.origin) {
        event.preventDefault();
        window.open(url.href, "_blank", "noopener,noreferrer");
      } else if (window.top && window.top !== window) {
        event.preventDefault();
        window.top.location.href = url.href;
      }
    } catch {}
  });

  if (window.parent && window.parent !== window) {
    let lastHeight = 0;
    let readySent = false;
    const reportHeight = () => {
      const body = document.body;
      const docEl = document.documentElement;
      const height = Math.max(
        body ? body.scrollHeight : 0,
        body ? body.offsetHeight : 0,
        docEl ? docEl.scrollHeight : 0
      );
      if (!readySent) {
        readySent = true;
        window.parent.postMessage({ type: "stillwater:ready", slug: SLUG }, window.location.origin);
      }
      if (height > 0 && Math.abs(height - lastHeight) > 2) {
        lastHeight = height;
        window.parent.postMessage({ type: "stillwater:height", slug: SLUG, height }, window.location.origin);
      }
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(reportHeight) : null;
    if (ro && document.documentElement) ro.observe(document.documentElement);
    window.addEventListener("load", reportHeight);
    window.addEventListener("resize", reportHeight);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", reportHeight);
    } else {
      reportHeight();
    }
    setTimeout(reportHeight, 250);
    setTimeout(reportHeight, 1000);
  }
})();
</script>`;
}

function processHtmlDocument(
  html: string,
  sourceRel: string,
  slug: string,
  sourceToUrl: Map<string, string>,
): string {
  // Rewrite relative src="..." attributes (images, scripts, media) inside the content repo.
  let output = html.replace(
    /\b(src|poster)=["']([^"']+)["']/gi,
    (full, attr: string, rawVal: string) => {
      if (
        rawVal.startsWith("http://") ||
        rawVal.startsWith("https://") ||
        rawVal.startsWith("/") ||
        rawVal.startsWith("data:") ||
        rawVal.startsWith("#")
      ) {
        return full;
      }
      const media = copyRelativeAsset(sourceRel, rawVal);
      return media ? `${attr}="${media.url}"` : full;
    },
  );

  // Rewrite relative href="..." links pointing to sibling .md/.mdx/.html posts.
  output = output.replace(/\bhref=["']([^"']+)["']/gi, (full, rawHref: string) => {
    if (
      rawHref.startsWith("http://") ||
      rawHref.startsWith("https://") ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:") ||
      rawHref.startsWith("/")
    ) {
      return full;
    }
    const [hrefPath, anchor] = rawHref.split("#");
    if (!hrefPath) return full;
    if (hrefPath.endsWith(".md") || hrefPath.endsWith(".mdx") || hrefPath.endsWith(".html")) {
      const resolved = path.posix.normalize(
        path.posix.join(path.posix.dirname(sourceRel), decodeURIComponent(hrefPath)),
      );
      const targetUrl = sourceToUrl.get(resolved);
      if (targetUrl) {
        return `href="${targetUrl}${anchor ? `#${anchor}` : ""}"`;
      }
    }
    const asset = copyRelativeAsset(sourceRel, hrefPath);
    if (asset && asset.url !== hrefPath) {
      return `href="${asset.url}${anchor ? `#${anchor}` : ""}"`;
    }
    return full;
  });

  const bridge = buildHtmlBridgeScript(slug);
  if (/<\/body>/i.test(output)) {
    return output.replace(/<\/body>/i, `${bridge}\n</body>`);
  }
  return `${output}\n${bridge}`;
}

function walkFiles(dir: string, root: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, root, out);
    } else if (entry.isFile()) {
      const rel = toPosix(path.relative(root, full));
      if (isContentFile(rel)) out.push(rel);
    }
  }
  return out;
}

function guessMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".svg":
      return "image/svg+xml";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    default:
      return "application/octet-stream";
  }
}

function copyRelativeAsset(sourceFileRel: string, rawAssetPath: string): ContentMedia | null {
  if (!rawAssetPath) return null;
  if (
    rawAssetPath.startsWith("http://") ||
    rawAssetPath.startsWith("https://") ||
    rawAssetPath.startsWith("/") ||
    rawAssetPath.startsWith("data:")
  ) {
    return {
      id: rawAssetPath,
      url: rawAssetPath,
      mimeType: guessMimeType(rawAssetPath.split("?")[0] ?? rawAssetPath),
    };
  }

  const sourceDir = path.dirname(path.join(contentRoot, sourceFileRel));
  const resolved = path.resolve(sourceDir, decodeURIComponent(rawAssetPath));
  if (
    !resolved.startsWith(contentRoot + path.sep) ||
    !existsSync(resolved) ||
    !statSync(resolved).isFile()
  ) {
    return null;
  }

  const bytes = readFileSync(resolved);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const ext = path.extname(resolved).toLowerCase();
  const base =
    path
      .basename(resolved, ext)
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "asset";
  const outputName = `${base}-${hash}${ext}`;
  mkdirSync(publicMediaDir, { recursive: true });
  writeFileSync(path.join(publicMediaDir, outputName), bytes);
  const url = `/content-media/${outputName}`;
  return {
    id: url,
    url,
    mimeType: guessMimeType(resolved),
  };
}

function estimateReadingTime(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[#>*_\-\[\]()]/g, " ");
  const cjkCount = (plain.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latinCount = (plain.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) ?? []).length;
  const minutes = Math.ceil(cjkCount / 320 + latinCount / 220);
  return Math.max(1, minutes);
}

function extractExcerpt(markdown: string, explicit?: unknown): string {
  if (typeof explicit === "string" && explicit.trim()) {
    return explicit.trim();
  }
  const plain = markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/^#+\s+/gm, "")
    .replace(/^>\s*/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > 180 ? `${plain.slice(0, 177)}...` : plain;
}

function parseDateIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return null;
}

function readGitDates(relPosix: string): { createdAt: string; updatedAt: string } {
  const now = new Date().toISOString();
  try {
    const out = execFileSync(
      "git",
      ["-C", contentRoot, "log", "--format=%cI", "--", relPosix],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    )
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    if (out.length > 0) {
      return {
        updatedAt: out[0] ?? now,
        createdAt: out[out.length - 1] ?? now,
      };
    }
  } catch {
    // Fallback when contentRoot is not a git repo.
  }
  const stat = statSync(path.join(contentRoot, relPosix));
  const mtime = stat.mtime.toISOString();
  return { createdAt: mtime, updatedAt: mtime };
}

function containsMathSyntax(source: string): boolean {
  const withoutFenced = source.replace(/```[\s\S]*?```/g, "");
  const withoutInline = withoutFenced.replace(/`[^`\n]*`/g, "");
  return /\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\\\n])+(?<!\s)\$/.test(withoutInline);
}

function stripLeadingMarkdownHeading(source: string): string {
  const lines = source.split(/\r?\n/);
  let index = 0;
  while (index < lines.length && lines[index]?.trim() === "") {
    index += 1;
  }
  if (/^#\s+/.test(lines[index] ?? "")) {
    index += 1;
    while (index < lines.length && lines[index]?.trim() === "") {
      index += 1;
    }
    return lines.slice(index).join("\n");
  }
  return source;
}

function convertHtmlStyleToJsx(mdx: string): string {
  return mdx.replace(/style="([^"]*)"/g, (_match, styleStr: string) => {
    const styles = styleStr
      .split(";")
      .filter((s) => s.trim())
      .map((s) => {
        const [key, value] = s.split(":").map((p) => p.trim());
        if (!key || !value) return "";
        const camelKey = key.replace(/-([a-z])/g, (g) => g[1]!.toUpperCase());
        return `${camelKey}: '${value}'`;
      })
      .filter(Boolean)
      .join(", ");
    return `style={{ ${styles} }}`;
  });
}

function rewriteMarkdownLinksAndImages(
  markdown: string,
  sourceRel: string,
  sourceToUrl: Map<string, string>,
): string {
  let output = markdown.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g,
    (full, alt, href, title) => {
      const media = copyRelativeAsset(sourceRel, href);
      return media && media.url !== href ? `![${alt}](${media.url}${title ?? ""})` : full;
    },
  );

  output = output.replace(/(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label, rawHref) => {
    if (
      rawHref.startsWith("http://") ||
      rawHref.startsWith("https://") ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("/")
    ) {
      return full;
    }
    const [hrefPath, anchor] = rawHref.split("#");
    if (!hrefPath || (!hrefPath.endsWith(".md") && !hrefPath.endsWith(".mdx") && !hrefPath.endsWith(".html"))) {
      return full;
    }
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(sourceRel), decodeURIComponent(hrefPath)),
    );
    const targetUrl = sourceToUrl.get(resolved);
    if (!targetUrl) return full;
    return `[${label}](${targetUrl}${anchor ? `#${anchor}` : ""})`;
  });

  return output;
}

function normalizeTagSlug(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

async function buildContent() {
  if (!existsSync(contentRoot)) {
    throw new Error(`Content directory not found: ${contentRoot}`);
  }

  const contractFile = path.join(contentRoot, ".content-contract.json");
  let strictContract = false;
  if (existsSync(contractFile)) {
    const contract = JSON.parse(readFileSync(contractFile, "utf8")) as { version?: number };
    strictContract = contract.version === 1;
  }

  const files = walkFiles(contentRoot, contentRoot).sort();
  const errors: string[] = [];

  const parsedEntries: Array<{
    rel: string;
    postType: PostType;
    categoryDir: string;
    fileName: string;
    isIndex: boolean;
    meta: Record<string, unknown>;
    body: string;
  }> = [];

  const categorySlugSeen = new Map<string, string>();
  const postSlugSeen = new Map<string, string>();
  const reservedUrls = new Map<string, string>([
    ["/posts/articles/categories", "reserved category listing"],
    ["/posts/ideas/categories", "reserved category listing"],
  ]);

  for (const rel of files) {
    const parts = rel.split("/");
    const [rawPostType, categoryDir, fileName] = parts;
    if (
      parts.length !== 3 ||
      !rawPostType ||
      !categoryDir ||
      !fileName ||
      !VALID_POST_TYPES.has(rawPostType as PostType)
    ) {
      errors.push(`${rel}: expected articles/<category>/<file> or ideas/<category>/<file>`);
      continue;
    }
    const postType = rawPostType as PostType;
    const isIndex = fileName === "index.md";
    if (fileName.toLowerCase() === "index.md" && !isIndex) {
      errors.push(`${rel}: category index must be named index.md`);
      continue;
    }

    const rawText = readFileSync(path.join(contentRoot, rel), "utf8");
    const isHtml = fileName.toLowerCase().endsWith(".html");
    const parsed = parseSourceFile(rawText, isHtml);
    const meta = parsed.meta;
    const slug = meta.slug;
    const limit = isIndex ? 100 : 200;

    if (strictContract) {
      if (typeof slug !== "string" || !SLUG_RE.test(slug) || slug.length > limit) {
        errors.push(
          `${rel}: explicit slug required (lowercase letters, digits, hyphens; max ${limit})`,
        );
        continue;
      }
    }

    const effectiveSlug =
      typeof slug === "string" && slug.trim()
        ? slug.trim()
        : path.posix.basename(fileName, path.posix.extname(fileName)).toLowerCase();

    if (isIndex) {
      const key = `${postType}:${effectiveSlug}`;
      if (categorySlugSeen.has(key)) {
        errors.push(
          `${rel}: duplicate category slug '${effectiveSlug}', also used by ${categorySlugSeen.get(key)}`,
        );
        continue;
      }
      categorySlugSeen.set(key, rel);
    } else {
      if (postSlugSeen.has(effectiveSlug)) {
        errors.push(
          `${rel}: duplicate post slug '${effectiveSlug}', also used by ${postSlugSeen.get(effectiveSlug)}`,
        );
        continue;
      }
      postSlugSeen.set(effectiveSlug, rel);
    }

    const url = isIndex
      ? `/posts/${postType}/categories/${effectiveSlug}`
      : `/posts/${postType}/${effectiveSlug}`;
    if (reservedUrls.has(url)) {
      errors.push(`${rel}: duplicate/reserved URL ${url}, conflicts with ${reservedUrls.get(url)}`);
      continue;
    }
    reservedUrls.set(url, rel);

    parsedEntries.push({
      rel,
      postType,
      categoryDir,
      fileName,
      isIndex,
      meta: { ...meta, slug: effectiveSlug },
      body: parsed.body,
    });
  }

  const indexMap = new Map<string, (typeof parsedEntries)[number]>();
  for (const entry of parsedEntries) {
    if (entry.isIndex) {
      indexMap.set(`${entry.postType}/${entry.categoryDir}`, entry);
    }
  }

  for (const entry of parsedEntries) {
    if (!entry.isIndex && !indexMap.has(`${entry.postType}/${entry.categoryDir}`)) {
      errors.push(`${entry.rel}: missing category index ${entry.postType}/${entry.categoryDir}/index.md`);
    }
  }

  if (errors.length > 0) {
    console.error("Content contract validation failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
    process.exit(1);
  }

  rmSync(publicMediaDir, { recursive: true, force: true });
  rmSync(publicHtmlDir, { recursive: true, force: true });
  rmSync(generatedMdxDir, { recursive: true, force: true });
  mkdirSync(generatedMdxDir, { recursive: true });

  const sourceToUrl = new Map<string, string>();
  for (const entry of parsedEntries) {
    const slug = String(entry.meta.slug);
    sourceToUrl.set(
      entry.rel,
      entry.isIndex
        ? `/posts/${entry.postType}/categories/${slug}`
        : `/posts/${entry.postType}/${slug}`,
    );
  }

  const categoriesByKey = new Map<string, ContentCategory>();
  for (const entry of parsedEntries) {
    if (!entry.isIndex) continue;
    const slug = String(entry.meta.slug);
    const rawSort = typeof entry.meta.post_sort === "string" ? entry.meta.post_sort : "published_at_desc";
    const postSortOrder: PostSortOrder = VALID_SORT_ORDERS.has(rawSort as PostSortOrder)
      ? (rawSort as PostSortOrder)
      : "published_at_desc";

    const rawCover = typeof entry.meta.cover === "string" ? entry.meta.cover : null;
    const coverMedia = rawCover ? copyRelativeAsset(entry.rel, rawCover) : null;

    const rawIcon = typeof entry.meta.icon === "string" ? entry.meta.icon.trim() : null;
    let icon: ContentMedia | null = null;
    let iconPreset: string | null = null;
    if (rawIcon) {
      if (rawIcon.includes("/") || /\.(svg|png|jpe?g|webp|gif)$/i.test(rawIcon)) {
        icon = copyRelativeAsset(entry.rel, rawIcon);
      } else {
        iconPreset = rawIcon;
      }
    }

    const sortOrderRaw = entry.meta.order ?? entry.meta.sort;
    const sortOrder = typeof sortOrderRaw === "number" ? sortOrderRaw : 99;
    const isActive = !Boolean(entry.meta.hidden);

    categoriesByKey.set(`${entry.postType}/${entry.categoryDir}`, {
      id: `${entry.postType}:${slug}`,
      postType: entry.postType,
      slug,
      name:
        typeof entry.meta.title === "string" && entry.meta.title.trim()
          ? entry.meta.title.trim()
          : entry.categoryDir,
      excerpt: extractExcerpt(entry.body, entry.meta.excerpt ?? entry.meta.summary),
      description: stripLeadingMarkdownHeading(entry.body),
      iconPreset,
      icon,
      coverMedia,
      coverMediaId: coverMedia?.id ?? null,
      sortOrder,
      postSortOrder,
      isFeatured:
        entry.meta.featured !== undefined || entry.meta.is_featured !== undefined
          ? Boolean(entry.meta.featured ?? entry.meta.is_featured)
          : isActive,
      isActive,
      postCount: 0,
      sourceDir: `${entry.postType}/${entry.categoryDir}`,
    });
  }

  const posts: ContentPost[] = [];
  const mdxModuleSlugs: string[] = [];

  for (const entry of parsedEntries) {
    if (entry.isIndex) continue;
    const category = categoriesByKey.get(`${entry.postType}/${entry.categoryDir}`)!;
    const slug = String(entry.meta.slug);
    const rawStatus = typeof entry.meta.status === "string" ? entry.meta.status.toLowerCase() : "published";
    const status: PostStatus =
      rawStatus === "draft" || rawStatus === "archived" ? rawStatus : "published";

    const isHtmlFile = entry.fileName.toLowerCase().endsWith(".html");
    const isMdxFile = entry.fileName.toLowerCase().endsWith(".mdx");
    const enableJsx = !isHtmlFile && (Boolean(entry.meta.enable_jsx) || isMdxFile);

    let htmlUrl: string | null = null;
    let htmlRenderMode: HtmlRenderMode | null = null;
    let rewrittenMarkdown = "";
    let document = parseMarkdown("", { extensions: articleExtensions, allowHtml: true });
    let headings: TocHeading[] = [];
    let usesMdxModule = false;

    if (isHtmlFile) {
      const rawMode = typeof entry.meta.render_mode === "string" ? entry.meta.render_mode.toLowerCase() : "immersive";
      htmlRenderMode = rawMode === "fullpage" ? "fullpage" : "immersive";
      const processedHtml = processHtmlDocument(entry.body, entry.rel, slug, sourceToUrl);
      if (status === "published") {
        mkdirSync(publicHtmlDir, { recursive: true });
        writeFileSync(path.join(publicHtmlDir, `${slug}.html`), processedHtml, "utf8");
        htmlUrl = `/content-html/${slug}.html`;
      }
      headings = extractHtmlHeadings(entry.body);
      rewrittenMarkdown = extractHtmlPlainText(entry.body);
    } else {
      rewrittenMarkdown = rewriteMarkdownLinksAndImages(entry.body, entry.rel, sourceToUrl);
      const parsedDoc = parseMarkdown(rewrittenMarkdown, {
        extensions: articleExtensions,
        allowHtml: true,
      });

      const firstChild = parsedDoc.children[0];
      const shouldStripLeadingH1 = firstChild?.type === "heading" && firstChild.depth === 1;
      document = shouldStripLeadingH1
        ? { ...parsedDoc, children: parsedDoc.children.slice(1) }
        : parsedDoc;
      const removedId = shouldStripLeadingH1 && firstChild?.type === "heading" ? firstChild.id : undefined;

      headings = (document.headings ?? [])
        .filter((h) => !shouldStripLeadingH1 || h.id !== removedId)
        .map((h) => ({ id: h.id, title: h.text, level: h.level }));

      const needsMdxModule = enableJsx || containsMathSyntax(rewrittenMarkdown);
      if (needsMdxModule && status === "published") {
        try {
          const prepared = convertHtmlStyleToJsx(stripLeadingMarkdownHeading(rewrittenMarkdown));
          const compiled = await compile(prepared, {
            outputFormat: "program",
            jsxImportSource: "react",
            remarkPlugins: [
              remarkGfm,
              remarkMath,
              remarkCjkFriendly,
              remarkCjkFriendlyGfmStrikethrough,
            ],
            rehypePlugins: [rehypeKatex],
          });
          const fileBody = `// @ts-nocheck\n${String(compiled)}`;
          writeFileSync(path.join(generatedMdxDir, `${slug}.js`), fileBody, "utf8");
          mdxModuleSlugs.push(slug);
          usesMdxModule = true;
        } catch (err) {
          console.warn(`[stillwater] MDX compile fallback for ${entry.rel}:`, (err as Error).message);
        }
      }
    }

    const format: PostFormat = isHtmlFile ? "html" : usesMdxModule ? "mdx" : "markdown";

    const rawTags = Array.isArray(entry.meta.tags)
      ? entry.meta.tags
          .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
          .map((t) => t.trim())
      : [];
    const tags: ContentTag[] = rawTags.map((name) => ({
      id: normalizeTagSlug(name),
      name,
      slug: normalizeTagSlug(name),
      color: "#10b981",
    }));

    const rawCover =
      typeof entry.meta.cover === "string"
        ? entry.meta.cover
        : typeof entry.meta.image === "string"
          ? entry.meta.image
          : null;
    const coverMedia = rawCover ? copyRelativeAsset(entry.rel, rawCover) : null;

    const title =
      typeof entry.meta.title === "string" && entry.meta.title.trim()
        ? entry.meta.title.trim()
        : (isHtmlFile ? extractHtmlTitle(entry.body) : null) ||
          path.posix.basename(entry.fileName, path.posix.extname(entry.fileName));

    const gitDates = readGitDates(entry.rel);
    const publishedAt =
      parseDateIso(entry.meta.published_at ?? entry.meta.date) ?? gitDates.createdAt;

    const excerpt = extractExcerpt(rewrittenMarkdown, entry.meta.excerpt ?? entry.meta.summary);

    posts.push({
      id: `${entry.postType}:${slug}`,
      postType: entry.postType,
      slug,
      title,
      excerpt,
      metaTitle: typeof entry.meta.meta_title === "string" ? entry.meta.meta_title : title,
      metaDescription:
        typeof entry.meta.meta_description === "string" ? entry.meta.meta_description : excerpt,
      metaKeywords:
        typeof entry.meta.meta_keywords === "string" ? entry.meta.meta_keywords : rawTags.join(", "),
      status,
      format,
      htmlRenderMode,
      htmlUrl,
      isFeatured: Boolean(entry.meta.featured ?? entry.meta.is_featured),
      enableJsx,
      usesMdxModule,
      publishedAt,
      createdAt: gitDates.createdAt,
      updatedAt: gitDates.updatedAt,
      tags,
      categorySlug: category.slug,
      categoryName: category.name,
      category,
      coverMedia,
      coverMediaId: coverMedia?.id ?? null,
      readingTime: estimateReadingTime(rewrittenMarkdown),
      headings,
      toc: headings,
      rawContent: rewrittenMarkdown,
      contentMdx: rewrittenMarkdown,
      document,
      aiSummary: aiSummariesMap[slug] ?? null,
      sourcePath: entry.rel,
    });

    if (status === "published" && category.isActive) {
      category.postCount += 1;
    }
  }

  posts.sort((a, b) => {
    const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return timeB - timeA || a.title.localeCompare(b.title);
  });

  const categories = [...categoriesByKey.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );

  const publishedPosts = posts.filter((p) => p.status === "published" && p.category.isActive);
  const searchIndex: SearchDocument[] = publishedPosts.map((p) => ({
    postType: p.postType,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    categoryName: p.categoryName,
    categorySlug: p.categorySlug,
    tags: p.tags.map((t) => t.name),
    publishedAt: p.publishedAt,
  }));

  const dataModule = `// AUTO-GENERATED by scripts/build-content.ts — DO NOT EDIT.
import type { ContentCategory, ContentPost, SearchDocument } from "@/lib/content-types";

export const CONTENT_CATEGORIES = ${JSON.stringify(categories, null, 2)} as ContentCategory[];

export const CONTENT_POSTS = ${JSON.stringify(posts, null, 2)} as unknown as ContentPost[];

export const SEARCH_INDEX = ${JSON.stringify(searchIndex, null, 2)} as SearchDocument[];
`;

  writeFileSync(path.join(generatedDir, "data.ts"), dataModule, "utf8");

  const mdxImports = mdxModuleSlugs
    .map((slug, idx) => `// @ts-expect-error generated compiled MDX module\nimport Mdx_${idx} from "./mdx/${slug}.js";`)
    .join("\n");
  const mdxEntries = mdxModuleSlugs
    .map((slug, idx) => `  ${JSON.stringify(slug)}: Mdx_${idx},`)
    .join("\n");
  const mdxRegistryModule = `// AUTO-GENERATED by scripts/build-content.ts — DO NOT EDIT.
import type { ComponentType } from "react";
${mdxImports}

export type CompiledMdxComponent = ComponentType<{
  components?: Record<string, ComponentType<any> | string>;
}>;

export const MDX_REGISTRY: Record<string, CompiledMdxComponent> = {
${mdxEntries}
};
`;

  writeFileSync(path.join(generatedDir, "mdx-registry.ts"), mdxRegistryModule, "utf8");

  const htmlCount = publishedPosts.filter((p) => p.format === "html").length;
  console.log(
    `[stillwater] Built ${publishedPosts.length} published posts (${mdxModuleSlugs.length} MDX/math, ${htmlCount} HTML) across ${categories.filter((c) => c.isActive).length} active categories from ${contentRoot}`,
  );
}

await buildContent();
