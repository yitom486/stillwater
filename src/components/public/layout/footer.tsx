import { BrandMark } from "@/components/public/layout/header";
import { siteConfig } from "@/config/site";
import { useSiteLocale } from "@/lib/site-i18n";

export function Footer() {
  const { t } = useSiteLocale();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-10 border-t border-border/50 sm:mt-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 sm:gap-6 sm:px-8 sm:py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <BrandMark className="h-6 w-6 text-primary" />
          <span className="font-serif text-sm font-semibold tracking-tight text-foreground">
            {t.brandName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-muted-foreground">
          <a
            href="/rss.xml"
            className="transition-colors hover:text-foreground"
          >
            RSS
          </a>
          <a
            href="/llms.txt"
            className="hidden transition-colors hover:text-foreground sm:inline"
          >
            llms.txt
          </a>
          <a
            href={siteConfig.source}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            {t.footer.source}
          </a>
          <span className="text-muted-foreground/60">© {currentYear}</span>
        </div>
      </div>
    </footer>
  );
}
