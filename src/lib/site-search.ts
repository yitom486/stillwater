import type { SearchEntry } from "./search-ranking";
export {
  createSearch,
  destination,
  snippet,
  type SearchEntry,
} from "./search-ranking";
import { PRODUCTS } from "@/config/products";
import guides from "@/content-generated/guide-search.json";
import { getAllPublishedPosts, getCategories } from "@/lib/content";
import type { SiteDictionary } from "@/lib/site-i18n";
import { routes } from "@/lib/routes";
import { toPlainExcerpt } from "@/lib/seo";

export function siteEntries(t: SiteDictionary): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const product of PRODUCTS) {
    const to = "/projects/" + product.slug;
    const description =
      t.projects.descriptions[product.slug] ?? product.tagline;
    entries.push({
      kind: "project",
      title: product.name,
      label: t.projects.title,
      text: description,
      to,
      keywords: [product.tagline, product.summary, product.slug].join(" "),
    });
    for (const chapter of product.documents) {
      const key = product.slug + "/" + chapter.id;
      entries.push({
        kind: "guide",
        title: chapter.title,
        label: product.name,
        ...guides[key as keyof typeof guides],
        keywords: product.name,
        to,
        doc: chapter.id,
      });
    }
  }
  for (const column of getCategories("articles")) {
    if (column.postCount)
      entries.push({
        kind: "column",
        title: column.name,
        label: t.home.postsCount(column.postCount),
        text: toPlainExcerpt(column.excerpt || column.description),
        keywords: column.slug,
        to: routes.postCategory("articles", column.slug),
      });
  }
  for (const post of getAllPublishedPosts()) {
    entries.push({
      kind: "post",
      title: post.title,
      label: post.categoryName,
      text: toPlainExcerpt(post.excerpt, 400),
      keywords: [
        post.metaKeywords,
        post.metaDescription,
        ...post.tags.map((tag) => tag.name),
      ].join(" "),
      to: routes.postDetailSlug(post.postType, post.slug),
    });
  }
  return entries;
}
