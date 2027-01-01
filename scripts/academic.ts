// Portable, dependency-free publication pass. Only call it on a fresh tree,
// after concatenating chapters but before making a read-only snapshot.
type Node = {
  type: string;
  children?: Node[];
  value?: string;
  id?: string;
  number?: number;
  role?: string;
  level?: number;
  alt?: string;
  display?: boolean;
  href?: string;
};
interface Options {
  references?: unknown;
  numberEquations?: unknown;
}
type Target = { id: string; text: string };
const text = (value: string): Node => ({ type: "text", value });
const plain = (n: Node): string => n.value ?? n.alt ?? n.children?.map(plain).join("") ?? "";
const object = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const keyPattern = /^[\p{L}\p{N}][\p{L}\p{N}_.:-]*$/u;
const marker = /\{#((?:eq|sec|fig|tbl):[^{}]+)\}\s*$/u;
const types = { eq: "math", sec: "heading", fig: "figure", tbl: "table" };

function entry(key: string, raw: unknown, number: number): Node {
  const source = typeof raw === "string" ? { title: raw } : raw;
  if (!object(source) || typeof source.title !== "string" || !source.title.trim())
    throw Error("Missing title for citation " + key);
  for (const field of ["author", "url", "doi", "publisher", "year"]) {
    const value = source[field];
    if (value != null && typeof value !== "string" && !(field === "year" && typeof value === "number"))
      throw Error("Invalid " + field + " for citation " + key);
  }
  const { title, author, publisher, year, url, doi } = source;
  const href = url || (doi ? "https://doi.org/" + doi : undefined);
  const children: Node[] = [text("[" + number + "]  " + (author ? author + ". " : ""))];
  if (href) {
    if (typeof href !== "string" || !/^https?:\/\/[^\s]+$/i.test(href) || !URL.canParse(href))
      throw Error("Invalid citation URL for " + key);
    children.push({ type: "link", href, children: [text(title)] });
  } else children.push(text(title));
  if (publisher) children.push(text(". " + publisher));
  if (year) children.push(text(" (" + year + ")"));
  return { type: "paragraph", id: "folio-bib-" + number, children };
}

export function resolveReferences(nodes: Node[], options: Options = {}) {
  const { references, numberEquations = false } = options;
  if (typeof numberEquations !== "boolean") throw Error("number_equations must be boolean");
  if (references != null && !object(references)) throw Error("references must be a mapping");
  const targets = new Map<string, Target>();
  const cited = new Map<string, number>();
  const entries: Node[] = [];
  const counts = { eq: 0, fig: 0, tbl: 0 };
  const ids = new Set<string>();
  function reserve(id: string) {
    if (ids.has(id)) throw Error("Duplicate anchor " + id);
    ids.add(id);
    return id;
  }
  function register(key: string, id: string, caption: string) {
    if (!keyPattern.test(key) || key.endsWith(":")) throw Error("Invalid label " + key);
    if (targets.has(key)) throw Error("Duplicate label " + key);
    targets.set(key, { id, text: caption });
  }
  // Resolve markers on whole blocks. A standalone label binds only to its
  // immediate predecessor. Never scan raw code or math for publication syntax.
  function collect(list: Node[]) {
    const labels = new Map<Node, string>();
    const out: Node[] = [];
    for (const n of list) {
      if (n.type === "paragraph" || n.type === "heading") {
        const spans = n.children!;
        const last = spans.at(-1);
        const match = last?.type === "text" && last.value ? marker.exec(last.value) : null;
        if (match && last) {
          const key = match[1];
          const rest = last.value!.slice(0, match.index).trimEnd();
          if (rest) last.value = rest;
          else spans.pop();
          if (spans.at(-1)?.type === "break") spans.pop();
          const target = spans.length ? n : out.at(-1);
          if (!target || labels.has(target)) throw Error("Misplaced or duplicate label " + key);
          labels.set(target, key);
          if (!spans.length) continue;
        }
      }
      out.push(n);
    }
    list.splice(0, list.length, ...out);
    for (const n of list) {
      const key = labels.get(n);
      const kind = key?.split(":")[0] as keyof typeof types | undefined;
      // A label in the next paragraph can follow a TanStack display node.
      if (
        (kind === "eq" || numberEquations) &&
        n.type === "paragraph" &&
        n.children?.length === 1 &&
        n.children[0].type === "inlineMath" &&
        n.children[0].display
      ) {
        n.value = n.children[0].value;
        n.type = "math";
        delete n.children;
      }
      if (
        kind === "fig" &&
        n.type === "paragraph" &&
        n.children?.length === 1 &&
        n.children[0].type === "image"
      )
        Object.assign(n, n.children[0], { type: "figure", children: [] });
      if (kind && types[kind] !== n.type) throw Error("Wrong target for label " + key);
      if (n.type === "heading") {
        const id = reserve(n.id!);
        if (n.role === "chapter") register("ch:" + id.slice("chapter-".length), id, plain(n));
        if (key) register(key, id, "《" + plain(n) + "》");
      } else if ((n.type === "math" && numberEquations) || (kind && kind !== "sec")) {
        const tag = kind === "fig" || kind === "tbl" ? kind : "eq";
        const number = ++counts[tag];
        n.number = number;
        n.id = reserve("folio-" + tag + "-" + number);
        const caption = tag === "eq" ? "式（" + number + "）" : (tag === "fig" ? "图 " : "表 ") + number;
        if (key) register(key, n.id, caption);
        if (tag === "fig") {
          if (!n.children?.length) n.children = n.alt ? [text(n.alt)] : [];
          n.children.unshift(text(caption + "　"));
        }
      }
      if (n.children && ["quote", "item", "note", "list", "notes"].includes(n.type)) collect(n.children);
    }
  }
  function resolve(key: string): Node {
    if (!keyPattern.test(key)) throw Error("Invalid reference " + key);
    const target = targets.get(key);
    if (target)
      return { type: "link", role: "cross", href: "#" + target.id, children: [text(target.text)] };
    if (/^(eq|sec|fig|tbl|ch):/.test(key)) throw Error("Unresolved label " + key);
    if (!object(references) || !Object.hasOwn(references, key)) throw Error("Unknown citation " + key);
    let index = cited.get(key);
    if (!index) {
      index = cited.size + 1;
      cited.set(key, index);
      entries.push(entry(key, references[key], index));
    }
    return {
      type: "link",
      role: "citation",
      href: "#folio-bib-" + index,
      children: [text("[" + index + "]")],
    };
  }
  function expand(n: Node): Node[] {
    if (n.type === "link") return [n];
    if (n.children) n.children = n.children.flatMap(expand);
    if (n.type !== "text" || !n.value?.includes("[@")) return [n];
    const parts: Node[] = [];
    let from = 0;
    for (const m of n.value.matchAll(/\[@([^\[\]\n]+)\]/g)) {
      if (m.index! > from) parts.push(text(n.value.slice(from, m.index)));
      const keys = m[1].split(/\s*;\s*@/);
      for (const key of keys) parts.push(resolve(key.trim()));
      from = m.index! + m[0].length;
    }
    if (from < n.value.length) parts.push(text(n.value.slice(from)));
    return parts;
  }
  collect(nodes);
  for (const node of nodes) expand(node);
  if (entries.length) {
    const level = nodes.some((n) => n.type === "heading" && n.level === 1) ? 1 : 2;
    nodes.push({
      type: "heading",
      level,
      id: reserve("folio-bibliography"),
      role: "bibliography",
      children: [text("参考文献")],
    });
    for (const n of entries) {
      reserve(n.id!);
      nodes.push(n);
    }
  }
}
