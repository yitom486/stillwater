import { ArrowRight } from "lucide-react";
import Link from "@/components/compat/app-link";
import { PRODUCTS, type Product } from "@/config/products";
import { getAllPublishedPosts } from "@/lib/content";
import type { ContentPost } from "@/lib/content-types";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";
import { mentionsProduct } from "@/lib/product-links";

export function RelatedProjects({ post }: { post: ContentPost }) {
  const { t } = useSiteLocale();
  const related = PRODUCTS.filter((product) => mentionsProduct(post, product));
  if (!related.length) return null;
  return (
    <aside className="mt-10 border-t pt-6">
      <h2 className="font-serif text-lg font-semibold">
        {t.projects.relatedProducts}
      </h2>
      <ul className="mt-3 divide-y">
        {related.map((product) => (
          <li key={product.slug}>
            <Link
              href={`/projects/${product.slug}`}
              className="group flex items-center gap-3 py-3"
            >
              <img
                src={`/images/projects/${product.slug}.png`}
                alt=""
                width="32"
                height="32"
                className="size-8 shrink-0"
              />
              <span className="flex-1">
                <span className="font-serif font-semibold group-hover:text-primary">
                  {product.name}
                </span>
                <span className="block text-sm leading-6 text-muted-foreground">
                  {t.projects.descriptions[product.slug]}
                </span>
              </span>
              <ArrowRight aria-hidden className="size-4 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function RelatedPosts({ product }: { product: Product }) {
  const { t } = useSiteLocale();
  const related = getAllPublishedPosts().filter((post) =>
    mentionsProduct(post, product),
  );
  if (!related.length) return null;
  return (
    <aside className="border-t pt-7">
      <h2 className="font-serif text-2xl font-semibold">
        {t.projects.relatedPosts}
      </h2>
      <ul className="mt-3 divide-y">
        {related.map((post) => (
          <li key={post.id}>
            <Link
              href={routes.postDetailSlug(post.postType, post.slug)}
              className="flex items-center justify-between gap-4 py-3 hover:text-primary"
            >
              {post.title}
              <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                {t.home.readingMinutes(post.readingTime)}{" "}
                <ArrowRight aria-hidden className="size-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
