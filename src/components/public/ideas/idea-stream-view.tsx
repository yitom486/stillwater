import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import type { ApiData, PostShortResponse } from "@/lib/legacy-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export interface IdeaDomain {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  iconUrl?: string | null;
  count: number;
  excerpt?: string;
  coverMedia?: {
    id: string;
    url?: string;
    mimeType?: string;
    mime_type?: string;
    altText?: string | null;
  } | null;
  coverMediaId?: string | null;
}

interface IdeaStreamViewProps {
  initialIdeas: ApiData<PostShortResponse>[];
  domains: IdeaDomain[];
  totalCount: number;
  initialDomain?: string;
}

export function IdeaStreamView({
  initialIdeas,
  domains,
  totalCount,
  initialDomain = "all",
}: IdeaStreamViewProps) {
  const [selectedDomain, setSelectedDomain] = useState<string>(initialDomain);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleDomains = useMemo(
    () => domains.filter((d) => d.slug === "all" || d.count > 0),
    [domains],
  );

  const activeDomain =
    domains.find((d) => d.slug === selectedDomain) ?? domains[0];

  const filteredIdeas = useMemo(() => {
    if (selectedDomain === "all") return initialIdeas;
    return initialIdeas.filter((item) => item.categorySlug === selectedDomain);
  }, [initialIdeas, selectedDomain]);

  const handleCopy = async (e: React.MouseEvent, post: PostShortResponse) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${routes.postDetailSlug(post.postType, post.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId((prev) => (prev === post.id ? null : prev)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <header className="max-w-2xl space-y-3 border-b border-border/70 pb-8">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-seal" />
            <span>Ideas · Notes Stream</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            想法流
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            共 {totalCount} 篇随想与深度漫笔。按领域自由翻阅，每一篇都独立成篇。
          </p>
        </header>

        {/* 发丝分割领域筛选栏 */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 py-4">
          {visibleDomains.map((domain) => {
            const active = domain.slug === selectedDomain;
            return (
              <button
                key={domain.slug}
                type="button"
                onClick={() => setSelectedDomain(domain.slug)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-all cursor-pointer",
                  active
                    ? "border-foreground bg-foreground text-background shadow-xs"
                    : "border-border/75 bg-card/60 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                )}
              >
                {domain.iconUrl ? (
                  <img
                    src={domain.iconUrl}
                    alt=""
                    className="h-3.5 w-3.5 object-contain"
                  />
                ) : domain.icon ? (
                  <span>{domain.icon}</span>
                ) : null}
                <span>{domain.name}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    active ? "text-background/70" : "text-muted-foreground/70",
                  )}
                >
                  {domain.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 当前领域导语（非“全部”时展示） */}
        {activeDomain && activeDomain.slug !== "all" && activeDomain.excerpt && (
          <div className="mt-8 rounded-2xl border border-border/65 bg-card/65 px-5 py-4">
            <p className="font-serif text-sm font-semibold text-foreground">
              {activeDomain.name}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {activeDomain.excerpt}
            </p>
          </div>
        )}

        {/* 编辑社条目流 */}
        <div className="mt-8 divide-y divide-border/70 border-b border-border/70">
          {filteredIdeas.map((post) => {
            const coverUrl =
              getSafeImageUrl(post.coverMedia, "medium") ||
              getThumbnailUrl(post.coverMediaId, "medium");
            const isCopied = copiedId === post.id;

            return (
              <article key={post.id} className="group py-7 first:pt-2">
                <Link
                  href={routes.postDetailSlug(post.postType, post.slug)}
                  className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_220px]"
                >
                  <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                      <span className="text-primary">{post.categoryName}</span>
                      <span>·</span>
                      <span className="tabular-nums">
                        {post.publishedAt?.slice(0, 10) ?? ""}
                      </span>
                      <span>·</span>
                      <span>{post.readingTime} min</span>
                      {post.format === "html" && (
                        <>
                          <span>·</span>
                          <span className="rounded-full border border-seal/45 px-2 py-0 text-[10px] text-seal">
                            HTML
                          </span>
                        </>
                      )}
                      {post.enableJsx && (
                        <>
                          <span>·</span>
                          <span className="rounded-full border border-primary/40 px-2 py-0 text-[10px] text-primary">
                            互动 MDX
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-serif text-xl font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                      {post.title}
                    </h2>

                    {post.excerpt && (
                      <p className="line-clamp-3 text-sm leading-[1.85] text-muted-foreground">
                        {post.excerpt}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag.id}
                            className="rounded-full border border-border/65 bg-muted/40 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                          >
                            #{tag.name}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                        <button
                          type="button"
                          onClick={(e) => void handleCopy(e, post)}
                          className="inline-flex items-center gap-1 transition-colors hover:text-foreground cursor-pointer"
                          title="复制文章链接"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-primary" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>分享</span>
                            </>
                          )}
                        </button>
                        <span className="inline-flex items-center gap-1 text-foreground/75 transition-colors group-hover:text-primary">
                          <span>阅读</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>

                  {coverUrl && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border/65 bg-muted/40">
                      <Image
                        src={coverUrl}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 220px"
                        className="object-cover grayscale-[15%] transition-all duration-500 group-hover:scale-[1.03] group-hover:grayscale-0"
                      />
                    </div>
                  )}
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
