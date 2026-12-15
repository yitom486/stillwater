import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { PRODUCTS } from "../src/config/products";

// Only collect rendered text, not link targets, raw HTML or snapshot metadata.
export function guideText(node: unknown): string {
  if (Array.isArray(node)) return node.map(guideText).join(" ");
  if (!node || typeof node !== "object") return "";
  const value = node as Record<string, unknown>;
  if (
    value.type === "text" ||
    value.type === "inlineCode" ||
    value.type === "code"
  )
    return String(value.value ?? "");
  return ["children", "items", "header", "rows"]
    .filter((key) => key in value)
    .map((key) => guideText(value[key]))
    .join(" ");
}

export function guideIndex(generatedDir: string) {
  const result: Record<string, { text: string; introLength?: number }> = {};
  for (const product of PRODUCTS) {
    for (const chapter of product.documents) {
      const key = product.slug + "/" + chapter.id;
      const file = path.join(generatedDir, "project-guides", key + ".json");
      const source = existsSync(file)
        ? JSON.parse(readFileSync(file, "utf8"))
        : undefined;
      const intro = source?.tutorial
        ? ""
        : guideText(
            parseMarkdown(
              readFileSync(
                new URL(
                  "../src/project-guides/" + key + ".md",
                  import.meta.url,
                ),
                "utf8",
              ),
              { allowHtml: false },
            ),
          );
      const lead = intro.replace(/\s+/g, " ").trim();
      const content = guideText(source?.document).replace(/\s+/g, " ").trim();
      result[key] = {
        text: [lead, content].filter(Boolean).join(" "),
        introLength: lead && content ? lead.length : undefined,
      };
    }
  }
  return result;
}
