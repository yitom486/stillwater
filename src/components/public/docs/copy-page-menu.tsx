"use client";

import { BookOpen, ChevronDown, Copy, FileText } from "lucide-react";
import { copyPostSource } from "@/lib/post-source";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSiteLocale } from "@/lib/site-i18n";

interface CopyPageMenuProps {
  copySlug: string;
  markdownHref?: string;
  readerHref?: string;
}

export function CopyPageMenu({
  copySlug,
  markdownHref,
  readerHref,
}: CopyPageMenuProps) {
  const { t } = useSiteLocale();

  async function copyMarkdown() {
    try {
      await copyPostSource(copySlug);
      toast.success(t.ideas.copied);
    } catch {
      toast.error("Copy failed");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="sm" className="gap-2" />}
      >
        <Copy className="h-3.5 w-3.5" />
        <span className="sr-only sm:not-sr-only">{t.post.copyArticle}</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={copyMarkdown} className="gap-2">
          <Copy className="h-4 w-4" />
          {t.post.copyMarkdown}
        </DropdownMenuItem>
        {markdownHref && (
          <DropdownMenuItem
            className="gap-2"
            render={<a href={markdownHref} target="_blank" rel="noreferrer" />}
          >
            <FileText className="h-4 w-4" />
            {t.post.viewMarkdown}
          </DropdownMenuItem>
        )}
        {readerHref && (
          <DropdownMenuItem
            className="gap-2"
            render={<a href={readerHref} target="_blank" rel="noreferrer" />}
          >
            <BookOpen className="h-4 w-4" />
            {t.post.readerModeAi}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
