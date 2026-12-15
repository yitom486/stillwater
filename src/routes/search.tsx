import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Search, SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { siteConfig } from "@/config/site";
import {
  createSearch,
  destination,
  siteEntries,
  snippet,
} from "@/lib/site-search";
import { useSiteLocale } from "@/lib/site-i18n";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    search: typeof search.search === "string" ? search.search : undefined,
  }),
  head: () => ({ meta: [{ title: `Search | ${siteConfig.name}` }] }),
  component: SearchPage,
});

function SearchPage() {
  const { t } = useSiteLocale();
  const { search = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(search);
  useEffect(() => setQuery(search), [search]);
  useEffect(() => {
    if (query === search) return;
    const timer = setTimeout(() => {
      void navigate({
        search: { search: query || undefined },
        replace: true,
        resetScroll: false,
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [navigate, query, search]);

  const entries = useMemo(() => siteEntries(t), [t]);
  const find = useMemo(() => createSearch(entries), [entries]);
  const matches = useMemo(
    () =>
      query.trim()
        ? find(query)
        : entries.filter((item) => item.kind === "project"),
    [entries, find, query],
  );
  const labels = {
    project: t.projects.title,
    guide: t.projects.guide,
    post: t.search.post,
    column: t.home.columnsTitle,
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="mb-6 font-serif text-3xl font-semibold">
        {t.search.title}
      </h1>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={t.search.title}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.search.placeholder}
          className="h-12 rounded-xl bg-card pl-11 pr-4"
        />
      </div>
      <p role="status" className="mb-3 mt-8 text-sm text-muted-foreground">
        {query.trim()
          ? t.search.resultsCount(matches.length)
          : t.projects.title}
      </p>
      {matches.length ? (
        <ul className="divide-y border-y">
          {matches.map((item) => (
            <li key={item.to + ":" + (item.doc ?? "")}>
              <Link
                {...destination(item, query)}
                className="group block py-5 focus-visible:outline-primary"
              >
                <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="text-primary">{labels[item.kind]}</span>
                  {item.kind !== "project" && <span>· {item.label}</span>}
                </div>
                <h2 className="flex items-center justify-between gap-4 font-serif text-xl font-semibold group-hover:text-primary">
                  {item.title}
                  <ArrowRight
                    aria-hidden
                    className="size-4 shrink-0 text-primary"
                  />
                </h2>
                {item.text && (
                  <p className="mt-1.5 line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
                    {snippet(item.text, query)}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-14 text-center text-muted-foreground">
          <SearchX aria-hidden className="mx-auto mb-4 size-8" />
          <p>{t.search.empty}</p>
        </div>
      )}
    </div>
  );
}
