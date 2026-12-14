import type {
  ContentCategory,
  ContentPost,
  ContentTag,
  PostType,
} from "@/lib/content-types";

export type { PostType };
export type Category = ContentCategory;
export type CategoryResponse = ContentCategory;
export type PostShortResponse = ContentPost;
export type PostDetailResponse = ContentPost;
export type PagePostShortResponse = {
  items: ContentPost[];
  total: number;
  page: number;
  size: number;
  pages: number;
};
export type TagResponse = ContentTag;
export type ApiData<T> = T;
