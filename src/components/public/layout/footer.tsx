import { BrandMark } from "@/components/public/layout/header";
import { siteConfig } from "@/config/site";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <BrandMark className="h-6 w-6 text-primary" />
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-serif text-sm font-semibold tracking-tight text-foreground">
              {siteConfig.name}
            </span>
            <span className="text-xs text-muted-foreground">
              {siteConfig.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-muted-foreground">
          <a href="/rss.xml" className="transition-colors hover:text-foreground">
            RSS
          </a>
          <a href="/llms.txt" className="transition-colors hover:text-foreground">
            llms.txt
          </a>
          <a
            href={siteConfig.author.github}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            GitHub
          </a>
          <span className="text-muted-foreground/60">© {currentYear}</span>
        </div>
      </div>
    </footer>
  );
}
