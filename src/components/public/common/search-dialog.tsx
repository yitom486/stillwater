import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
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
import { defaultFilter } from "cmdk";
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
import {
  createSearch,
  destination,
  siteEntries,
  type SearchEntry,
} from "@/lib/site-search";
import { useSiteLocale } from "@/lib/site-i18n";

export default function SearchDialog({
  onOpenChange,
}: {
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useSiteLocale();
  const navigate = useNavigate();
  const [query, setQuery] = React.useState("");
  const { setTheme } = useTheme();
  const entries = React.useMemo(() => siteEntries(t), [t]);
  const filter = React.useMemo(() => {
    const find = createSearch(entries);
    let last = "";
    let scores = new Map<SearchEntry, number>();
    return (value: string, query: string, keywords?: string[]) => {
      if (!value.startsWith("result:"))
        return defaultFilter(value, query, keywords);
      if (!query.trim()) return 1;
      if (last !== query) {
        last = query;
        scores = new Map(find(query).map((entry, i) => [entry, 1 / (i + 1)]));
      }
      return scores.get(entries[Number(value.slice(7))]) ?? 0;
    };
  }, [entries]);
  const runCommand = React.useCallback(
    (command: () => void) => {
      onOpenChange(false);
      command();
    },
    [onOpenChange],
  );

  const go = (to: string) => {
    void navigate({ to });
  };

  return (
    <CommandDialog
      open
      onOpenChange={onOpenChange}
      title={t.command.title}
      description={t.command.description}
      className="top-[15vh] sm:max-w-xl"
    >
      <Command filter={filter} label={t.command.title}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={t.command.inputPlaceholder}
        />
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
            <CommandItem onSelect={() => runCommand(() => go("/posts/ideas"))}>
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
            {entries.map((item, index) => {
              const Icon = {
                post: FileText,
                project: FolderKanban,
                guide: BookOpen,
                column: Layers,
              }[item.kind];
              return (
                <CommandItem
                  key={item.to + ":" + (item.doc ?? "")}
                  value={`result:${index}`}
                  onSelect={() =>
                    runCommand(() => void navigate(destination(item, query)))
                  }
                >
                  <Icon className="mr-2 size-4 shrink-0 opacity-60" />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="max-w-[35%] truncate text-xs text-muted-foreground">
                    {item.label}
                  </span>
                </CommandItem>
              );
            })}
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
            <CommandItem onSelect={() => runCommand(() => setTheme("system"))}>
              <Laptop className="mr-2 h-4 w-4" />
              <span>{t.command.systemMode}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
