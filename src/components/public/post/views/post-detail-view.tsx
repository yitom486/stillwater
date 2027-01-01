import { RelatedProjects } from "@/components/public/projects/related-content";
import { useMemo } from "react";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { stripLeadingMarkdownHeading } from "@/lib/markdown/leading-heading";
import { ArrowLeft, ArrowRight, BookOpen, Download } from "lucide-react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import { PostMetricsBar } from "@/components/post-metrics-bar";
import { ArticleNavigation } from "@/components/public/docs/article-navigation";
import { CopyPageMenu } from "@/components/public/docs/copy-page-menu";
import { TableOfContents } from "@/components/public/mdx/utils/table-of-contents";
import { AiSummaryCard } from "@/components/public/post/components/ai-summary-card";
import { MobileReadingDock } from "@/components/public/post/components/mobile-reading-dock";
import { PostMeta } from "@/components/public/post/components/post-meta";
import { PostContent } from "@/components/public/post/content/post-content";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getSeriesNeighbors, sortSeriesPosts } from "@/lib/article-series";
import { getPostsByType } from "@/lib/content";
import type { PostDetail } from "@/lib/content-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";

interface PostDetailViewProps {
  post: PostDetail;
}

export function PostDetailView({ post }: PostDetailViewProps) {
  const { t } = useSiteLocale();
  const postType = post.postType;
  const essay = postType === "ideas";
  const coverUrl = essay
    ? null
    : getSafeImageUrl(post.coverMedia, "xlarge") ||
      getThumbnailUrl(post.coverMediaId, "xlarge");
  const toc = post.headings;
  const document = useMemo(() => post.usesMdxModule ? null :
    parseMarkdown(stripLeadingMarkdownHeading(post.rawContent), {
      extensions: docsMarkdownExtensions(),
      allowHtml: true,
    }), [post.rawContent, post.usesMdxModule]);
  const category = post.category;

  const seriesPosts = sortSeriesPosts(
    getPostsByType(postType, {
      categorySlug: category.slug,
      sort: category.postSortOrder,
    }),
  );
  const effectiveSeries = seriesPosts.length > 0 ? seriesPosts : [post];

  const hasSeriesSidebar = effectiveSeries.length >= 2;
  const hasTocSidebar = toc.length >= 2;

  const currentSlug = post.slug;
  const { previous, next } = getSeriesNeighbors(effectiveSeries, currentSlug);
  const markdownHref = routes.postMarkdown(postType, post.slug);
  const readerHref = routes.postRead(postType, post.slug);

  const layoutGridClass =
    hasSeriesSidebar && hasTocSidebar
      ? "grid grid-cols-1 gap-10 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_210px]"
      : hasSeriesSidebar
        ? "grid grid-cols-1 gap-10 lg:grid-cols-[220px_minmax(0,1fr)]"
        : hasTocSidebar
          ? "grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_210px]"
          : "mx-auto max-w-[46rem]";

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="border-b border-border/50 bg-background/60 backdrop-blur-sm">
        <div className="mx-auto flex min-h-12 max-w-[1440px] items-center justify-between gap-2 px-4 py-2 sm:min-h-14 sm:gap-3 md:px-6">
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="shrink-0">
                <BreadcrumbLink
                  render={
                    <Link
                      href={
                        essay
                          ? routes.postList(postType)
                          : routes.postCategories(postType)
                      }
                    />
                  }
                >
                  {essay ? t.post.essays : t.post.columns}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="shrink-0" />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbLink
                  className="block max-w-[12rem] truncate sm:max-w-none"
                  render={
                    <Link href={routes.postCategory(postType, category.slug)} />
                  }
                >
                  {category.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden shrink-0 sm:inline-flex" />
              <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
                <BreadcrumbPage className="block max-w-[28rem] truncate">
                  {post.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            {post.pdfUrl && (
              <Button
                variant="outline" size="sm" className="gap-2" nativeButton={false}
                render={<a href={post.pdfUrl} download={`${post.title}.pdf`} aria-label={t.post.downloadPdf} />}
              >
                <Download className="size-3.5" aria-hidden="true" />
                PDF
              </Button>
            )}
            <CopyPageMenu
              markdown={post.rawContent}
              markdownHref={markdownHref}
              readerHref={readerHref}
            />
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              nativeButton={false}
              render={<a href={readerHref} target="_blank" rel="noreferrer" />}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t.post.readerMode}</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-[1440px] px-4 py-8 md:px-6 lg:py-10">
        <div className={layoutGridClass}>
          {hasSeriesSidebar && (
            <ArticleNavigation
              posts={effectiveSeries}
              postType={postType}
              currentSlug={currentSlug}
              category={category}
            />
          )}

          <div className="min-w-0">
            <article className="post-sheet mx-auto w-full min-w-0 max-w-[50rem]" data-layout={post.folioTheme ?? undefined}>
              <header
                className={
                  coverUrl
                    ? "relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 sm:rounded-3xl sm:p-9"
                    : "space-y-4 sm:space-y-5"
                }
              >
                {coverUrl && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <Image
                      src={coverUrl}
                      alt={post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 896px"
                      className="object-cover object-center opacity-30"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/85 to-background/35" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-background/40" />
                  </div>
                )}

                <div className="relative z-10 space-y-5">
                  {!essay && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="px-3 py-1 text-xs font-normal"
                      >
                        {category.name}
                      </Badge>
                    </div>
                  )}

                  <h1 className="font-serif text-3xl font-semibold leading-[1.22] tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
                    {post.title}
                  </h1>

                  {post.excerpt && (
                    <p className="max-w-3xl text-base font-light leading-relaxed text-muted-foreground sm:text-lg">
                      {post.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <PostMeta
                      publishedAt={post.publishedAt || ""}
                      readingTime={post.readingTime || 0}
                    />
                    <PostMetricsBar slug={post.slug} />
                  </div>

                  {!essay && post.tags.length > 0 && (
                    <div className="hidden flex-wrap gap-2 sm:flex">
                      {post.tags.map((tag) => (
                        <Badge
                          key={tag.id}
                          variant="secondary"
                          className="rounded-full border-none bg-primary/10 px-3 py-0.5 text-[11px] font-normal text-primary backdrop-blur-sm"
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </header>

              {post.aiSummary && (
                <AiSummaryCard summary={post.aiSummary} className="mt-6" />
              )}

              <Separator className="my-8" />

              <PostContent
                slug={post.slug}
                folioTheme={post.folioTheme}
                sections={post.sections}
                usesMdxModule={post.usesMdxModule}
                tanstackDocument={document}
              />

              <RelatedProjects post={post} />

              {(previous || next) && (
                <nav className="mt-14 grid gap-4 border-t border-border/60 pt-8 sm:grid-cols-2">
                  {previous ? (
                    <Link
                      href={routes.postDetailSlug(postType, previous.slug)}
                      className="group rounded-2xl border border-border/70 bg-card/65 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card"
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                        {t.post.previous}
                      </span>
                      <span className="mt-2 line-clamp-2 block text-sm font-medium text-foreground">
                        {previous.title}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {next && (
                    <Link
                      href={routes.postDetailSlug(postType, next.slug)}
                      className="group rounded-2xl border border-border/70 bg-card/65 p-4 text-right transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card sm:col-start-2"
                    >
                      <span className="flex items-center justify-end gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        {t.post.next}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <span className="mt-2 line-clamp-2 block text-sm font-medium text-foreground">
                        {next.title}
                      </span>
                    </Link>
                  )}
                </nav>
              )}
            </article>
          </div>

          {hasTocSidebar && (
            <TableOfContents
              toc={toc}
              mode="sidebar"
              className="hidden self-start xl:sticky xl:top-24 xl:block"
            />
          )}
        </div>
      </div>

      <MobileReadingDock
        toc={toc}
        seriesPosts={hasSeriesSidebar ? effectiveSeries : []}
        postType={postType}
        currentSlug={currentSlug}
        categoryName={category.name}
        markdown={post.rawContent}
        pdfHref={post.pdfUrl}
        readerHref={readerHref}
      />
    </div>
  );
}
