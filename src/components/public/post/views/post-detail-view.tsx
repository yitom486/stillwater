import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import { PostMetricsBar } from "@/components/post-metrics-bar";
import { ArticleNavigation } from "@/components/public/docs/article-navigation";
import { CopyPageMenu } from "@/components/public/docs/copy-page-menu";
import { TableOfContents } from "@/components/public/mdx/utils/table-of-contents";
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
import type { ContentPost } from "@/lib/content-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";

interface PostDetailViewProps {
  post: ContentPost;
}

export function PostDetailView({ post }: PostDetailViewProps) {
  const postType = post.postType;
  const coverUrl =
    getSafeImageUrl(post.coverMedia, "xlarge") ||
    getThumbnailUrl(post.coverMediaId, "xlarge");
  const toc = post.headings;
  const category = post.category;

  const seriesPosts = sortSeriesPosts(
    getPostsByType(postType, {
      categorySlug: category.slug,
      sort: category.postSortOrder,
    }),
  );
  const effectiveSeries = seriesPosts.length > 0 ? seriesPosts : [post];

  const currentSlug = post.slug;
  const { previous, next } = getSeriesNeighbors(effectiveSeries, currentSlug);
  const markdownHref = routes.postMarkdown(postType, post.slug);
  const readerHref = routes.postRead(postType, post.slug);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="border-b border-border/50 bg-background/60 backdrop-blur-sm">
        <div className="container mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 md:px-6">
          <Breadcrumb className="min-w-0">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={routes.postCategories(postType)} />}>
                  专栏
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={routes.postCategory(postType, category.slug)} />}>
                  {category.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="block max-w-[28rem] truncate">
                  {post.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex items-center gap-2">
            <ArticleNavigation
              mode="sheet"
              posts={effectiveSeries}
              postType={postType}
              currentSlug={currentSlug}
              category={category}
            />
            <TableOfContents toc={toc} mode="sheet" />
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
              <span className="hidden sm:inline">分段阅读</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-[1440px] px-4 py-8 md:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_200px]">
          <ArticleNavigation
            posts={effectiveSeries}
            postType={postType}
            currentSlug={currentSlug}
            category={category}
          />

          <div className="min-w-0">
            <article className="mx-auto w-full min-w-0 max-w-4xl">
              <header
                className={
                  coverUrl
                    ? "relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 sm:p-9"
                    : "space-y-5"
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
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-full px-3 py-0.5 text-[11px] font-normal"
                    >
                      {postType === "ideas" ? "Thought" : "Article"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="rounded-full bg-background/60 px-3 py-0.5 text-[11px] font-normal text-muted-foreground backdrop-blur-sm"
                    >
                      {category.name}
                    </Badge>
                  </div>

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
                      author={{
                        username: post.author.username,
                        full_name: post.author.fullName || undefined,
                        avatar: post.author.avatar || undefined,
                      }}
                      publishedAt={post.publishedAt || ""}
                      readingTime={post.readingTime || 0}
                    />
                    <PostMetricsBar slug={post.slug} />
                  </div>

                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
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

              <Separator className="my-8" />

              <PostContent
                slug={post.slug}
                usesMdxModule={post.usesMdxModule}
                tanstackDocument={post.document}
              />

              {(previous || next) && (
                <nav className="mt-14 grid gap-4 border-t border-border/60 pt-8 sm:grid-cols-2">
                  {previous ? (
                    <Link
                      href={routes.postDetailSlug(postType, previous.slug)}
                      className="group rounded-2xl border border-border/70 bg-card/65 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card"
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                        上一篇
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
                        下一篇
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

          <TableOfContents
            toc={toc}
            mode="sidebar"
            className="hidden self-start xl:sticky xl:top-20 xl:block"
          />
        </div>
      </div>
    </div>
  );
}
