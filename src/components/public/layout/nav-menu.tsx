import { useLocation } from "@tanstack/react-router";
import { ChevronDown, Menu } from "lucide-react";
import * as React from "react";
import Link from "@/components/compat/app-link";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MenuArray } from "@/config/menu";
import { useSiteLocale } from "@/lib/site-i18n";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const { t } = useSiteLocale();
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({});
  const pathname = useLocation({ select: (loc) => loc.pathname });

  const toggleGroup = (title: string) => {
    setOpenGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path.replace(/\/categories$/, ""));
  };

  const labelFor = (link: string, fallback: string) => {
    if (link === "/") return t.nav.home;
    if (link.startsWith("/posts/articles")) return t.nav.articles;
    if (link.startsWith("/posts/ideas")) return t.nav.ideas;
    if (link.startsWith("/projects")) return t.nav.projects;
    if (link === "/about") return t.nav.about;
    return fallback;
  };

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="rounded-full md:hidden" />
        }
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">{t.nav.openMenu}</span>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="flex h-full w-[300px] flex-col p-0 sm:w-[360px]"
      >
        <SheetHeader className="border-b border-border/60 p-5 text-left">
          <SheetTitle className="font-serif text-lg font-semibold">
            {t.brandName}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {t.home.verse.join(" ")}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-4 py-4">
          <div className="flex flex-col gap-1.5">
            {MenuArray.map((menu) => {
              const title = labelFor(menu.link, menu.title);
              return (
                <div key={menu.link} className="flex flex-col">
                  {menu.items ? (
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => toggleGroup(menu.link)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted/60 cursor-pointer",
                          isActive(menu.link)
                            ? "text-primary"
                            : "text-foreground",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {menu.icon && <menu.icon className="h-4 w-4" />}
                          {title}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            openGroups[menu.link] && "rotate-180",
                          )}
                        />
                      </button>
                      {openGroups[menu.link] && (
                        <div className="ml-4 mt-1 flex flex-col gap-1 border-l border-border/60 pl-3">
                          {menu.items.map((child) => (
                            <SheetClose
                              key={child.link}
                              render={
                                <Link
                                  href={child.link}
                                  className={cn(
                                    "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted/50",
                                    isActive(child.link)
                                      ? "font-medium text-primary"
                                      : "text-muted-foreground",
                                  )}
                                />
                              }
                            >
                              {child.icon && <child.icon className="h-4 w-4" />}
                              {labelFor(child.link, child.title)}
                            </SheetClose>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <SheetClose
                      render={
                        <Link
                          href={menu.link}
                          className={cn(
                            "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted/60",
                            isActive(menu.link)
                              ? "text-primary"
                              : "text-foreground",
                          )}
                        />
                      }
                    >
                      {menu.icon && <menu.icon className="h-4 w-4" />}
                      {title}
                    </SheetClose>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
