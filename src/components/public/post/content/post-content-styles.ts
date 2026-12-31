export const ARTICLE_BASE_CLASSNAME = `
  prose prose-base sm:prose-lg dark:prose-invert min-w-0 max-w-none max-w-full break-words
  leading-[1.9] text-foreground/90
  prose-headings:scroll-mt-24 prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-foreground
  prose-h2:mt-12 prose-h2:border-b prose-h2:border-border/60 prose-h2:pb-2.5
  prose-p:leading-[1.9]
  prose-a:text-primary prose-a:underline prose-a:decoration-primary/35 prose-a:underline-offset-4 hover:prose-a:decoration-primary
  prose-blockquote:border-l-2 prose-blockquote:border-primary/60 prose-blockquote:bg-muted/35 prose-blockquote:py-1 prose-blockquote:pl-5 prose-blockquote:pr-4 prose-blockquote:font-serif prose-blockquote:not-italic prose-blockquote:text-muted-foreground
  prose-code:before:content-none prose-code:after:content-none
  prose-code:rounded-[3px] prose-code:border prose-code:border-border/60 prose-code:bg-muted/60 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.86em]
  prose-hr:border-border/70
  prose-img:border prose-img:border-border/70 prose-img:shadow-none
`.trim();

// Keep the reading trial scoped to one essay. Project guides have no post slug.
const FOLIO_PREVIEW_SLUG = "wei-xue-ri-yi-wei-dao-ri-sun";

export function getArticleClassName(customClassName?: string, postSlug?: string): string {
  const base = postSlug === FOLIO_PREVIEW_SLUG
    ? "folio min-w-0 max-w-full break-words"
    : ARTICLE_BASE_CLASSNAME;
  return customClassName ? `${base} ${customClassName}` : base;
}
