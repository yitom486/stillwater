import { createFileRoute, notFound } from "@tanstack/react-router";
import { HtmlPostView } from "@/components/public/post/views/html-post-view";
import { PostDetailView } from "@/components/public/post/views/post-detail-view";
import { siteConfig } from "@/config/site";
import { getPostBySlug, isPostType } from "@/lib/content";
import { loadPostBody } from "@/lib/post-body";
import { getCompiledPost } from "@/lib/post-mdx";
import { routes } from "@/lib/routes";

export const Route = createFileRoute("/posts/$postType/$slug")({
  loader: async ({ params }) => {
    if (!isPostType(params.postType)) {
      throw notFound();
    }
    const post = getPostBySlug(params.postType, params.slug);
    if (!post) {
      throw notFound();
    }
    const [body] = await Promise.all([
      loadPostBody(post.slug),
      post.usesMdxModule ? getCompiledPost(post.slug).preload?.() : undefined,
    ]);
    return { post: { ...post, ...body } };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { post } = loaderData;
    const title = post.metaTitle || post.title;
    const description = post.metaDescription || post.excerpt || siteConfig.description;
    const url = new URL(routes.postDetailSlug(post.postType, post.slug), siteConfig.url).href;
    const image = new URL(post.coverMedia?.url || siteConfig.ogImage, siteConfig.url).href;
    return {
      links: [{ rel: "canonical", href: url }],
      meta: [
        { title: `${title} | ${siteConfig.name}` },
        { name: "description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "article:published_time", content: post.publishedAt ?? post.createdAt },
        { property: "article:modified_time", content: post.updatedAt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
    };
  },
  component: PostDetailPage,
});

function PostDetailPage() {
  const { post } = Route.useLoaderData();
  if (post.format === "html") {
    return <HtmlPostView post={post} />;
  }
  return <PostDetailView post={post} />;
}
