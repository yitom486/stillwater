import { RelatedProjects } from "@/components/public/projects/related-content";
import { ArrowLeft, ArrowRight, Loader2, Maximize2, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/compat/app-link";
import { PostMetricsBar } from "@/components/post-metrics-bar";
import { AiSummaryCard } from "@/components/public/post/components/ai-summary-card";
import { MobileReadingDock } from "@/components/public/post/components/mobile-reading-dock";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTheme } from "@/components/theme-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getSeriesNeighbors, sortSeriesPosts } from "@/lib/article-series";
import { getPostsByType } from "@/lib/content";
import type { PostDetail } from "@/lib/content-types";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";

interface HtmlPostViewProps {
  post: PostDetail;
}

export function HtmlPostView({ post }: HtmlPostViewProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useSiteLocale();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [frameHeight, setFrameHeight] = useState<number>(720);
  const [loaded, setLoaded] = useState(false);

  // Lock initial theme into iframe src once per slug so toggling themes syncs
  // cleanly via postMessage without reloading and wiping interactive state.
  const [initialThemeBySlug, setInitialThemeBySlug] = useState(() => ({
    slug: post.slug,
    theme: resolvedTheme,
  }));

  useEffect(() => {
    if (initialThemeBySlug.slug !== post.slug) {
      setInitialThemeBySlug({ slug: post.slug, theme: resolvedTheme });
      setLoaded(false);
      setFrameHeight(720);
    }
  }, [post.slug, initialThemeBySlug.slug, resolvedTheme]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; slug?: string; height?: number; offsetTop?: number }
        | null;
      if (!data || data.slug !== post.slug) return;
      if (data.type === "stillwater:ready") {
        setLoaded(true);
      } else if (
        data.type === "stillwater:height" &&
        typeof data.height === "number" &&
        Number.isFinite(data.height)
      ) {
        setLoaded(true);
        setFrameHeight(Math.max(480, Math.ceil(data.height) + 16));
      } else if (
        data.type === "stillwater:scroll-offset" &&
        typeof data.offsetTop === "number" &&
        Number.isFinite(data.offsetTop) &&
        iframeRef.current
      ) {
        const frameTop =
          iframeRef.current.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: Math.max(0, frameTop + data.offsetTop - 128),
          behavior: "smooth",
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post.slug]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: "stillwater:theme", theme: resolvedTheme },
      window.location.origin,
    );
  }, [resolvedTheme]);

  const handleIframeLoad = () => {
    setLoaded(true);
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: "stillwater:theme", theme: resolvedTheme },
      window.location.origin,
    );
  };

  if (!post.htmlUrl) {
    return (
      <div className="container mx-auto py-24 text-center text-muted-foreground">
        {t.htmlPost.missingArtifact}
      </div>
    );
  }

  const isFullpage = post.htmlRenderMode === "fullpage";
  const iframeSrc = `${post.htmlUrl}?theme=${initialThemeBySlug.theme}`;
  const backHref = routes.postCategory(post.postType, post.category.slug);

  const seriesPosts = sortSeriesPosts(
    getPostsByType(post.postType, {
      categorySlug: post.category.slug,
      sort: post.category.postSortOrder,
    }),
  );

  const handleSelectHtmlHeading = (id: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: "stillwater:scroll-to",
        id,
        mode: isFullpage ? "internal" : "report",
      },
      window.location.origin,
    );
  };

  const handleHtmlBackToTop = () => {
    if (isFullpage) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "stillwater:scroll-top" },
        window.location.origin,
      );
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isFullpage) {
    return (
      <div className="fixed inset-0 z-50 bg-background">
        <div className="fixed left-4 top-4 z-50 flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/80 p-1 shadow-sm backdrop-blur-md">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted/70"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {t.brandName} · {t.htmlPost.back}
              </span>
            </Link>
            <div className="hidden h-4 w-px bg-border/70 sm:block" />
            <div className="hidden px-2 sm:block">
              <PostMetricsBar slug={post.slug} />
            </div>
            {post.aiSummary && (
              <>
                <div className="h-4 w-px bg-border/70" />
                <Sheet>
                  <SheetTrigger
                    render={
                      <button
                        type="button"
                        aria-label={t.post.aiSummaryTitle}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                      />
                    }
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {t.post.aiSummaryTitle}
                    </span>
                  </SheetTrigger>
                  <SheetContent
                    side="right"
                    className="w-[92vw] overflow-y-auto p-4 sm:max-w-lg sm:p-5"
                  >
                    <SheetHeader className="sr-only">
                      <SheetTitle>{t.post.aiSummaryTitle}</SheetTitle>
                      <SheetDescription>
                        {t.post.aiSummarySubtitle}
                      </SheetDescription>
                    </SheetHeader>
                    <AiSummaryCard
                      summary={post.aiSummary}
                      defaultOpen
                      className="mt-8 border-none bg-transparent"
                    />
                  </SheetContent>
                </Sheet>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>

        {!loaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>{t.htmlPost.loading}</span>
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title={post.title}
          onLoad={handleIframeLoad}
          className={cn(
            "h-full w-full border-0 transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-forms"
        />

        <MobileReadingDock
          toc={post.headings}
          seriesPosts={seriesPosts.length >= 2 ? seriesPosts : []}
          postType={post.postType}
          currentSlug={post.slug}
          categoryName={post.category.name}
          onSelectHeading={handleSelectHtmlHeading}
          onBackToTop={handleHtmlBackToTop}
          alwaysVisible
        />
      </div>
    );
  }

  const { previous, next } = getSeriesNeighbors(
    seriesPosts.length > 0 ? seriesPosts : [post],
    post.slug,
  );

  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-16 z-30 border-b border-border/50 bg-background/85 backdrop-blur-md md:top-18">
        <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5 text-xs">
            <Link
              href={backHref}
              className="inline-flex shrink-0 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{post.category.name}</span>
            </Link>
            <span className="hidden text-border sm:inline">/</span>
            <span className="hidden truncate font-medium text-foreground sm:inline">
              {post.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <div className="hidden sm:block">
              <PostMetricsBar slug={post.slug} />
            </div>
            <a
              href={post.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">{t.htmlPost.openStandalone}</span>
            </a>
          </div>
        </div>
      </div>

      {post.aiSummary && (
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 md:px-6">
          <AiSummaryCard summary={post.aiSummary} />
        </div>
      )}

      <div className="relative w-full flex-1">
        {!loaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex min-h-[360px] items-start justify-center bg-background pt-24">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>{t.htmlPost.loading}</span>
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title={post.title}
          onLoad={handleIframeLoad}
          style={{ height: `${frameHeight}px` }}
          className={cn(
            "block w-full border-0 bg-background transition-[height,opacity] duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-forms"
        />
      </div>

      <div className="mx-auto max-w-5xl px-4 md:px-6"><RelatedProjects post={post} /></div>

      {(previous || next) && (
        <div className="border-t border-border/60 bg-background/80">
          <nav className="mx-auto grid max-w-5xl gap-4 px-4 py-8 sm:grid-cols-2 md:px-6">
            {previous ? (
              <Link
                href={routes.postDetailSlug(post.postType, previous.slug)}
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
                href={routes.postDetailSlug(post.postType, next.slug)}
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
        </div>
      )}
      <MobileReadingDock
        toc={post.headings}
        seriesPosts={seriesPosts.length >= 2 ? seriesPosts : []}
        postType={post.postType}
        currentSlug={post.slug}
        categoryName={post.category.name}
        onSelectHeading={handleSelectHtmlHeading}
        onBackToTop={handleHtmlBackToTop}
        alwaysVisible
      />
    </div>
  );
}
