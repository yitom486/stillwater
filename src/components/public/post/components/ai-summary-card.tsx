"use client";

import { Markdown } from "@tanstack/markdown/react";
import { ChevronDown, Sparkles } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import type { PostAiSummary, SummaryLocale } from "@/lib/content-types";
import { SITE_LOCALES, useSiteLocale } from "@/lib/site-i18n";
import { summaryMath } from "@/lib/summary-math";
import { cn } from "@/lib/utils";

const KatexMath = lazy(() =>
  import("@/components/public/mdx/components/katex-math").then(({ KatexMath }) => ({ default: KatexMath })),
);
const extensions = [summaryMath()];
const components = {
  SummaryMath({ latex, mode }: { latex: string; mode: string }) {
    return (
      <Suspense fallback={<span>{latex}</span>}>
        <KatexMath latex={latex} isBlock={mode === "display"} />
      </Suspense>
    );
  },
};

export function SummaryMarkdown({ note }: { note: string }) {
  return (
    <Markdown allowHtml={false} extensions={extensions} components={components}>
      {note}
    </Markdown>
  );
}

interface AiSummaryCardProps {
  summary: PostAiSummary | null;
  className?: string;
  defaultOpen?: boolean;
}

function resolveNoteText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  // Graceful fallback if any legacy structured cache object is ever encountered.
  if (value && typeof value === "object") {
    const obj = value as {
      tldr?: string;
      keyPoints?: string[];
      readingNote?: string;
    };
    const parts: string[] = [];
    if (obj.tldr) parts.push(obj.tldr);
    if (Array.isArray(obj.keyPoints) && obj.keyPoints.length > 0) {
      parts.push(obj.keyPoints.map((p) => `- ${p}`).join("\n"));
    }
    if (obj.readingNote) parts.push(`> ${obj.readingNote}`);
    return parts.join("\n\n").trim();
  }
  return "";
}

export function AiSummaryCard({
  summary,
  className,
  defaultOpen = false,
}: AiSummaryCardProps) {
  const { locale, t } = useSiteLocale();
  const [open, setOpen] = useState(defaultOpen);
  const [activeLocale, setActiveLocale] = useState<SummaryLocale>(locale);

  useEffect(() => {
    setActiveLocale(locale);
  }, [locale]);

  if (!summary) return null;

  const note =
    resolveNoteText(summary.locales[activeLocale]) ||
    resolveNoteText(summary.locales[locale]) ||
    resolveNoteText(summary.locales.zh) ||
    resolveNoteText(summary.locales.en);

  if (!note) return null;

  const modelLabel = summary.reasoningEffort
    ? `${summary.model} · ${summary.reasoningEffort}`
    : summary.model;

  return (
    <section
      aria-label={t.post.aiSummaryTitle}
      className={cn(
        "rounded-2xl border border-border/70 bg-card/55 transition-colors",
        open && "border-primary/35 bg-card/85",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left sm:px-5 sm:py-3.5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="font-serif text-sm font-semibold text-foreground">
              {t.post.aiSummaryTitle}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {t.post.aiSummarySubtitle}
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground">
          <span className="hidden sm:inline">
            {open ? t.post.aiSummaryCollapse : t.post.aiSummaryExpand}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              open && "rotate-180 text-primary",
            )}
          />
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-border/55 px-4 pb-5 pt-4 sm:px-6 sm:pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 wrap-anywhere text-xs text-muted-foreground" title={modelLabel}>
              {t.post.aiSummaryGeneratedBy(summary.author ?? modelLabel)}
            </span>
            <div
              role="group"
              aria-label={t.nav.switchLanguage}
              className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/70 p-0.5"
            >
              {SITE_LOCALES.map((item) => {
                const selected = item.code === activeLocale;
                return (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveLocale(item.code)}
                    className={cn(
                      "cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] transition-colors",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-p:leading-7 prose-p:text-foreground/90 prose-blockquote:border-l-seal/70 prose-blockquote:text-muted-foreground prose-strong:text-foreground prose-li:text-foreground/85 prose-code:rounded prose-code:bg-muted/70 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[12px] prose-code:before:content-none prose-code:after:content-none">
            <SummaryMarkdown note={note} />
          </div>
        </div>
      )}
    </section>
  );
}
