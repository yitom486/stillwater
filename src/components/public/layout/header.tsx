import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import Link from "@/components/compat/app-link";
import { LanguageToggle } from "@/components/language-toggle";
import { CommandMenu } from "@/components/public/common/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuArray } from "@/config/menu";
import { useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";
import { MobileNav } from "./nav-menu";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden
      className={cn("h-7 w-7", className)}
    >
      <circle
        cx="14"
        cy="14"
        r="11.5"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="1.2"
      />
      <circle
        cx="14"
        cy="14"
        r="7"
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="1.3"
      />
      <circle cx="14" cy="14" r="2.4" className="fill-seal" />
    </svg>
  );
}

export function Header() {
  const { t } = useSiteLocale();
  const pathname = useLocation({ select: (loc) => loc.pathname });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const syncScroll = () => setScrolled(window.scrollY > 12);
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  const navLabel = (link: string, fallback: string) => {
    if (link.startsWith("/posts/articles")) return t.nav.articles;
    if (link.startsWith("/posts/ideas")) return t.nav.ideas;
    if (link.startsWith("/projects")) return t.nav.projects;
    if (link === "/about") return t.nav.about;
    return fallback;
  };

  return (
    <header
      className={cn(
        "vt-site-header sticky top-0 z-50 transition-[background-color,backdrop-filter] duration-200",
        scrolled ? "bg-background/82 backdrop-blur-md" : "bg-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 border-b px-4 transition-colors duration-200 sm:px-8 md:h-18",
          scrolled ? "border-border/65" : "border-transparent",
        )}
      >
        <div className="flex items-center gap-1.5">
          <div className="md:hidden">
            <MobileNav />
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 whitespace-nowrap font-serif text-lg font-semibold"
          >
            <BrandMark className="text-primary" />
            {t.brandName}
          </Link>
        </div>
        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 md:flex lg:gap-11"
        >
          {MenuArray.filter((item) => item.link !== "/").map((item) => {
            const active = pathname.startsWith(
              item.link.replace(/\/categories$/, ""),
            );
            return (
              <Link
                key={item.link}
                href={item.link}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "border-b py-2 text-sm tracking-widest transition-colors hover:text-primary",
                  active
                    ? "border-seal text-foreground"
                    : "border-transparent text-muted-foreground",
                )}
              >
                {navLabel(item.link, item.title)}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <CommandMenu />
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
