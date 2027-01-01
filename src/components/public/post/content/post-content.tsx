import type { FolioTheme } from "@/lib/content-types";
import type { FolioDocument } from "@/lib/folio-document";
import { getArticleClassName } from "./post-content-styles";
import { CompiledMdxRenderer } from "./renderers/compiled-mdx-renderer";
import { FolioRenderer } from "./renderers/folio-renderer";

interface PostContentProps {
  slug: string;
  folioTheme: FolioTheme | null;
  sections: Record<string, string>;
  usesMdxModule?: boolean;
  document: FolioDocument | null;
  className?: string;
}

export function PostContent({
  slug,
  folioTheme,
  sections,
  usesMdxModule = false,
  document,
  className = "",
}: PostContentProps) {
  const articleClassName = getArticleClassName(className, folioTheme);

  if (usesMdxModule) {
    return (
      <CompiledMdxRenderer slug={slug} folioTheme={folioTheme} articleClassName={articleClassName} />
    );
  }

  if (document) {
    return (
      <FolioRenderer
        document={document}
        sections={sections}
        articleClassName={articleClassName}
      />
    );
  }

  return <div className="py-8 text-center text-muted-foreground">暂无正文内容</div>;
}
