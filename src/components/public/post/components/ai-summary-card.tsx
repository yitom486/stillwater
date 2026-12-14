"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { PostAiSummary, SummaryLocale } from "@/lib/content-types";
import { SITE_LOCALES, useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";

interface AiSummaryCardProps {
  summary: PostAiSummary | null;
  className?: string;
}

export function AiSummaryCard({ summary, className }: AiSummaryCardProps) {
  const { locale, t } = useSiteLocale();
  const [open, setOpen] = useState(false);
  const [activeLocale, setActiveLocale] = useState<SummaryLocale>(locale);

  useEffect(() => {
    setActiveLocale(locale);
  }, [locale]);

  if (!summary) return null;

  const current =
    summary.locales[activeLocale] ??
    summary.locales[locale] ??
    summary.locales.zh ??
    summary.locales.en;

  if (!current) return null;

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
        <div className="space-y-4 border-t border-border/55 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              TL;DR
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

          <p className="text-sm leading-7 text-foreground/95 sm:text-[15px]">
            {current.tldr}
          </p>

          {current.keyPoints.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                {t.post.aiSummaryKeyPoints}
              </p>
              <ol className="space-y-1.5">
                {current.keyPoints.map((point, index) => (
                  <li
                    key={`${activeLocale}-${index}`}
                    className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground"
                  >
                    <span className="mt-0.5 shrink-0 font-mono text-[11px] tabular-nums text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {current.readingNote && (
            <p className="border-l-2 border-seal/60 pl-3 text-xs leading-6 text-muted-foreground">
              <span className="font-medium text-foreground/85">
                {t.post.aiSummaryNote}：
              </span>
              {current.readingNote}
            </p>
          )}

          <p className="font-mono text-[11px] text-muted-foreground/75">
            {t.post.aiSummaryGeneratedBy(summary.model)}
          </p>
        </div>
      )}
    </section>
  );
}
