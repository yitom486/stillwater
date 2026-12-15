import type { Product } from "@/config/products";
import type { ContentPost } from "@/lib/content-types";

export function mentionsProduct(
  post: Pick<ContentPost, "metaKeywords" | "tags">,
  product: Pick<Product, "slug">,
) {
  const keys = [
    ...post.metaKeywords.split(/[,，]/),
    ...post.tags.map((tag) => tag.name),
  ];
  return keys.some((key) => key.trim().toLowerCase() === product.slug);
}
