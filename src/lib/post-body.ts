import type { PostBody } from "./content-types";

// Vite creates one dynamic chunk per public post, shared by SSR and navigation.
const bodies = import.meta.glob<PostBody>("../content-generated/bodies/*.json", {
  import: "default",
});

export function loadPostBody(slug: string) {
  const load = bodies[`../content-generated/bodies/${slug}.json`];
  if (!load) throw new Error(`Missing generated body for ${slug}`);
  return load();
}
