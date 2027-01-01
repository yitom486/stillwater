import type { FolioTheme } from "@/lib/content-types";
import { createMdxComponents } from "@/components/public/mdx/registry/mdx-components";
import { getCompiledPost } from "@/lib/post-mdx";
import { cn } from "@/lib/utils";

interface CompiledMdxRendererProps {
  slug: string;
  articleClassName?: string;
  folioTheme?: FolioTheme | null;
}

export function CompiledMdxRenderer({ slug, articleClassName, folioTheme }: CompiledMdxRendererProps) {
  const MdxComponent = getCompiledPost(slug);
  const components = createMdxComponents();

  return (
    <article
      className={cn(articleClassName, "markdown-body")}
      data-folio-theme={folioTheme ?? undefined}
    >
      <MdxComponent components={components} />
    </article>
  );
}
