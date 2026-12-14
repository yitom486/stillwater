import { createFileRoute, notFound } from "@tanstack/react-router";
import { HtmlPostView } from "@/components/public/post/views/html-post-view";
import { PostDetailView } from "@/components/public/post/views/post-detail-view";
import { siteConfig } from "@/config/site";
import { getPostBySlug, isPostType } from "@/lib/content";

export const Route = createFileRoute("/posts/$postType/$slug")({
  loader: ({ params }) => {
    if (!isPostType(params.postType)) {
      throw notFound();
    }
    const post = getPostBySlug(params.postType, params.slug);
    if (!post) {
      throw notFound();
    }
    return { post };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData?.post.metaTitle || loaderData?.post.title || "文章"} | ${siteConfig.name}`,
      },
      {
        name: "description",
        content:
          loaderData?.post.metaDescription ||
          loaderData?.post.excerpt ||
          siteConfig.description,
      },
    ],
  }),
  component: PostDetailPage,
});

function PostDetailPage() {
  const { post } = Route.useLoaderData();
  if (post.format === "html") {
    return <HtmlPostView post={post} />;
  }
  return <PostDetailView post={post} />;
}
