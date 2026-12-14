import {
  CONTENT_CATEGORIES,
  CONTENT_POSTS,
} from "@/content-generated/data";
import type {
  ContentCategory,
  ContentPost,
  PostSortOrder,
  PostType,
  SearchDocument,
  TagSummary,
} from "@/lib/content-types";

export function isPostType(value: string): value is PostType {
  return value === "articles" || value === "ideas";
}

function sortPosts(posts: ContentPost[], order: PostSortOrder): ContentPost[] {
  const copy = [...posts];
  copy.sort((a, b) => {
    if (order === "title_asc") return a.title.localeCompare(b.title);
    if (order === "title_desc") return b.title.localeCompare(a.title);
    const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return order === "published_at_asc" ? timeA - timeB : timeB - timeA;
  });
  return copy;
}

export function getAllPublishedPosts(): ContentPost[] {
  return CONTENT_POSTS.filter((post) => post.status === "published" && post.category.isActive);
}

export function getPostsByType(
  postType: PostType,
  options: {
    categorySlug?: string;
    tag?: string;
    featuredOnly?: boolean;
    sort?: PostSortOrder;
  } = {},
): ContentPost[] {
  let result = CONTENT_POSTS.filter(
    (post) =>
      post.status === "published" &&
      post.category.isActive &&
      post.postType === postType,
  );

  if (options.categorySlug) {
    result = result.filter((post) => post.categorySlug === options.categorySlug);
  }
  if (options.tag) {
    const needle = options.tag.toLowerCase();
    result = result.filter((post) =>
      post.tags.some(
        (t) => t.name.toLowerCase() === needle || t.slug.toLowerCase() === needle,
      ),
    );
  }
  if (options.featuredOnly) {
    result = result.filter((post) => post.isFeatured);
  }

  return sortPosts(result, options.sort ?? "published_at_desc");
}

export function getPostBySlug(
  postType: PostType,
  slug: string,
): ContentPost | undefined {
  return CONTENT_POSTS.find(
    (post) =>
      post.status === "published" &&
      post.category.isActive &&
      post.postType === postType &&
      post.slug === slug,
  );
}

export function getCategories(postType: PostType): ContentCategory[] {
  return CONTENT_CATEGORIES.filter(
    (category) => category.isActive && category.postType === postType,
  );
}

export function getFeaturedCategories(
  postType: PostType,
  limit = 3,
): ContentCategory[] {
  const active = getCategories(postType);
  const featured = active.filter((c) => c.isFeatured);
  return (featured.length > 0 ? featured : active).slice(0, limit);
}

export function getCategoryBySlug(
  postType: PostType,
  slug: string,
): ContentCategory | undefined {
  return CONTENT_CATEGORIES.find(
    (category) =>
      category.isActive &&
      category.postType === postType &&
      category.slug === slug,
  );
}

export function getHotTags(postType?: PostType, limit = 10): TagSummary[] {
  const counts = new Map<string, number>();
  for (const post of getAllPublishedPosts()) {
    if (postType && post.postType !== postType) continue;
    for (const tag of post.tags) {
      counts.set(tag.name, (counts.get(tag.name) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      count,
    }));
}

export function getSearchIndex(): SearchDocument[] {
  return CONTENT_POSTS.map(({ postType, slug, title, excerpt, categoryName, categorySlug, tags, publishedAt }) => ({
    postType, slug, title, excerpt, categoryName, categorySlug, publishedAt,
    tags: tags.map((tag) => tag.name),
  }));
}
