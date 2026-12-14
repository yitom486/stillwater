import { ArrowUpRight } from "lucide-react";
import Image from "@/components/compat/app-image";
import Link from "@/components/compat/app-link";
import type { ContentPost } from "@/lib/content-types";
import { getSafeImageUrl, getThumbnailUrl } from "@/lib/media-utils";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";

export function FeaturedPost({ post }: { post: ContentPost }) {
  const { t } = useSiteLocale();
  const cover =
    getSafeImageUrl(post.coverMedia, "xlarge") ||
    getThumbnailUrl(post.coverMediaId, "xlarge");
  return (
    <section aria-label={t.home.featured} className="border-y py-7 md:py-10">
      <Link
        href={routes.postDetailSlug(post.postType, post.slug)}
        className="group grid items-center gap-6 md:grid-cols-12 md:gap-12"
      >
        <div className={cover ? "md:col-span-7" : "max-w-3xl md:col-span-full"}>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="border-l-2 border-seal pl-3 font-serif text-sm font-semibold tracking-[0.2em] text-primary">
              {t.home.featured}
            </span>
            <span>{post.categoryName}</span>
            <span>·</span>
            <span>{t.home.readingMinutes(post.readingTime)}</span>
          </div>
          <h2 className="mt-4 text-balance font-serif text-2xl font-semibold leading-snug transition-colors group-hover:text-primary sm:text-3xl lg:text-4xl">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted-foreground md:text-base md:leading-8">
              {post.excerpt}
            </p>
          )}
          <span className="mt-5 inline-flex items-center gap-2 text-sm text-primary">
            {t.home.readFull}{" "}
            <ArrowUpRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </span>
        </div>
        {cover && (
          <Image
            src={cover}
            alt={post.coverMedia?.altText || ""}
            priority
            className="aspect-[16/9] w-full rounded-lg object-cover md:col-span-5"
          />
        )}
      </Link>
    </section>
  );
}
