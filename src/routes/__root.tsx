import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useState } from "react";
import Link from "@/components/compat/app-link";
import { Footer } from "@/components/public/layout/footer";
import { GlobalBackground } from "@/components/public/layout/global-background";
import { Header } from "@/components/public/layout/header";
import { THEME_INIT_SCRIPT, ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteConfig } from "@/config/site";
import { SiteLocaleProvider, useSiteLocale } from "@/lib/site-i18n";
import appCss from "@/styles/globals.css?url";

const LazyLostCoordinate3D = lazy(
  () => import("@/components/public/not-found/lost-coordinate-3d"),
);

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: `${siteConfig.title} | ${siteConfig.name}` },
      { name: "description", content: siteConfig.description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: siteConfig.name },
      { property: "og:title", content: siteConfig.title },
      { property: "og:description", content: siteConfig.description },
      { property: "og:image", content: new URL(siteConfig.ogImage, siteConfig.url).href },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/icon.svg?v=2" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Noto+Serif+SC:wght@400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: siteConfig.name,
        href: "/rss.xml",
      },
    ],
  }),
  component: RootDocument,
  notFoundComponent: NotFoundView,
});

function NotFoundView() {
  const { t } = useSiteLocale();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="container mx-auto flex min-h-[75vh] max-w-4xl flex-col items-center justify-center px-4 py-16 text-center">
      {mounted && (
        <div className="mb-8 h-64 w-full max-w-md">
          <Suspense fallback={<div className="h-64 w-full" />}>
            <LazyLostCoordinate3D />
          </Suspense>
        </div>
      )}
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
        404 · Lost Coordinate
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">{t.notFound.title}</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        {t.notFound.desc}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link href="/">
          <Button>{t.notFound.backHome}</Button>
        </Link>
        <Link href="/posts/articles/categories">
          <Button variant="outline">{t.notFound.browseColumns}</Button>
        </Link>
      </div>
    </div>
  );
}

function RootShell() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <GlobalBackground />
      <Header />
      <div className="vt-page-content flex flex-1 flex-col">
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}

function RootDocument() {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <SiteLocaleProvider>
          <ThemeProvider>
            <TooltipProvider>
              <RootShell />
              <Toaster richColors closeButton position="top-right" />
            </TooltipProvider>
          </ThemeProvider>
        </SiteLocaleProvider>
        <Scripts />
      </body>
    </html>
  );
}
