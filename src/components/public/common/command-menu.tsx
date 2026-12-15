import * as React from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteLocale } from "@/lib/site-i18n";

const SearchDialog = React.lazy(() => import("./search-dialog"));

export function CommandMenu() {
  const { t } = useSiteLocale();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 w-9 border-transparent bg-transparent px-0 font-normal text-muted-foreground sm:w-auto sm:gap-4 sm:border-border/70 sm:px-3"
        aria-label={t.nav.search}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Search className="h-3.5 w-3.5 shrink-0 opacity-65" />
          <span className="hidden sm:inline">{t.nav.searchPlaceholder}</span>
        </span>
        <kbd className="pointer-events-none hidden h-5 shrink-0 select-none items-center gap-0.5 rounded-full border border-border/70 bg-background/85 px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
          <span>⌘</span>K
        </kbd>
      </Button>

      {open && (
        <React.Suspense fallback={null}>
          <SearchDialog onOpenChange={setOpen} />
        </React.Suspense>
      )}
    </>
  );
}
