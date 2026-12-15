import { existsSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parse } from "yaml";

// YAML 1.2 keeps timestamps as strings so quoted and unquoted dates follow
// the same timezone rules on Windows and on UTC build machines.
function frontmatter(source: string) {
  return matter(source, { engines: { yaml: (input) => parse(input) } });
}

export function resolveContentRoot(): string {
  if (process.env.CONTENT_DIR) {
    return path.resolve(process.env.CONTENT_DIR);
  }
  const siblingRepo = path.resolve("../blog-content");
  if (existsSync(path.join(siblingRepo, "articles"))) {
    return siblingRepo;
  }
  return path.resolve("content");
}

export function parseSourceFile(rawText: string, isHtml: boolean): { meta: Record<string, unknown>; body: string } {
  if (isHtml) {
    // Support HTML-comment wrapped frontmatter so standalone .html opens cleanly in any browser:
    // <!--\n---\ntitle: ...\nslug: ...\n---\n-->
    const commentFm = rawText.match(/^\uFEFF?\s*<!--\s*\r?\n(---[\s\S]*?\r?\n---)\s*\r?\n?-->\s*/);
    if (commentFm?.[1]) {
      const parsed = frontmatter(commentFm[1]);
      return {
        meta: (parsed.data ?? {}) as Record<string, unknown>,
        body: rawText.slice(commentFm[0].length).trim(),
      };
    }
  }
  const parsed = frontmatter(rawText);
  return {
    meta: (parsed.data ?? {}) as Record<string, unknown>,
    body: parsed.content.trim(),
  };
}

type Metadata = Record<string, unknown>;

function parsePublicationDate(input: unknown, file: string): string | null {
  if (input === undefined) return null;
  const match = typeof input === "string" &&
    /^(\d{4}-\d{2}-\d{2})(?:[ T]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d(?:\.\d+)?))?(Z|[+-]\d{2}:\d{2})?)?$/.exec(input.trim());
  if (match) {
    const [, day, hour = "00", minute = "00", second = "00", zone = "+08:00"] = match;
    const date = new Date(day);
    const instant = new Date(`${day}T${hour}:${minute}:${second}${zone}`);
    if (Number.isFinite(+date) && date.toISOString().startsWith(day) && Number.isFinite(+instant)) {
      return instant.toISOString();
    }
  }
  throw new Error(`${file}: invalid publication date`);
}

export function publication(meta: Metadata, file: string, now: number) {
  const status = meta.status === undefined ? "draft" : meta.status;
  if (status !== "draft" && status !== "published" && status !== "archived") {
    throw new Error(`${file}: invalid status, expected draft, published, or archived`);
  }
  const date = parsePublicationDate(meta.published_at !== undefined ? meta.published_at : meta.date, file);
  const scheduled = status === "published" && date !== null && Date.parse(date) > now;
  return { date, scheduled, visible: status === "published" && !scheduled };
}
