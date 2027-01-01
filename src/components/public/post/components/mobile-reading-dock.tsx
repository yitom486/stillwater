"use client";

import { ArrowUp, BookOpen, Copy, Download, List } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Link from "@/components/compat/app-link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPostHref } from "@/lib/article-series";
import type { TocHeading } from "@/lib/content-types";
import type { ApiData, PostShortResponse, PostType } from "@/lib/legacy-types";
import { useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";

interface MobileReadingDockProps {
  toc: TocHeading[];
  seriesPosts?: ApiData<PostShortResponse>[];
  postType: PostType | string;
  currentSlug: string;
  categoryName?: string;
  /** Optional custom heading jump handler (used for HTML iframe documents). */
  onSelectHeading?: (id: string) => void;
  /** Optional custom scroll-to-top handler (used for fullpage HTML iframe). */
  onBackToTop?: () => void;
  /** Show on all screen sizes (e.g. fullpage HTML mode without desktop sidebars). */
  alwaysVisible?: boolean;
  /** Optional raw markdown for quick mobile copy action. */
  markdown?: string;
  /** Optional clean reader mode URL for mobile quick open. */
  readerHref?: string;
  pdfHref?: string | null;
}

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function MobileReadingDock({
  toc,
  seriesPosts = [],
  postType,
  currentSlug,
  categoryName,
  onSelectHeading,
  onBackToTop,
  alwaysVisible = false,
  markdown,
  readerHref,
  pdfHref,
}: MobileReadingDockProps) {
  const { t } = useSiteLocale();
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? "");

  const outlineItems = useMemo(() => {
    const subHeadings = toc.filter((item) => item.level >= 2);
    return subHeadings.length > 0 ? subHeadings : toc;
  }, [toc]);

  const hasOutline = outlineItems.length >= 2;
  const hasSeries = seriesPosts.length >= 2;
  const hasQuickActions = Boolean(markdown || readerHref || pdfHref);
  const [tab, setTab] = useState<"outline" | "series">(
    hasOutline ? "outline" : "series",
  );

  useEffect(() => {
    if (tab === "outline" && !hasOutline && hasSeries) setTab("series");
    else if (tab === "series" && !hasSeries && hasOutline) setTab("outline");
  }, [hasOutline, hasSeries, tab]);

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    if (!hasOutline || onSelectHeading) return;
    const elements = outlineItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: [0, 1] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [hasOutline, outlineItems, onSelectHeading]);

  if (!hasOutline && !hasSeries && !hasQuickActions) return null;

  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  const handleCopyMarkdown = async () => {
    if (!markdown) return;
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success(t.ideas.copied);
      setOpen(false);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleHeadingClick = (id: string) => {
    setActiveId(id);
    setOpen(false);
    if (onSelectHeading) {
      onSelectHeading(id);
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${encodeURIComponent(id)}`);
    }
  };

  const handleBackToTop = () => {
    setOpen(false);
    if (onBackToTop) {
      onBackToTop();
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      className={cn(
        "fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40",
        !alwaysVisible && "xl:hidden",
      )}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <button
              type="button"
              aria-label={t.readingDock.openAria}
              className="group relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-border/80 bg-background/90 text-foreground shadow-lg shadow-black/15 backdrop-blur-md transition-transform active:scale-95"
            />
          }
        >
          <svg
            viewBox="0 0 48 48"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="24"
              cy="24"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="2"
            />
            <circle
              cx="24"
              cy="24"
              r={RING_RADIUS}
              fill="none"
              className="stroke-primary transition-[stroke-dashoffset] duration-150"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <List className="relative z-10 h-4 w-4 text-foreground transition-colors group-hover:text-primary" />
        </SheetTrigger>

        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto flex max-h-[76dvh] w-full max-w-xl flex-col rounded-t-3xl border-t border-border/75 bg-background/96 px-0 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl"
        >
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-border" />

          <SheetHeader className="flex-row items-center justify-between gap-2 border-b border-border/60 px-5 pb-3 pt-1">
            {hasOutline && hasSeries ? (
              <div
                role="tablist"
                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/50 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "outline"}
                  onClick={() => setTab("outline")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    tab === "outline"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>{t.readingDock.outlineTab}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "series"}
                  onClick={() => setTab("series")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    tab === "series"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{t.readingDock.seriesTab}</span>
                </button>
              </div>
            ) : (
              <SheetTitle className="flex items-center gap-2 font-serif text-sm font-semibold">
                {hasOutline ? (
                  <>
                    <List className="h-4 w-4 text-primary" />
                    <span>{t.readingDock.outlineTab}</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="h-4 w-4 text-primary" />
                    <span>{categoryName || t.readingDock.seriesTab}</span>
                  </>
                )}
              </SheetTitle>
            )}

            <SheetDescription className="sr-only">
              {t.readingDock.openAria}
            </SheetDescription>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToTop}
              className="h-8 gap-1 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{t.readingDock.backToTop}</span>
            </Button>
          </SheetHeader>

          {(hasOutline || hasSeries) && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3">
              {tab === "outline" && hasOutline ? (
                <ul className="space-y-0.5">
                  {outlineItems.map((item) => {
                    const isActive = activeId === item.id;
                    const depth = Math.max(0, item.level - 2);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleHeadingClick(item.id)}
                          style={{ paddingLeft: `${12 + depth * 14}px` }}
                          className={cn(
                            "w-full cursor-pointer border-l py-2 pr-2 text-left text-sm leading-5 transition-colors",
                            isActive
                              ? "border-primary font-medium text-foreground"
                              : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground",
                          )}
                        >
                          {item.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ol className="space-y-1">
                  {seriesPosts.map((post, index) => {
                    const active =
                      post.slug === currentSlug || post.id === currentSlug;
                    return (
                      <li key={post.id}>
                        <Link
                          href={getPostHref(postType, post)}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm leading-5 transition-colors",
                            active
                              ? "bg-muted/85 font-medium text-foreground"
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 shrink-0 font-mono text-[11px] tabular-nums",
                              active ? "text-primary" : "opacity-55",
                            )}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="line-clamp-2">{post.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}

          {hasQuickActions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border/60 px-4 pt-3 md:hidden">
              {pdfHref && (
                <Button
                  variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl text-xs"
                  nativeButton={false}
                  render={<a href={pdfHref} download aria-label={t.post.downloadPdf} />}
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  PDF
                </Button>
              )}
              {markdown && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyMarkdown}
                  className="h-9 flex-1 gap-1.5 rounded-xl text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t.post.copyMarkdown}</span>
                </Button>
              )}
              {readerHref && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1 gap-1.5 rounded-xl text-xs"
                  nativeButton={false}
                  render={
                    <a
                      href={readerHref}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setOpen(false)}
                    />
                  }
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{t.post.readerMode}</span>
                </Button>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
