import { createMdxComponents } from "@/components/public/mdx/registry/mdx-components";
import { getCompiledPost } from "@/lib/post-mdx";
import { cn } from "@/lib/utils";

interface CompiledMdxRendererProps {
  slug: string;
  articleClassName?: string;
}

export function CompiledMdxRenderer({
  slug,
  articleClassName,
}: CompiledMdxRendererProps) {
  const MdxComponent = getCompiledPost(slug);
  const components = createMdxComponents();

  return (
    <article className={cn(articleClassName, "markdown-body")}>
      <MdxComponent components={components} />
    </article>
  );
}
