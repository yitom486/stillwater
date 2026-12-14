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
      {PRODUCTS.length > 0 && (
        <section
          aria-labelledby="craft"
          className="border-t pt-8 md:grid md:grid-cols-4"
        >
          <h2
            id="craft"
            className="mb-5 font-serif text-2xl font-semibold tracking-widest"
          >
            <Link
              href={routes.projects}
              className="inline-flex items-center gap-2 hover:text-primary"
            >
              {t.home.craftTitle} <ArrowRight className="size-4" />
            </Link>
          </h2>
          <div className="divide-y md:col-span-3">
            {PRODUCTS.map((product) => (
              <Link
                key={product.slug}
                href={`/projects/${product.slug}`}
                className="group flex items-center justify-between gap-4 py-5 first:pt-0"
              >
                <div>
                  <h3 className="font-serif text-2xl font-semibold group-hover:text-primary">
                    {product.name}
                    {product.slug === "lexdistill" && (
                      <span className="ml-3 inline-block font-sans text-xs font-normal text-muted-foreground">
                        {product.statusText}
                      </span>
                    )}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {product.tagline}
                  </p>
                </div>
                <ArrowUpRight className="size-5 shrink-0 text-primary" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
