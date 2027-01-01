import type { FolioTheme, PostType, TocHeading } from "../src/lib/content-types";

const defaults = new Map<string, FolioTheme>([
  ["ren-jian-shi", "literary"],
  ["san-shi-ti-ji", "literary"],
  ["bi-te-man-bi", "literary"],
  ["fastapi-engineering-practice", "technical"],
  ["django-styleguide", "technical"],
  ["next-cache", "technical"],
  ["shu-hai-shi-bei", "academic"],
  ["rlao-de-sai", "academic"],
]);

function readTheme(value: unknown, source: string): FolioTheme | undefined {
  if (value == null) return undefined;
  if (value === "literary" || value === "technical" || value === "academic") return value;
  throw new Error(`${source}: folio_theme must be literary, technical or academic`);
}

export function selectTheme(
  type: PostType,
  category: string,
  categoryTheme: unknown,
  postTheme: unknown,
  file: string,
): FolioTheme {
  const inherited = readTheme(categoryTheme, category + "/index.md");
  return (
    readTheme(postTheme, file) ??
    inherited ??
    defaults.get(category) ??
    (type === "ideas" ? "literary" : "technical")
  );
}

// Preserve explicit author numbering. Keep IDs, text and table-of-contents links intact.
export function sectionLabels(
  headings: readonly TocHeading[],
  theme: FolioTheme | null,
): Record<string, string> {
  if (!theme || theme === "literary" || !headings.length) return {};
  const first = Math.min(...headings.map((h) => h.level));
  const levels: { level: number; number: number }[] = [];
  const labels: [string, string][] = [];
  for (const h of headings) {
    if (h.id === "folio-bibliography") continue;
    if (h.level > first + (theme === "academic" ? 1 : 0)) continue;
    while (levels.length && levels.at(-1)!.level > h.level) levels.pop();
    if (levels.at(-1)?.level !== h.level) levels.push({ level: h.level, number: 0 });
    const current = levels.at(-1)!;
    current.number++;
    const authored = /^(\d{1,3})(?:[.．、)）]|\s)/.exec(h.title);
    if (authored) current.number = Number(authored[1]);
    if (
      authored ||
      /^(第[一二三四五六七八九十百零〇\d]+[章节篇部]|[（(]?[一二三四五六七八九十\d]+[.、．)）\s])/.test(
        h.title,
      )
    )
      continue;
    labels.push([
      h.id,
      theme === "technical"
        ? String(current.number).padStart(2, "0")
        : levels.map((l) => l.number).join("."),
    ]);
  }
  return Object.fromEntries(labels);
}
