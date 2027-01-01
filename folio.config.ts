import type { PdfOptions } from "./scripts/print";

// Build-time defaults. A category index or article may override individual
// fields under folio_pdf without changing the web reader or the source AST.
export const pdf = {
  mermaid: "render", // render | auto (warn + source on error) | source
  diagramWidth: 96, // max % of the text column
  codeKeepLines: 14, // keep short blocks together, 0 allows all to split
} satisfies PdfOptions;
