import type { Product } from "../src/config/products";
import type {
  BlockNode,
  InlineNode,
  MarkdownDocument,
} from "@tanstack/markdown";
import { parseMarkdown } from "@tanstack/markdown/parser";

export async function readChapter(
  chapter: Product["documents"][number],
  read: (path: string) => Promise<string | undefined>,
) {
  const path = chapter.path.startsWith("docs/user-guide/")
    ? chapter.path
    : `docs/user-guide/${chapter.id}.md`;
  const guide = await read(path);
  if (guide !== undefined) return { path, markdown: guide };
  if (path === chapter.path || !chapter.sections?.length) {
    throw new Error(`Missing guide or section mapping for ${path}`);
  }
  const markdown = await read(chapter.path);
  if (markdown === undefined) throw new Error(`Missing ${chapter.path}`);
  return { path: chapter.path, markdown, sections: chapter.sections };
}

function plainText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      if ("children" in node) return plainText(node.children);
      return "value" in node ? node.value : "";
    })
    .join("");
}

function selectSection(blocks: BlockNode[], title: string, url: string) {
  const matches = blocks.filter(
    (block) => block.type === "heading" && plainText(block.children) === title,
  );
  const heading = matches[0];
  if (matches.length !== 1 || heading?.type !== "heading") {
    throw new Error(`Expected exactly one heading “${title}” in ${url}`);
  }

  const start = blocks.indexOf(heading);
  let end = start + 1;
  while (end < blocks.length) {
    const node = blocks[end];
    if (node.type === "heading" && node.depth <= heading.depth) break;
    end++;
  }
  if (end === start + 1) throw new Error(`Empty section “${title}” in ${url}`);
  return blocks.slice(start, end);
}

export function compileGuide(
  markdown: string,
  url: string,
  sections?: string[],
  destinations?: ReadonlyMap<string, string>,
): MarkdownDocument {
  const { children } = parseMarkdown(markdown, { allowHtml: false });
  const blocks = sections
    ? sections.flatMap((title) => selectSection(children, title, url))
    : children;
  if (!blocks.length) throw new Error(`Empty guide at ${url}`);

  // Resolve only parsed links and images. Leave examples and code fences untouched.
  const raw = url
    .replace("https://github.com/", "https://raw.githubusercontent.com/")
    .replace("/blob/", "/");
  const json = JSON.stringify(blocks, (key, value) => {
    if ((key === "href" || key === "src") && typeof value === "string") {
      const href = new URL(value, key === "src" ? raw : url);
      const destination = key === "href" && destinations?.get(href.href);
      if (destination) return destination;
      return ["https:", "http:"].includes(href.protocol)
        ? href.href
        : undefined;
    }
    return value;
  });
  return { type: "root", children: JSON.parse(json) };
}
