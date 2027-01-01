import { resolveReferences } from "./academic";
import { parseFragment } from "parse5";
import type { BlockNode, InlineNode, MarkdownDocument } from "@tanstack/markdown";
import type { FolioDocument, Part, Span } from "../src/lib/folio-document";
import type { TocHeading } from "../src/lib/content-types";

// TanStack stores soft line endings inside text. Look through emphasis/link
// boundaries, but do not rewrite a URL, formula, code span or explicit space.
function edge(node: Span | undefined, start: boolean): string {
  if (!node) return "";
  if ("children" in node) return edge(node.children.at(start ? 0 : -1), start);
  return node.type === "text" ? node.value : "";
}
const east = /[\p{Script=Han}\u3000-\u303f，。！？、：；“”‘’（）《》【】]/u;

function prose(input: Span[], quote: boolean): Span[] {
  return input.flatMap<Span>((node, i) => {
    if (node.type !== "break" || node.hard) return node;
    const left = edge(input[i - 1], false);
    const right = edge(input[i + 1], true);
    if (quote && /^\s*——/.test(right)) return { type: "break", hard: true };
    const a = Array.from(left).at(-1) || "";
    const b = String.fromCodePoint(right.codePointAt(0) ?? 0);
    return east.test(a) && east.test(b) ? [] : node;
  });
}

function spans(nodes: InlineNode[], quote = false): Span[] {
  const input = nodes.flatMap<Span>((n) => {
    switch (n.type) {
      case "text":
        return n.value
          .split(/(\r?\n)/)
          .filter(Boolean)
          .map((value): Span =>
            value.endsWith("\n") ? { type: "break", hard: false } : { type: "text", value },
          );
      case "inlineComponent": {
        const { latex, mode } = n.properties ?? {};
        if (n.name === "SummaryMath" && typeof latex === "string")
          return { type: "inlineMath", value: latex, display: mode === "display" };
        return spans(n.children, quote);
      }
      case "inlineHtml":
        return /^<br\s*\/?>$/i.test(n.value)
          ? { type: "break", hard: true }
          : { type: "text", value: n.value };
      case "break":
        return { type: "break", hard: true };
      case "footnoteReference":
        return { ...n, type: "noteRef" };
      case "inlineCode":
      case "image":
        return n;
      case "strong":
      case "emphasis":
      case "strike":
      case "link":
        return { ...n, children: spans(n.children, quote) };
    }
  });
  return prose(input, quote);
}

// Legacy illustrated essays use a centered HTML paragraph immediately after
// each image. Read only visible text and line breaks, never inject markup.
function htmlFragment(html: string) {
  const root = parseFragment(html);
  const children: Span[] = [];
  function visit(n: (typeof root.childNodes)[number]) {
    if (n.nodeName === "#text" && "value" in n) {
      // Keep a byline with its author, even when the quote fills a narrow line.
      const parts = n.value.split(/(?<=[”」』])\s+(?=——)/u);
      parts.forEach((value, i) => {
        if (i) children.push({ type: "break", hard: true });
        children.push({ type: "text", value });
      });
    }
    if (!("tagName" in n) || ["script", "style", "template", "iframe"].includes(n.tagName)) return;
    if (n.tagName === "br") children.push({ type: "break", hard: true });
    else if (["em", "strong", "i", "b"].includes(n.tagName)) {
      const from = children.length;
      n.childNodes.forEach(visit);
      children.push({
        type: n.tagName === "em" || n.tagName === "i" ? "emphasis" : "strong",
        children: children.splice(from),
      });
    } else n.childNodes.forEach(visit);
  }
  root.childNodes.forEach(visit);
  const el = root.childNodes[0];
  const caption =
    root.childNodes.length === 1 &&
    el &&
    "tagName" in el &&
    el.tagName === "p" &&
    el.attrs.some((a) => a.name === "align" && a.value === "center");
  return { children, caption };
}

