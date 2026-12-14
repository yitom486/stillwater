import type { MarkdownDocument } from "@tanstack/markdown";

export type PostType = "articles" | "ideas";

export type PostStatus = "draft" | "published" | "archived";

export type PostFormat = "markdown" | "mdx" | "html";

export type HtmlRenderMode = "immersive" | "fullpage";

export type PostSortOrder =
  | "published_at_desc"
  | "published_at_asc"
  | "title_asc"
  | "title_desc";

export type SummaryLocale = "zh" | "en" | "ja" | "ko";

export interface LocalizedAiSummary {
  tldr: string;
  keyPoints: string[];
  readingNote?: string;
}

export interface PostAiSummary {
  contentHash: string;
  provider: string;
  model: string;
  generatedAt: string;
  locales: Record<SummaryLocale, LocalizedAiSummary>;
}

export interface TocHeading {
  id: string;
  title: string;
  level: number;
}

export interface ContentMedia {
  id: string;
  url: string;
  mimeType: string;
  altText?: string;
}

export interface ContentTag {
  id: string;
  name: string;
  slug: string;
  color: string;
}

export interface ContentCategory {
  id: string;
  postType: PostType;
  slug: string;
  name: string;
  excerpt: string;
  description: string;
  iconPreset: string | null;
  icon: ContentMedia | null;
  coverMedia: ContentMedia | null;
  coverMediaId: string | null;
  sortOrder: number;
  postSortOrder: PostSortOrder;
  isFeatured: boolean;
  isActive: boolean;
  postCount: number;
  sourceDir: string;
}

export interface ContentPost {
  id: string;
  postType: PostType;
  slug: string;
  title: string;
  excerpt: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  status: PostStatus;
  format: PostFormat;
  htmlRenderMode: HtmlRenderMode | null;
  htmlUrl: string | null;
  isFeatured: boolean;
  enableJsx: boolean;
  usesMdxModule: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  tags: ContentTag[];
  categorySlug: string;
  categoryName: string;
  category: ContentCategory;
  coverMedia: ContentMedia | null;
  coverMediaId: string | null;
  readingTime: number;
  headings: TocHeading[];
  toc: TocHeading[];
  rawContent: string;
  contentMdx: string;
  document: MarkdownDocument;
  aiSummary: PostAiSummary | null;
  sourcePath: string;
}

export interface SearchDocument {
  postType: PostType;
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  categorySlug: string;
  tags: string[];
  publishedAt: string | null;
}

export interface TagSummary {
  name: string;
  slug: string;
  count: number;
}
