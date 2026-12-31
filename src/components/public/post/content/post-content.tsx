import type { MarkdownDocument } from "@tanstack/markdown";
import { getArticleClassName } from "./post-content-styles";
import { CompiledMdxRenderer } from "./renderers/compiled-mdx-renderer";
import { TanStackMarkdownRenderer } from "./renderers/tanstack-markdown-renderer";

interface PostContentProps {
  slug: string;
  usesMdxModule?: boolean;
  tanstackDocument?: MarkdownDocument | null;
  className?: string;
}

export function PostContent({
  slug,
  usesMdxModule = false,
  tanstackDocument,
  className = "",
}: PostContentProps) {
  const articleClassName = getArticleClassName(className, slug);

  if (usesMdxModule) {
    return (
      <CompiledMdxRenderer slug={slug} articleClassName={articleClassName} />
    );
  }

  if (tanstackDocument) {
    return (
      <TanStackMarkdownRenderer
        document={tanstackDocument}
        articleClassName={articleClassName}
      />
    );
  }

  return (
    <div className="py-8 text-center text-muted-foreground">暂无正文内容</div>
  );
}
