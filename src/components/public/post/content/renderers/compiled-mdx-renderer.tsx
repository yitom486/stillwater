import { createMdxComponents } from "@/components/public/mdx/registry/mdx-components";
import { MDX_REGISTRY } from "@/content-generated/mdx-registry";
import { cn } from "@/lib/utils";

interface CompiledMdxRendererProps {
  slug: string;
  articleClassName?: string;
}

export function CompiledMdxRenderer({
  slug,
  articleClassName,
}: CompiledMdxRendererProps) {
  const MdxComponent = MDX_REGISTRY[slug];
  if (!MdxComponent) {
    return null;
  }

  const components = createMdxComponents();

  return (
    <article className={cn(articleClassName, "markdown-body")}>
      <MdxComponent components={components} />
    </article>
  );
}
