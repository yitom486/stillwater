import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import type { ContentPost } from "@/lib/content-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

type ShelfFilter = "all" | "articles" | "ideas";

const FILTERS: Array<{ id: ShelfFilter; label: string }> = [
  { id: "all", label: "全部更新" },
  { id: "articles", label: "专栏长文" },
  { id: "ideas", label: "灵感漫笔" },
];

interface ReadingShelfProps {
  posts: ContentPost[];
}

export function ReadingShelf({ posts }: ReadingShelfProps) {
  const [filter, setFilter] = useState<ShelfFilter>("all");

  const visiblePosts = useMemo(() => {
    const list =
      filter === "all"
        ? posts
        : posts.filter((item) => item.postType === filter);
    return list.slice(0, 8);
  }, [posts, filter]);

  return (
    <section className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Reading Stream
          </p>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            最新落笔
          </h2>
        </div>

        <div className="inline-flex w-fit items-center gap-1 rounded-full border border-border/70 bg-muted/45 p-1">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "relative rounded-full px-4 py-1.5 text-xs transition-colors cursor-pointer",
                  active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="shelf-filter-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-background shadow-xs ring-1 ring-border/60"
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visiblePosts.map((post) => {
          const coverUrl =
            getSafeImageUrl(post.coverMedia, "medium") ||
            getThumbnailUrl(post.coverMediaId, "medium");

          return (
            <Link
              key={post.id}
              href={routes.postDetailSlug(post.postType, post.slug)}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/65 bg-card/75 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">
                      {post.categoryName}
                    </span>
                    <span className="tabular-nums">
                      {post.publishedAt?.slice(0, 10) ?? ""}
                    </span>
                    <span>· {post.readingTime} min</span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {post.title}
                  </h3>

                  {post.excerpt && (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {post.excerpt}
                    </p>
                  )}
                </div>

                {coverUrl && (
                  <div className="relative hidden h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/40 sm:block">
                    <Image
                      src={coverUrl}
                      alt={post.title}
                      fill
                      sizes="96px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border/45 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag.id}
                      className="font-mono text-[11px] text-muted-foreground/80"
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground/45 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
