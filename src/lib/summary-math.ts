import type { MarkdownExtension } from "@tanstack/markdown";

// Shared with the excerpt sampler, which must never split a formula.
export const formulaPattern = /\$\$((?:\\[\s\S]|[^\\$])+)\$\$|\$(?!\s)((?:\\[^\n]|[^\\$`\n])+)(?<!\s)\$(?!\d)/g;

// Parse before Markdown consumes backslashes, underscores or asterisks.
// The Markdown parser itself handles escapes, code spans and fenced examples.
export function summaryMath(onFormula?: (latex: string, display: boolean) => void): MarkdownExtension {
  const atMarker = new RegExp(formulaPattern.source, "y");
  return {
    name: "summary-math",
    inlineParser: {
      markers: "$",
      parse({ source, index }) {
        atMarker.lastIndex = index;
        const match = atMarker.exec(source);
        if (!match) return;
        const display = match[1] !== undefined;
        const latex = (match[1] ?? match[2]).trim();
        if (!latex) return;
        onFormula?.(latex, display);
        return {
          length: match[0].length,
          node: {
            type: "inlineComponent",
            name: "SummaryMath",
            tagName: "SummaryMath",
            attributes: {},
            properties: { latex, mode: display ? "display" : "inline" },
            children: [],
          },
        };
      },
    },
  };
}
