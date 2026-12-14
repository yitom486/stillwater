import { useLocation } from "@tanstack/react-router";
import { motion } from "framer-motion";
import Link from "@/components/compat/app-link";
import { CommandMenu } from "@/components/public/common/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { MobileNav } from "./nav-menu";

const NAV_ITEMS = [
  { label: "专栏", href: "/posts/articles/categories", match: "/posts/articles" },
  { label: "想法", href: "/posts/ideas", match: "/posts/ideas" },
  { label: "项目", href: "/projects", match: "/projects" },
  { label: "关于", href: "/about", match: "/about" },
] as const;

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
  const pathname = useLocation({ select: (loc) => loc.pathname });

  return (
    <header className="sticky top-3 z-50 w-full px-4 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-border/65 bg-background/80 px-3.5 shadow-[0_6px_28px_-14px_rgba(0,0,0,0.22)] backdrop-blur-xl transition-colors sm:px-5">
        <div className="flex items-center gap-2">
          <div className="md:hidden">
            <MobileNav />
          </div>
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <BrandMark className="text-primary transition-transform duration-500 group-hover:scale-105" />
            <span className="font-serif text-[17px] font-semibold tracking-tight text-foreground">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <nav
          aria-label="主导航"
          className="hidden items-center gap-1 rounded-full bg-muted/50 p-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.match);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-full px-4 py-1.5 text-sm transition-colors",
                  active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-background shadow-xs ring-1 ring-border/60"
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <CommandMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
