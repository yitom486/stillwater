import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/compat/app-link";
import { PostMetricsBar } from "@/components/post-metrics-bar";
import { useTheme } from "@/components/theme-provider";
import { siteConfig } from "@/config/site";
import { getSeriesNeighbors, sortSeriesPosts } from "@/lib/article-series";
import { getPostsByType } from "@/lib/content";
import type { ContentPost } from "@/lib/content-types";
import { routes } from "@/lib/routes";

interface HtmlPostViewProps {
  post: ContentPost;
}

export function HtmlPostView({ post }: HtmlPostViewProps) {
  const { resolvedTheme } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [frameHeight, setFrameHeight] = useState<number>(820);
  const isFullpage = post.htmlRenderMode === "fullpage";

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; slug?: string; height?: number }
        | null;
      if (
        data?.type === "stillwater:height" &&
        data.slug === post.slug &&
        typeof data.height === "number" &&
        Number.isFinite(data.height)
      ) {
        setFrameHeight(Math.max(480, Math.ceil(data.height) + 16));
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

  if (!post.htmlUrl) {
    return (
      <div className="container mx-auto py-24 text-center text-muted-foreground">
        未找到该 HTML 文档的构建产物。
      </div>
    );
  }

  const iframeSrc = `${post.htmlUrl}?theme=${resolvedTheme}`;
  const backHref = routes.postCategory(post.postType, post.category.slug);

  if (isFullpage) {
    return (
      <div className="fixed inset-0 z-50 bg-background">
        <div className="fixed left-4 top-4 z-50 flex items-center gap-2">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/75 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md transition-opacity hover:bg-background"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{siteConfig.name} · 返回</span>
          </Link>
        </div>

        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title={post.title}
          className="h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-forms"
        />
      </div>
    );
  }

  const seriesPosts = sortSeriesPosts(
    getPostsByType(post.postType, {
      categorySlug: post.category.slug,
      sort: post.category.postSortOrder,
    }),
  );
  const { previous, next } = getSeriesNeighbors(
    seriesPosts.length > 0 ? seriesPosts : [post],
    post.slug,
  );

  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-16 z-30 border-b border-border/50 bg-background/85 backdrop-blur-md">
        <div className="container mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3 text-xs">
            <Link
              href={backHref}
              className="inline-flex shrink-0 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{post.category.name}</span>
            </Link>
            <span className="text-border">/</span>
            <span className="truncate font-medium text-foreground">
              {post.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <div className="hidden sm:block">
              <PostMetricsBar slug={post.slug} />
            </div>
            <a
              href={post.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">独立全屏</span>
            </a>
          </div>
        </div>
      </div>

      <div className="w-full flex-1">
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title={post.title}
          style={{ height: `${frameHeight}px` }}
          className="block w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-forms"
        />
      </div>

      {(previous || next) && (
        <div className="border-t border-border/60 bg-background/80">
          <nav className="container mx-auto grid max-w-5xl gap-4 px-4 py-8 sm:grid-cols-2 md:px-6">
            {previous ? (
              <Link
                href={routes.postDetailSlug(post.postType, previous.slug)}
                className="group rounded-xl border border-border/60 p-4 transition-colors hover:border-emerald-500/40 hover:bg-muted/30"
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
                href={routes.postDetailSlug(post.postType, next.slug)}
                className="group rounded-xl border border-border/60 p-4 text-right transition-colors hover:border-emerald-500/40 hover:bg-muted/30 sm:col-start-2"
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
        </div>
      )}
    </div>
  );
}