function plain(nodes: Span[]): string {
  return nodes
    .map((n) => {
      if ("children" in n) return plain(n.children);
      if ("value" in n) return n.value;
      if (n.type === "image") return n.alt;
      return n.type === "break" ? " " : "";
    })
    .join("");
}

export function compileFolio(
  parsed: MarkdownDocument,
  title: string,
  meta: FolioDocument["meta"],
  academic: { references?: unknown; number_equations?: unknown } = {},
) {
  const outline: Extract<Part, { type: "heading" }>[] = [];
  const ids = new Set<string>();
  const blocks = (nodes: BlockNode[], quote = false): Part[] => {
    const output: Part[] = [];
    for (const block of nodes) {
      switch (block.type) {
        case "heading": {
          const children = spans(block.children);
          const { id, depth: level } = block;
          if (!id || /\s/.test(id) || ids.has(id)) throw Error("Invalid heading in " + title);
          ids.add(id);
          const h = { type: "heading" as const, id, level, children };
          output.push(h);
          outline.push(h);
          break;
        }
        case "paragraph": {
          const children = spans(block.children, quote);
          const first = children[0];
          output.push(
            children.length === 1 && first.type === "image"
              ? { ...first, type: "figure", children: [] }
              : { type: "paragraph", children },
          );
          break;
        }
        case "html": {
          const { children, caption } = htmlFragment(block.value.trim());
          const last = output.at(-1);
          if (caption && last?.type === "figure" && !last.children.length) last.children = children;
          else if (children.length)
            output.push({
              type: "paragraph",
              children,
              ...(caption ? { align: "center" as const } : {}),
            });
          break;
        }
        case "component":
          output.push(...blocks(block.children, quote));
          break;
        case "code":
          output.push({
            type: "code",
            language: block.lang ?? "",
            value: block.value,
            ...(block.file ? { file: block.file } : {}),
          });
          break;
        case "thematicBreak":
          output.push({ type: "rule" });
          break;
        case "blockquote":
        case "callout": {
          const children = blocks(block.children, true);
          if (block.type === "callout") {
            children.unshift({
              type: "paragraph",
              children: [{ type: "text", value: block.title || block.kind }],
            });
            output.push({ type: "quote", alert: block.kind.toLowerCase(), children });
          } else output.push({ type: "quote", children });
          break;
        }
        case "list":
          output.push({
            type: "list",
            start: block.ordered ? (block.start ?? 1) : null,
            tight: !block.loose,
            children: block.items.map((item) => ({
              type: "item",
              ...(item.checked === undefined ? {} : { checked: item.checked }),
              children: blocks(item.children, quote),
            })),
          });
          break;
        case "table":
          output.push({
            type: "table",
            align: block.align.map((a) => a ?? null),
            children: [block.header, ...block.rows].map((row) => ({
              type: "row",
              children: block.align.map((_, i) => ({
                type: "cell",
                children: spans(row[i]?.children ?? []),
              })),
            })),
          });
          break;
        case "footnotes":
          output.push({
            type: "notes",
            children: block.items.map((item) => ({
              ...item,
              type: "note",
              children: blocks(item.children),
            })),
          });
          break;
        default:
          throw Error("Unsupported Markdown node: " + JSON.stringify(block satisfies never));
      }
    }
    return output;
  };
  const document: FolioDocument = {
    type: "document",
    version: 1,
    title,
    meta,
    children: blocks(parsed.children),
  };
  resolveReferences(document.children, {
    references: academic.references,
    numberEquations: academic.number_equations ?? meta.theme === "academic",
  });
  const last = document.children.find((n) => n.type === "heading" && n.role === "bibliography");
  if (last?.type === "heading") outline.push(last);
  const headings: TocHeading[] = outline.map(({ id, level, children }) => ({
    id,
    level,
    title: plain(children).trim(),
  }));
  return { document, headings };
}
