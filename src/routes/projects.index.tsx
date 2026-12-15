import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "@/components/compat/app-link";
import { siteConfig } from "@/config/site";
import { PRODUCTS } from "@/config/products";
import { useSiteLocale } from "@/lib/site-i18n";

export const Route = createFileRoute("/projects/")({
  head: () => ({
    meta: [
      { title: `造物 | ${siteConfig.name}` },
      { name: "description", content: "开源工具、软件作品及其使用指南。" },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { t } = useSiteLocale();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
      <header className="mb-10 space-y-4">
        <h1 className="font-serif text-4xl font-semibold tracking-widest">
          {t.projects.title}
        </h1>
        <p className="text-muted-foreground">{t.projects.subtitle}</p>
      </header>
      <div className="divide-y border-y">
        {PRODUCTS.map((product) => (
          <article
            key={product.slug}
            className="grid gap-4 py-8 md:grid-cols-[2fr_3fr] md:gap-10 md:py-10"
          >
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-xs tracking-wider text-muted-foreground">
                <span aria-hidden className="size-1.5 rounded-full bg-seal" />
                {t.projects[product.platform]}
              </p>
              <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
                <Link
                  href={`/projects/${product.slug}`}
                  className="hover:text-primary"
                >
                  {product.name}
                </Link>
              </h2>
            </div>
            <div className="space-y-3">
              <p className="font-serif text-base leading-relaxed sm:text-lg">
                {t.projects.descriptions[product.slug] ?? product.tagline}
              </p>
              <p
                lang="zh-CN"
                className="hidden text-sm leading-7 text-muted-foreground sm:block"
              >
                {product.summary}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-primary">
                <Link
                  href={`/projects/${product.slug}`}
                  className="inline-flex items-center gap-2 border-b border-primary py-2"
                >
                  {t.projects.docs} <ArrowRight className="size-4" />
                </Link>
                <a
                  href={product.releasesUrl}
                  className="inline-flex items-center gap-1 py-2 hover:underline"
                >
                  {t.projects.download} <ArrowUpRight className="size-4" />
                </a>
                <a
                  href={product.githubUrl}
                  className="inline-flex items-center gap-1 py-2 hover:underline"
                >
                  {t.projects.source} <ArrowUpRight className="size-4" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
