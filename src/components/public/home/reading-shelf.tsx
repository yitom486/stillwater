import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import Link from "@/components/compat/app-link";
import { Button } from "@/components/ui/button";
import type { ContentPost } from "@/lib/content-types";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";

type FilterId = "all" | "articles" | "ideas";

function diversifyByCategory(posts: ContentPost[], maxPerCategoryFirstPass: number): ContentPost[] {
  const counts = new Map<string, number>();
  const primary: ContentPost[] = [];
  const overflow: ContentPost[] = [];

  for (const post of posts) {
    const key = post.categorySlug || post.postType;
    const seen = counts.get(key) ?? 0;
    if (seen < maxPerCategoryFirstPass) {
      counts.set(key, seen + 1);
      primary.push(post);
    } else {
      overflow.push(post);
    }
  }

  return [...primary, ...overflow];
}

function interleaveByCategory(posts: ContentPost[]): ContentPost[] {
  const buckets = new Map<string, ContentPost[]>();
  for (const post of posts) {
    const key = post.categorySlug || post.postType;
    const list = buckets.get(key);
    if (list) list.push(post);
    else buckets.set(key, [post]);
  }

  const queues = Array.from(buckets.values());
  const result: ContentPost[] = [];
  let index = 0;
  let added = true;
  while (added) {
    added = false;
    for (const queue of queues) {
      if (index < queue.length) {
        result.push(queue[index]!);
        added = true;
      }
    }
    index += 1;
  }
  return result;
}

export function ReadingShelf({ posts }: { posts: ContentPost[] }) {
  const { t } = useSiteLocale();
  const [filter, setFilter] = useState<FilterId>("all");
  const [limit, setLimit] = useState(6);

  const filterItems: ReadonlyArray<{ id: FilterId; label: string }> = [
    { id: "all", label: t.home.filterAll },
    { id: "articles", label: t.home.filterColumns },
    { id: "ideas", label: t.home.filterEssays },
  ];

  const filtered = useMemo(() => {
    if (filter === "all") {
      return diversifyByCategory(posts, 2);
    }
    if (filter === "articles") {
      return interleaveByCategory(
        posts.filter((post) => post.postType === "articles"),
      );
    }
    return posts.filter((post) => post.postType === "ideas");
  }, [posts, filter]);

  return (
    <section aria-labelledby="recent">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2
          id="recent"
          className="font-serif text-2xl font-semibold tracking-widest"
        >
          {t.home.recent}
        </h2>
        <div role="group" aria-label={t.home.recent} className="flex gap-1 sm:gap-4">
          {filterItems.map(({ id, label }) => (
            <Button
              key={id}
              variant="ghost"
              aria-pressed={id === filter}
              onClick={() => {
                setFilter(id);
                setLimit(6);
              }}
              className="h-10 rounded-none border-b px-2 text-muted-foreground aria-pressed:border-primary aria-pressed:text-primary"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <ul className="divide-y divide-border/70 border-y border-border/70">
        {filtered.slice(0, limit).map((post) => (
          <li key={post.id}>
            <Link
              href={routes.postDetailSlug(post.postType, post.slug)}
              className="group grid items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
            >
              <time
                dateTime={post.publishedAt ?? undefined}
                className="font-mono text-xs text-muted-foreground"
              >
                {(post.publishedAt ?? post.createdAt).slice(0, 10)}
              </time>
              <div>
                <h3 className="font-serif text-lg font-semibold leading-relaxed transition-colors group-hover:text-primary sm:text-xl">
                  {post.title}
                </h3>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  {post.categoryName} · {t.home.readingMinutes(post.readingTime)}
                </p>
              </div>
              <ArrowUpRight className="hidden size-4 text-muted-foreground group-hover:text-primary sm:block" />
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && (
        <p className="py-6 text-sm text-muted-foreground">{t.home.noRecent}</p>
      )}
      {filtered.length > limit && (
        <Button
          variant="link"
          className="mx-auto mt-4 flex h-10"
          onClick={() => setLimit(limit + 6)}
        >
          {t.home.loadMore}
        </Button>
      )}
    </section>
  );
}
