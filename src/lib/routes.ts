import type { PostType } from "@/lib/content-types";

export const routes = {
  home: "/",
  about: "/about",
  projects: "/projects",
  postList: (postType: string) => `/posts/${postType}`,
  postCategories: (postType: string) => `/posts/${postType}/categories`,
  postCategory: (postType: string, slug: string) =>
    `/posts/${postType}/categories/${slug}`,
  postTags: (postType: string) => `/posts/${postType}/tags`,
  postDetailSlug: (postType: PostType | string, slug: string) =>
    `/posts/${postType}/${slug}`,
  postMarkdown: (postType: PostType | string, slug: string) =>
    `/posts/${postType}/${slug}.md`,
  postText: (postType: PostType | string, slug: string) =>
    `/posts/${postType}/${slug}.txt`,
  postRead: (postType: PostType | string, slug: string) =>
    `/posts/${postType}/${slug}/read`,
};
