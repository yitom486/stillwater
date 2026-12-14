import Link from "@/components/compat/app-link";
import { BookOpen, ChevronLeft, FileText, List } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPostHref } from "@/lib/article-series";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";
import type { PostShortResponse, PostType } from "@/lib/legacy-types";
import type { ApiData } from "@/lib/legacy-types";

interface ArticleNavigationProps {
  posts: ApiData<PostShortResponse>[];
  postType: PostType | string;
  currentSlug?: string | null;
  category?: {
    name: string;
    slug?: string | null;
  } | null;
  className?: string;
  mode?: "sidebar" | "sheet";
}

function ArticleNavigationContent({
  posts,
  postType,
  currentSlug,
  category,
  compact = false,
}: Omit<ArticleNavigationProps, "className" | "mode"> & { compact?: boolean }) {
  const { t } = useSiteLocale();
  const isEssay = postType === "ideas";
  const backHref = isEssay
    ? routes.postList("ideas")
    : routes.postCategories(postType);

  return (
    <div className="flex min-h-0 flex-col">
      <div className={cn("space-y-3", compact ? "p-0" : "px-1")}>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {isEssay ? t.post.allEssays : t.post.allColumns}
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isEssay ? t.post.topicLabel : t.post.collectionLabel}
              </span>
            </div>
            <h2 className="mt-1 truncate text-sm font-semibold text-foreground">
              {category?.name || t.home.recent}
            </h2>
          </div>
          <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
            {posts.length}
          </Badge>
        </div>
      </div>

      <Separator className="my-4" />

      <ScrollArea
        className={cn(
          "pr-2",
          compact ? "h-[calc(100vh-15rem)]" : "h-[calc(100vh-17rem)]",
        )}
      >
        <nav aria-label={t.post.articleList}>
          <ol className="space-y-0.5">
            {posts.map((post, index) => {
              const active = post.slug === currentSlug || post.id === currentSlug;

              return (
                <li key={post.id}>
                  <Link
                    href={getPostHref(postType, post)}
                    className={cn(
                      "group flex gap-2.5 rounded-md px-2 py-2 text-[13px] leading-5 transition-colors",
                      active
                        ? "bg-muted/80 font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 font-mono text-[10px] tabular-nums",
                        active ? "text-primary" : "opacity-50",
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
        </nav>
      </ScrollArea>
    </div>
  );
}

export function ArticleNavigation({
  posts,
  postType,
  currentSlug,
  category,
  className,
  mode = "sidebar",
}: ArticleNavigationProps) {
  const { t } = useSiteLocale();
  if (posts.length === 0) return null;

  if (mode === "sheet") {
    return (
      <Sheet>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className={cn("gap-2 lg:hidden", className)}
            />
          }
        >
          <List className="h-4 w-4" />
          <span>{t.post.articleList}</span>
        </SheetTrigger>

        <SheetContent side="left" className="w-[320px] pt-12">
          <SheetHeader className="mb-5 text-left">
            <SheetTitle className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4" />
              {t.post.articleList}
            </SheetTitle>
            <SheetDescription className="sr-only">
              {category?.name || t.post.articleList}
            </SheetDescription>
          </SheetHeader>
          <ArticleNavigationContent
            posts={posts}
            postType={postType}
            currentSlug={currentSlug}
            category={category}
            compact
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside className={cn("hidden lg:block", className)}>
      <div className="sticky top-24">
        <ArticleNavigationContent
          posts={posts}
          postType={postType}
          currentSlug={currentSlug}
          category={category}
        />
      </div>
    </aside>
  );
}
