import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  FileText,
  FolderKanban,
  Info,
  Laptop,
  Layers,
  Lightbulb,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { getSearchIndex } from "@/lib/content";
import { useSiteLocale } from "@/lib/site-i18n";

export function CommandMenu() {
  const { t } = useSiteLocale();
  const [open, setOpen] = React.useState(false);
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const posts = React.useMemo(() => getSearchIndex(), []);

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

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  const go = (to: string) => {
    void navigate({ to });
  };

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

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t.command.title}
        description={t.command.description}
        className="top-[15vh] sm:max-w-xl"
      >
        <Command label={t.command.title}>
          <CommandInput placeholder={t.command.inputPlaceholder} />
          <CommandList>
            <CommandEmpty>{t.command.empty}</CommandEmpty>

            <CommandGroup heading={t.command.coreNav}>
              <CommandItem onSelect={() => runCommand(() => go("/"))}>
                <FileText className="mr-2 h-4 w-4" />
                <span>{t.nav.home}</span>
              </CommandItem>
              <CommandItem
                onSelect={() =>
                  runCommand(() => go("/posts/articles/categories"))
                }
              >
                <Layers className="mr-2 h-4 w-4" />
                <span>{t.nav.articles}</span>
              </CommandItem>
              <CommandItem
                onSelect={() => runCommand(() => go("/posts/ideas"))}
              >
                <Lightbulb className="mr-2 h-4 w-4" />
                <span>{t.nav.ideas}</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => go("/projects"))}>
                <FolderKanban className="mr-2 h-4 w-4" />
                <span>{t.nav.projects}</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => go("/search"))}>
                <Search className="mr-2 h-4 w-4" />
                <span>{t.command.allSearch}</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => go("/about"))}>
                <Info className="mr-2 h-4 w-4" />
                <span>{t.nav.about}</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading={t.command.quickPosts}>
              {posts.map((item) => (
                <CommandItem
                  key={`${item.postType}-${item.slug}`}
                  value={`${item.postType}/${item.slug}`}
                  keywords={[
                    item.title,
                    item.categoryName,
                    item.excerpt,
                    ...item.tags,
                  ]}
                  onSelect={() =>
                    runCommand(() => go(`/posts/${item.postType}/${item.slug}`))
                  }
                >
                  <FileText className="mr-2 h-4 w-4 opacity-60" />
                  <span className="truncate">{item.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading={t.command.appearance}>
              <CommandItem onSelect={() => runCommand(() => setTheme("light"))}>
                <Sun className="mr-2 h-4 w-4" />
                <span>{t.command.lightMode}</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => setTheme("dark"))}>
                <Moon className="mr-2 h-4 w-4" />
                <span>{t.command.darkMode}</span>
              </CommandItem>
              <CommandItem
                onSelect={() => runCommand(() => setTheme("system"))}
              >
                <Laptop className="mr-2 h-4 w-4" />
                <span>{t.command.systemMode}</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
