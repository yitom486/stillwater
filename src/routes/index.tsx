import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "@/components/compat/app-link";
import { CategoryTerrainMap } from "@/components/public/categories/category-terrain-map";
import { HeroSection } from "@/components/public/home/hero-section";
import { ReadingShelf } from "@/components/public/home/reading-shelf";
import { FeaturedPost } from "@/components/public/home/featured-post";
import { PRODUCTS } from "@/config/products";
import { getAllPublishedPosts, getCategories } from "@/lib/content";
import { routes } from "@/lib/routes";
import { toPlainExcerpt } from "@/lib/seo";
import { useSiteLocale } from "@/lib/site-i18n";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { t } = useSiteLocale();
  const posts = getAllPublishedPosts();
  const lead = posts.find((post) => post.isFeatured) ?? posts[0];
  const recent = posts.filter((post) => post.id !== lead?.id);
  const collections = getCategories("articles").filter(
    (category) => category.postCount > 0,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-5 sm:px-8 md:space-y-20">
      <div>
        <HeroSection />
        {lead && <FeaturedPost post={lead} />}
      </div>
      <section aria-labelledby="craft" className="space-y-5">
        <div className="flex items-baseline justify-between">
          <h2
            id="craft"
            className="font-serif text-2xl font-semibold tracking-widest"
          >
            {t.home.craftTitle}
          </h2>
          <Link
            href={routes.projects}
            className="inline-flex items-center gap-2 py-2 text-sm text-primary hover:underline"
          >
            {t.projects.all} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-x-10 border-b md:grid-cols-2">
          {PRODUCTS.map((product) => (
            <Link
              key={product.slug}
              href={`/projects/${product.slug}`}
              className="group flex min-w-0 items-start gap-4 border-t py-5 focus-visible:outline-primary sm:py-6"
            >
              <img
                src={`/images/projects/${product.slug}.png`}
                width="44"
                height="44"
                alt=""
                className="size-11 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl font-semibold group-hover:text-primary">
                  {product.name}
                  {product.platform === "development" && (
                    <span className="ml-3 inline-block font-sans text-xs font-normal text-muted-foreground">
                      {t.projects.inProgress}
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {t.projects.descriptions[product.slug] ?? product.tagline}
                </p>
              </div>
              <ArrowUpRight
                aria-hidden
                className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary"
              />
            </Link>
          ))}
        </div>
      </section>
      {recent.length > 0 && <ReadingShelf posts={recent} />}
      {collections.length > 0 && (
        <section aria-labelledby="collections" className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2
              id="collections"
              className="font-serif text-2xl font-semibold tracking-widest"
            >
              {t.home.columnsTitle}
            </h2>
            <Link
              href={routes.postCategories("articles")}
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              {t.home.allColumns} <ArrowRight className="size-4" />
            </Link>
          </div>
          {collections.length > 1 && (
            <div className="hidden md:block">
              <CategoryTerrainMap
                categories={collections.map((category) => ({
                  id: category.id,
                  name: category.name,
                  href: routes.postCategory("articles", category.slug),
                  postCount: category.postCount,
                  summary: toPlainExcerpt(
                    category.excerpt || category.description,
                    80,
                  ),
                }))}
              />
            </div>
          )}
          <ul
            className={
              collections.length > 1
                ? "divide-y border-y md:hidden"
                : "divide-y border-y"
            }
          >
            {collections.map((category) => (
              <li key={category.id}>
                <Link
                  href={routes.postCategory("articles", category.slug)}
                  className="flex items-center justify-between gap-3 py-5 hover:text-primary"
                >
                  <span className="font-serif font-semibold">
                    {category.name}
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {t.home.postsCount(category.postCount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
