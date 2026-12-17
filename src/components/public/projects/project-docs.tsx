import type { MarkdownDocument } from "@tanstack/markdown";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "@tanstack/react-router";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useSiteLocale } from "@/lib/site-i18n";
import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/config/products";
import { TanStackMarkdownRenderer } from "@/components/public/post/content/renderers/tanstack-markdown-renderer";
import { getArticleClassName } from "@/components/public/post/content/post-content-styles";
import { cn } from "@/lib/utils";

const extensions = docsMarkdownExtensions();
type Guide = Product["documents"][number];

export interface RepositoryGuide {
  url?: string;
  tutorial: boolean;
  excerpt: boolean;
  document: MarkdownDocument;
}

export function ProjectDocs({
  product,
  chapter,
  markdown,
  source,
  expanded = false,
}: {
  product: Product;
  chapter: Guide;
  markdown: string;
  source?: RepositoryGuide;
  expanded?: boolean;
}) {
  const { t, locale } = useSiteLocale();
  const [sourceOpened, setSourceOpened] = useState(expanded);
  useEffect(() => {
    setSourceOpened(expanded);
  }, [product.slug, chapter.id, expanded]);
  const document = useMemo(
    () =>
      source?.tutorial
        ? source.document
        : parseMarkdown(markdown, { extensions, allowHtml: false }),
    [markdown, source],
  );
  const index = product.documents.findIndex((item) => item.id === chapter.id);
  const previous = product.documents[index - 1];
  const next = product.documents[index + 1];

  const destination = (item: Guide) => ({
    to: "/projects/$slug" as const,
    params: { slug: product.slug },
    search: { doc: item.id },
    hash: "guide",
  });

  return (
    <section
      id="docs"
      aria-labelledby="docs-title"
      className="scroll-mt-24 border-t pt-8"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="docs-title" className="font-serif text-2xl font-semibold">
          {locale === "zh" && product.slug === "montree"
            ? "山木用户指南"
            : t.projects.guide}
        </h2>
        <a
          href={
            source?.url && !source.excerpt
              ? `${product.githubUrl}/tree/master/docs/user-guide`
              : product.docsUrl
          }
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
        >
          {t.projects.docsHome} <ArrowUpRight className="size-4" />
        </a>
      </div>
      <div className="grid min-w-0 gap-7 md:grid-cols-[minmax(12rem,15rem)_minmax(0,1fr)] md:gap-10">
        <nav
          aria-label={t.projects.chapters}
          className="self-start md:sticky md:top-24"
        >
          <ol lang="zh-CN" className="border-l">
            {product.documents.map((item, position) => (
              <li key={item.id}>
                <Link
                  {...destination(item)}
                  activeOptions={{ exact: true, includeHash: true }}
                  aria-current={item.id === chapter.id ? "page" : undefined}
                  className={cn(
                    "-ml-px flex items-baseline gap-3 border-l-2 px-3 py-2.5 text-sm leading-6 transition-colors hover:text-primary",
                    item.id === chapter.id
                      ? "border-seal bg-primary/5 font-medium text-primary"
                      : "border-transparent text-muted-foreground",
                  )}
                >
                  <span className="font-mono text-xs">
                    {String(position + 1).padStart(2, "0")}
                  </span>
                  {item.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div id="guide" className="min-w-0 scroll-mt-24">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {source?.tutorial ? t.projects.tutorial : t.projects.intro}　
              {index + 1} / {product.documents.length}
            </span>
            {source && !source.url ? (
              <span>{t.projects.local}</span>
            ) : (
              <a
                href={
                  source?.url ??
                  `${product.githubUrl}/blob/master/${chapter.path}`
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 py-2 text-primary hover:underline"
              >
                {t.projects.onGitHub} <ArrowUpRight className="size-3.5" />
              </a>
            )}
          </div>
          <h3
            lang="zh-CN"
            className="mb-5 font-serif text-2xl font-semibold leading-snug"
          >
            {chapter.title}
          </h3>
          <div lang="zh-CN">
            <TanStackMarkdownRenderer
              document={document}
              allowHtml={false}
              articleClassName={getArticleClassName(
                "sm:prose-base prose-h2:mt-8 prose-h2:text-xl prose-h4:mt-8 prose-h4:text-lg prose-h4:mb-2",
              )}
            />
          </div>
          {source && !source.tutorial && (
            <Accordion
              key={product.slug + chapter.id + expanded}
              id="reference"
              defaultValue={expanded ? ["source"] : []}
              onValueChange={(values) => {
                if (values.includes("source")) setSourceOpened(true);
              }}
              className="mt-7 scroll-mt-24 border-y"
            >
              <AccordionItem value="source">
                <AccordionTrigger className="py-4 text-primary">
                  {source.excerpt ? t.projects.excerpt : t.projects.chapter}
                </AccordionTrigger>
                <AccordionContent lang="zh-CN" className="pb-5">
                  {sourceOpened && (
                    <TanStackMarkdownRenderer
                      document={source.document}
                      allowHtml={false}
                      articleClassName={getArticleClassName(
                        "sm:prose-base prose-h1:text-xl prose-h2:text-lg prose-h2:mt-8",
                      )}
                    />
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
          <nav
            aria-label={t.projects.chapters}
            className={cn(
              "flex justify-between gap-6 pt-5 text-sm text-primary",
              (!source || source.tutorial) && "mt-9 border-t",
            )}
          >
            {previous && (
              <Link
                {...destination(previous)}
                className="flex items-center gap-2 hover:underline"
              >
                <ArrowLeft className="size-4 shrink-0" /> {t.projects.prev}
              </Link>
            )}
            {next && (
              <Link
                {...destination(next)}
                className="ml-auto flex items-center gap-2 text-right hover:underline"
              >
                <span>
                  {t.projects.next}
                  <span className="hidden sm:inline"> · {next.title}</span>
                </span>
                <ArrowRight className="size-4 shrink-0" />
              </Link>
            )}
          </nav>
        </div>
      </div>
    </section>
  );
}
