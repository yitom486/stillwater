import { ArrowUpRight, Layers, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import type { ContentCategory, ContentPost } from "@/lib/content-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface BentoShowcaseProps {
  leadPost: ContentPost | undefined;
  recentIdeas: ContentPost[];
  categories: ContentCategory[];
}

export function BentoShowcase({
  leadPost,
  recentIdeas,
  categories,
}: BentoShowcaseProps) {
  const [ideaIndex, setIdeaIndex] = useState(0);
  const ideas = recentIdeas.slice(0, 4);
  const currentIdea = ideas[ideaIndex] ?? ideas[0];

  const leadCover =
    getSafeImageUrl(leadPost?.coverMedia, "xlarge") ||
    getThumbnailUrl(leadPost?.coverMediaId, "xlarge");

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 左侧大画幅精选卡片（7 列） */}
      {leadPost && (
        <Link
          href={routes.postDetailSlug(leadPost.postType, leadPost.slug)}
          className="group relative flex min-h-[400px] flex-col justify-end overflow-hidden rounded-3xl border border-border/70 bg-card p-7 shadow-xs transition-all duration-500 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg sm:p-9 lg:col-span-7"
        >
          {leadCover && (
            <>
              <Image
                src={leadCover}
                alt={leadPost.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/78 to-background/20 dark:from-background dark:via-background/82 dark:to-background/25" />
            </>
          )}

          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-background/85 px-3 py-1 font-mono text-[11px] text-primary backdrop-blur-md">
                <Sparkles className="h-3 w-3" />
                精选推荐
              </span>
              <span className="rounded-full border border-border/70 bg-background/75 px-3 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur-md">
                {leadPost.categoryName} · {leadPost.readingTime} min
              </span>
              {leadPost.enableJsx && (
                <span className="rounded-full border border-seal/40 bg-seal/10 px-2.5 py-1 font-mono text-[10px] text-seal backdrop-blur-md">
                  互动 MDX
                </span>
              )}
            </div>

            <h2 className="font-serif text-2xl font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-3xl">
              {leadPost.title}
            </h2>

            {leadPost.excerpt && (
              <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {leadPost.excerpt}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-wrap gap-1.5">
                {leadPost.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded-full bg-muted/80 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground backdrop-blur-sm"
                  >
                    #{tag.name}
                  </span>
                ))}
              </div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground transition-all group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* 右侧双层灵动 Bento（5 列） */}
      <div className="flex flex-col gap-6 lg:col-span-5">
        {/* 上卡片：可切换的灵感切片卡 */}
        {currentIdea && (
          <div className="flex flex-1 flex-col justify-between rounded-3xl border border-border/70 bg-card/80 p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Recent Thoughts
              </span>
              <div className="flex items-center gap-1 rounded-full bg-muted/60 p-1">
                {ideas.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIdeaIndex(idx)}
                    aria-label={`查看第 ${idx + 1} 条想法`}
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                      idx === ideaIndex
                        ? "bg-background font-medium text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    0{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="my-5 min-h-[120px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIdea.id}
                  initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                  transition={{ duration: 0.22 }}
                >
                  <Link
                    href={routes.postDetailSlug(
                      currentIdea.postType,
                      currentIdea.slug,
                    )}
                    className="group block space-y-2"
                  >
                    <p className="font-mono text-[11px] text-primary">
                      {currentIdea.categoryName} ·{" "}
                      {currentIdea.publishedAt?.slice(0, 10) ?? ""}
                    </p>
                    <h3 className="font-serif text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {currentIdea.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {currentIdea.excerpt}
                    </p>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between border-t border-border/50 pt-3 text-xs">
              <Link
                href={routes.postDetailSlug(currentIdea.postType, currentIdea.slug)}
                className="font-medium text-foreground transition-colors hover:text-primary"
              >
                阅读全文 →
              </Link>
              <Link
                href="/posts/ideas"
                className="font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                全部想法
              </Link>
            </div>
          </div>
        )}

        {/* 下卡片：专栏快览 */}
        <div className="rounded-3xl border border-border/70 bg-card/80 p-6 backdrop-blur-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Collections
            </span>
            <Link
              href="/posts/articles/categories"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              地形图导航
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-2">
            {categories.slice(0, 3).map((cat) => (
              <Link
                key={cat.id}
                href={routes.postCategory(cat.postType, cat.slug)}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-transparent bg-muted/40 px-3.5 py-2.5 transition-all hover:border-primary/40 hover:bg-background"
              >
                <span className="truncate font-serif text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {cat.name}
                </span>
                <span className="shrink-0 rounded-full bg-background/80 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {cat.postCount} 篇
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
