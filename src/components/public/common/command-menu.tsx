import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  FileText,
  FolderKanban,
  Laptop,
  Layers,
  Lightbulb,
  Moon,
  Search,
  Sun,
  User,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { getSearchIndex } from "@/lib/content";

export function CommandMenu() {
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
        className="flex h-9 items-center justify-between gap-2.5 rounded-full border-border/70 bg-muted/45 px-3 text-xs font-normal text-muted-foreground shadow-none transition-colors hover:border-primary/50 hover:bg-muted/70 sm:min-w-[148px] md:min-w-[180px]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Search className="h-3.5 w-3.5 shrink-0 opacity-65" />
          <span className="truncate">搜索文章...</span>
        </span>
        <kbd className="pointer-events-none hidden h-5 shrink-0 select-none items-center gap-0.5 rounded-full border border-border/70 bg-background/85 px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
          <span>⌘</span>K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="输入关键词搜索页面、文章或命令..." />
        <CommandList>
          <CommandEmpty>未找到相关结果。</CommandEmpty>

          <CommandGroup heading="核心导航">
            <CommandItem onSelect={() => runCommand(() => go("/"))}>
              <FileText className="mr-2 h-4 w-4" />
              <span>首页 (Home)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => go("/posts/articles/categories"))}>
              <Layers className="mr-2 h-4 w-4" />
              <span>专栏合集 (Categories)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => go("/posts/ideas"))}>
              <Lightbulb className="mr-2 h-4 w-4" />
              <span>灵感流 (Ideas &amp; Streams)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => go("/projects"))}>
              <FolderKanban className="mr-2 h-4 w-4" />
              <span>精选项目 (Projects)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => go("/search"))}>
              <Search className="mr-2 h-4 w-4" />
              <span>全文搜索 (Search)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => go("/about"))}>
              <User className="mr-2 h-4 w-4" />
              <span>关于博主 (About)</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="快速直达文章">
            {posts.slice(0, 12).map((item) => (
              <CommandItem
                key={`${item.postType}-${item.slug}`}
                value={`${item.title} ${item.categoryName} ${item.tags.join(" ")}`}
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

          <CommandGroup heading="外观与主题">
            <CommandItem onSelect={() => runCommand(() => setTheme("light"))}>
              <Sun className="mr-2 h-4 w-4" />
              <span>浅色模式 (Light Mode)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme("dark"))}>
              <Moon className="mr-2 h-4 w-4" />
              <span>深色模式 (Dark Mode)</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme("system"))}>
              <Laptop className="mr-2 h-4 w-4" />
              <span>跟随系统 (System Default)</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
