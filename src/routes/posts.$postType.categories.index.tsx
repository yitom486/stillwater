import { createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen } from "lucide-react";
import Link from "@/components/compat/app-link";
import { CategoryTerrainMap } from "@/components/public/categories/category-terrain-map";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";
import { getCategories, isPostType } from "@/lib/content";
import { routes } from "@/lib/routes";
import { toPlainExcerpt } from "@/lib/seo";
import { useSiteLocale } from "@/lib/site-i18n";

const HEADER_CONFIG = {
  articles: {
    eyebrow: "Digital Garden · Collections",
    title: "专栏合集",
    description: (count: number) =>
      `${count} 个专栏，按主题梳理工程实践与技术取舍。`,
    seoDescription:
      "体系化技术专栏合集：每篇文章都放在可持续阅读的上下文中。",
  },
  ideas: {
    eyebrow: "Ideas · Domains",
    title: "随笔主题",
    description: (count: number) =>
      `按领域浏览 ${count} 组随笔。`,
    seoDescription: "按主题翻阅随笔。",
  },
} as const;

export const Route = createFileRoute("/posts/$postType/categories/")({
  loader: ({ params }) => {
    if (!isPostType(params.postType)) {
      throw notFound();
    }
    return {
      postType: params.postType,
      categories: getCategories(params.postType),
    };
  },
  head: ({ params }) => {
    const cfg = isPostType(params.postType)
      ? HEADER_CONFIG[params.postType]
      : HEADER_CONFIG.articles;
    return {
      meta: [
        { title: `${cfg.title} | ${siteConfig.name}` },
        { name: "description", content: cfg.seoDescription },
      ],
    };
  },
  component: CategoryListPage,
});

function CategoryListPage() {
  const { t } = useSiteLocale();
  const { postType, categories: activeCategories } = Route.useLoaderData();
  const config = HEADER_CONFIG[postType];
  const pageTitle =
    postType === "articles"
      ? t.categories.articlesTitle
      : t.categories.ideasTitle;
  const pageDesc =
    postType === "articles"
      ? t.categories.articlesDesc(activeCategories.length)
      : t.categories.ideasDesc(activeCategories.length);

  return (
    <div className="min-h-screen">
      <div className="container mx-auto max-w-[1200px] px-4 py-8 sm:py-10 md:px-6 lg:py-14">
        <Link
          href={routes.home}
          className="hidden items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t.categories.backHome}
        </Link>

        <header className="max-w-2xl sm:mt-8">
          <p className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-seal" />
            <span>{config.eyebrow}</span>
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:mt-3 sm:text-4xl">
            {pageTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
            {pageDesc}
          </p>
        </header>

        {activeCategories.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card/20 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-lg">
              📂
            </div>
            <h2 className="mt-4 text-sm font-semibold text-foreground">
              {t.categories.emptyTitle}
            </h2>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {t.categories.emptyDesc}
            </p>
          </div>
        ) : (
          <>
            {activeCategories.length >= 2 && (
              <div className="mt-10 hidden md:block">
                <CategoryTerrainMap
                  categories={activeCategories.map((category) => ({
                    id: category.id,
                    name: category.name,
                    href: routes.postCategory(postType, category.slug),
                    postCount: category.postCount,
                    summary: toPlainExcerpt(
                      category.excerpt || category.description || "",
                      80,
                    ),
                  }))}
                />
              </div>
            )}
            <div className="mt-8 divide-y divide-border/60 border-y border-border/60 sm:mt-12">
              {activeCategories.map((category, index) => (
                <Link
                  key={category.id}
                  href={routes.postCategory(postType, category.slug)}
                  className="group grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-3 py-5 transition-colors hover:bg-muted/20 sm:grid-cols-[56px_minmax(0,1fr)_auto] sm:gap-6 sm:py-6"
                >
                  <span className="pt-1 font-mono text-xs tabular-nums text-muted-foreground/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-lg">
                        {category.name}
                      </h2>
                      <Badge
                        variant="secondary"
                        className="border-none bg-muted px-2 py-0 text-[10px] font-normal text-muted-foreground"
                      >
                        {t.home.postsCount(category.postCount)}
                      </Badge>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm font-light leading-relaxed text-muted-foreground">
                      {category.excerpt ||
                        category.description ||
                        t.categories.defaultDesc}
                    </p>
                  </div>

                  <ArrowUpRight className="mt-1 h-4 w-4 text-muted-foreground/40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
