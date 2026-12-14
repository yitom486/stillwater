"use client";

import { Check, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SITE_LOCALES, useSiteLocale } from "@/lib/site-i18n";

export function LanguageToggle() {
  const { locale, setLocale, t } = useSiteLocale();
  const active =
    SITE_LOCALES.find((item) => item.code === locale) ?? SITE_LOCALES[0]!;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground"
            aria-label={t.nav.switchLanguage}
          />
        }
      >
        <Languages className="h-4 w-4" />
        <span className="hidden font-mono text-[11px] sm:inline">
          {active.shortLabel}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-32">
        {SITE_LOCALES.map((item) => (
          <DropdownMenuItem
            key={item.code}
            onClick={() => setLocale(item.code)}
            className="flex items-center justify-between gap-3"
          >
            <span>{item.label}</span>
            {item.code === locale && (
              <Check className="h-3.5 w-3.5 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
