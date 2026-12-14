import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import { ArticleNavigation } from "@/components/public/docs/article-navigation";
import { CollectionArticleList } from "@/components/public/docs/collection-article-list";
import { TanStackMarkdownRenderer } from "@/components/public/post/content/renderers/tanstack-markdown-renderer";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { siteConfig } from "@/config/site";
import { sortSeriesPosts } from "@/lib/article-series";
import { getCategoryBySlug, getPostsByType, isPostType } from "@/lib/content";
import { getSafeImageUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { toPlainExcerpt } from "@/lib/seo";

const categoryExtensions = docsMarkdownExtensions();

export const Route = createFileRoute("/posts/$postType/categories/$slug")({
  beforeLoad: ({ params }) => {
    if (params.postType === "ideas") {
      throw redirect({
        to: "/posts/$postType",
        params: { postType: "ideas" },
        search: { domain: params.slug },
      });
    }
  },
  loader: ({ params }) => {
    if (!isPostType(params.postType)) {
      throw notFound();
    }
    const category = getCategoryBySlug(params.postType, params.slug);
    if (!category) {
      throw notFound();
    }
    const posts = sortSeriesPosts(
      getPostsByType(params.postType, {
        categorySlug: category.slug,
        sort: category.postSortOrder,
      }),
    );
    return { postType: params.postType, category, posts };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.category.name ?? "专栏"} | ${siteConfig.name}` },
      {
        name: "description",
        content: loaderData?.category.description
          ? toPlainExcerpt(loaderData.category.description)
          : siteConfig.description,
      },
    ],
  }),
  component: CategoryDetailPage,
});

function CategoryDetailPage() {
  const { postType, category, posts } = Route.useLoaderData();

  const coverUrl = getSafeImageUrl(category.coverMedia, "xlarge");
  const iconUrl = category.iconPreset ? null : getSafeImageUrl(category.icon, "small");
  const parsedDesc = category.description
    ? parseMarkdown(category.description, {
        extensions: categoryExtensions,
        allowHtml: true,
      })
    : null;

  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden border-b border-border/50 bg-background/60 backdrop-blur-sm">
        {coverUrl && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-full [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_65%),linear-gradient(to_bottom,black_40%,transparent)] md:w-3/4 lg:w-3/5"
          >
            <Image
              src={coverUrl}
              alt=""
              fill
              priority
              unoptimized
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover opacity-45 dark:opacity-40"
            />
          </div>
        )}

        <div className="container relative mx-auto max-w-[1440px] px-4 py-8 md:px-6 lg:py-10">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={routes.postCategories(postType)} />}>
                  专栏
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{category.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-normal"
                >
                  <Layers className="h-3 w-3" />
                  专栏导读
                </Badge>
                <Badge
                  variant="outline"
                  className="rounded-full px-3 py-0.5 text-[11px] font-normal text-muted-foreground"
                >
                  {posts.length} 篇文章
                </Badge>
              </div>

              <div className="flex items-center gap-3">
                {category.iconPreset ? (
                  <span className="text-3xl">{category.iconPreset}</span>
                ) : iconUrl ? (
                  <Image
                    src={iconUrl}
                    alt={category.name}
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-lg object-contain"
                  />
                ) : null}
                <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {category.name}
                </h1>
              </div>

              {category.excerpt && (
                <p className="text-base font-light leading-relaxed text-muted-foreground">
                  {category.excerpt}
                </p>
              )}
            </div>

            <ArticleNavigation
              mode="sheet"
              posts={posts}
              postType={postType}
              category={category}
            />
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-[1440px] px-4 py-8 md:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
          <ArticleNavigation
            posts={posts}
            postType={postType}
            category={category}
          />

          <div className="min-w-0 space-y-10">
            {parsedDesc && (
              <div className="rounded-3xl border border-border/70 bg-card/65 p-6 sm:p-8">
                <TanStackMarkdownRenderer
                  document={parsedDesc}
                  articleClassName="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-serif"
                />
              </div>
            )}

            <CollectionArticleList posts={posts} postType={postType} />
          </div>
        </div>
      </div>
    </div>
  );
}
