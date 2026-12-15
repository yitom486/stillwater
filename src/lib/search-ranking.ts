import Fuse from "fuse.js";

export interface SearchEntry {
  kind: "post" | "project" | "guide" | "column";
  title: string;
  label: string;
  text: string;
  keywords: string;
  to: string;
  doc?: string;
  introLength?: number;
}

export function destination(item: SearchEntry, query: string) {
  if (!item.doc) return { to: item.to };
  const visible = normalize(
    [item.label, item.title, item.text.slice(0, item.introLength)].join(" "),
  );
  const expand =
    item.introLength !== undefined &&
    normalize(query)
      .split(" ")
      .some(
        (term) =>
          !visible.includes(term) && normalize(item.text).includes(term),
      );
  return expand
    ? { to: item.to, search: { doc: item.doc, full: true }, hash: "reference" }
    : { to: item.to, search: { doc: item.doc }, hash: "guide" };
}

export function createSearch(entries: SearchEntry[]) {
  const fuzzy = new Fuse(entries, {
    keys: ["title", "label", "keywords"],
    threshold: 0.3,
  });
  const fields = entries.map((entry) =>
    [entry.title, entry.label + " " + entry.keywords, entry.text].map(
      normalize,
    ),
  );
  return (query: string) => {
    const phrase = normalize(query);
    if (!phrase) return [];
    const terms = phrase.split(" ");
    const hits = entries
      .map((entry, i) => {
        const [title, tags, text] = fields[i];
        const score =
          title === phrase
            ? 100
            : terms.reduce((sum, term) => {
                const weight = title.includes(term)
                  ? 8
                  : tags.includes(term)
                    ? 4
                    : text.includes(term)
                      ? 1
                      : 0;
                return weight ? sum + weight : -Infinity;
              }, 0);
        return { entry, score };
      })
      .filter((hit) => hit.score > 0);
    if (!hits.length && phrase.length >= 3)
      return fuzzy.search(phrase).map((hit) => hit.item);
    return hits.sort((a, b) => b.score - a.score).map((hit) => hit.entry);
  };
}

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}

export function snippet(text: string, query: string) {
  const haystack = normalize(text);
  const at = Math.max(
    0,
    ...normalize(query)
      .split(" ")
      .map((word) => haystack.indexOf(word)),
  );
  const start = Math.max(0, at - 24);
  return (
    (start ? "…" : "") +
    text.slice(start, start + 100) +
    (text.length > start + 100 ? "…" : "")
  );
}
