// The portable Folio v1 subset emitted by this site. Only data crosses the
// build/SSR boundary. Component code, HTML and parser internals stay out.
import type { FolioTheme } from "./content-types";

export type Picture = { src: string; alt: string; title?: string };
export type Span =
  | { type: "text" | "inlineCode"; value: string }
  | { type: "inlineMath"; value: string; display: boolean }
  | { type: "break"; hard: boolean }
  | { type: "link"; role?: "citation" | "cross"; href: string; title?: string; children: Span[] }
  | { type: "emphasis" | "strong" | "strike"; children: Span[] }
  | ({ type: "image" } & Picture)
  | { type: "noteRef"; number: number; id: string; referenceIndex?: number };

type Row = { type: "row"; children: { type: "cell"; children: Span[] }[] };
type Item = { type: "item"; checked?: boolean; children: Part[] };
type Note = { type: "note"; number: number; id: string; referenceCount?: number; children: Part[] };

export type Part =
  | { type: "heading"; role?: "bibliography"; id: string; level: number; children: Span[] }
  | { type: "paragraph"; id?: string; align?: "center"; children: Span[] }
  | ({ type: "figure"; id?: string; number?: number; children: Span[] } & Picture)
  | { type: "math"; value: string; id?: string; number?: number }
  | { type: "rule" }
  | { type: "code"; value: string; language: string; file?: string }
  | { type: "quote"; alert?: string; children: Part[] }
  | { type: "list"; children: Item[]; start: number | null; tight: boolean }
  | {
      type: "table";
      id?: string;
      number?: number;
      children: Row[];
      align: ("left" | "right" | "center" | null)[];
    }
  | { type: "notes"; children: Note[] };

export interface FolioDocument {
  type: "document";
  version: 1;
  title: string;
  meta: { author: string; theme: FolioTheme };
  children: Part[];
}

export type DocumentNode = FolioDocument | Part | Row | Row["children"][number] | Item | Note | Span;
