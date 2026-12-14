import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import {
  IdeaStreamView,
  type IdeaDomain,
} from "@/components/public/ideas/idea-stream-view";
import { siteConfig } from "@/config/site";
import { getCategories, getPostsByType, isPostType } from "@/lib/content";
import { getSafeImageUrl } from "@/lib/media-utils";
import { toDomainExcerpt } from "@/lib/seo";

export const Route = createFileRoute("/posts/$postType/")({
  validateSearch: (search: Record<string, unknown>) => ({
    domain: typeof search.domain === "string" ? search.domain : undefined,
  }),
  beforeLoad: ({ params }) => {
    if (params.postType === "articles") {
      throw redirect({
        to: "/posts/$postType/categories",
        params: { postType: "articles" },
      });
    }
    if (!isPostType(params.postType)) {
      throw notFound();
    }
  },
  head: () => ({
    meta: [
      { title: `想法 | ${siteConfig.name}` },
      {
        name: "description",
        content: "碎片化的技术随想与灵感记录，单篇即读，按领域浏览。",
      },
    ],
  }),
  component: IdeasStreamPage,
});

function IdeasStreamPage() {
  const { domain } = Route.useSearch();
  const ideas = getPostsByType("ideas");
  const categories = getCategories("ideas");

  const allDomain: IdeaDomain = {
    id: "all",
    name: "全部领域",
    slug: "all",
    icon: "✨",
    count: ideas.length,
  };

  const domains: IdeaDomain[] = [
    allDomain,
    ...categories.map((cat, idx) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.iconPreset || (idx % 2 === 0 ? "💡" : "⚡"),
      iconUrl: getSafeImageUrl(cat.icon, "small"),
      count: cat.postCount,
      excerpt:
        toDomainExcerpt(
          {
            name: cat.name,
            excerpt: cat.excerpt,
            description: cat.description,
          },
          96,
        ) || undefined,
      coverMedia: cat.coverMedia ?? null,
      coverMediaId: cat.coverMediaId ?? null,
    })),
  ];

  const initialDomain =
    domain && domains.some((item) => item.slug === domain) ? domain : "all";

  return (
    <IdeaStreamView
      initialIdeas={ideas}
      domains={domains}
      totalCount={ideas.length}
      initialDomain={initialDomain}
    />
  );
}
