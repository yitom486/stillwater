import { createFileRoute } from "@tanstack/react-router";
import Fuse from "fuse.js";
import { AlertCircle, Search as SearchIcon, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { PostCard } from "@/components/public/post/views/post-card";
import { siteConfig } from "@/config/site";
import { getAllPublishedPosts } from "@/lib/content";
import { useSiteLocale } from "@/lib/site-i18n";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    search: typeof search.search === "string" ? search.search : undefined,
  }),
  head: () => ({
    meta: [{ title: `Search | ${siteConfig.name}` }],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { t } = useSiteLocale();
  const { search: initialQuery = "" } = Route.useSearch();
  const [query, setQuery] = useState(initialQuery);
  const allPosts = useMemo(() => getAllPublishedPosts(), []);

  const fuse = useMemo(
    () =>
      new Fuse(allPosts, {
        keys: ["title", "excerpt", "categoryName", "tags.name"],
        threshold: 0.35,
      }),
    [allPosts],
  );

  const matchedPosts = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return fuse.search(trimmed).map((res) => res.item);
  }, [fuse, query]);

  return (
    <div className="container mx-auto min-h-screen max-w-[1440px] px-4 py-8 md:py-12">
      <div className="mx-auto mb-10 max-w-2xl">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full rounded-xl border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none transition-colors focus:border-primary/60"
          />
        </div>
      </div>

      {!query.trim() ? (
        <div className="flex min-h-[35vh] flex-col items-center justify-center p-8 text-center">
          <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground opacity-50" />
          <h2 className="mb-2 text-xl font-semibold">{t.search.title}</h2>
          <p className="text-muted-foreground">
            {t.home.postsCount(allPosts.length)}
          </p>
        </div>
      ) : matchedPosts.length === 0 ? (
        <div className="flex min-h-[35vh] flex-col items-center justify-center p-8 text-center">
          <SearchX className="mb-4 h-12 w-12 text-muted-foreground opacity-50" />
          <h2 className="mb-2 text-xl font-semibold">{t.command.empty}</h2>
          <p className="text-muted-foreground">{t.search.empty}</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight">
              <span className="text-primary">&quot;{query}&quot;</span>
            </h1>
            <span className="text-sm text-muted-foreground">
              {t.search.resultsCount(matchedPosts.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
            {matchedPosts.map((post) => (
              <PostCard key={post.id} post={post} postType={post.postType} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
