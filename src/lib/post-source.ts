// Load source only for feeds, raw routes and explicit copy actions. Never
// serialize a second copy of the post in the HTML hydration payload.
const sources = import.meta.glob<{ rawContent: string }>("../content-generated/sources/*.json", {
  import: "default",
});

export function loadPostSource(slug: string) {
  const load = sources[`../content-generated/sources/${slug}.json`];
  if (!load) throw new Error(`Missing generated source for ${slug}`);
  return load();
}

export async function copyPostSource(slug: string) {
  const source = loadPostSource(slug);
  if (typeof ClipboardItem === "function" && navigator.clipboard.write) {
    // Start the write while the click still has user activation on mobile.
    const text = source.then(({ rawContent }) => new Blob([rawContent], { type: "text/plain" }));
    return navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
  }
  return navigator.clipboard.writeText((await source).rawContent);
}
