import { createFileRoute } from "@tanstack/react-router";
import { DataFlowVisual } from "@/components/public/about/data-flow";
import { TechStackSection } from "@/components/public/about/tech-stack";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { siteConfig } from "@/config/site";
import Link from "@/components/compat/app-link";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: `关于本站 | ${siteConfig.name}` },
      {
        name: "description",
        content: "止水的名字、阅读方式、站点架构与订阅入口。",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { t } = useSiteLocale();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 md:py-20">
      <div className="mx-auto max-w-2xl space-y-10 text-base leading-8 text-muted-foreground">
        <header className="space-y-5">
          <p className="text-sm tracking-widest text-primary">{t.about.eyebrow}</p>
          <h1 className="font-serif text-5xl font-semibold tracking-[0.06em] text-foreground">
            {t.about.heading}
          </h1>
          <figure className="space-y-2 border-l-2 border-seal pl-5">
            <blockquote className="font-serif text-lg text-foreground sm:text-xl">
              {t.about.quote}
            </blockquote>
            <figcaption className="text-sm">{t.about.quoteSource}</figcaption>
          </figure>
        </header>
        <section className="space-y-4">
          <p>{t.about.intro1}</p>
          <p>{t.about.intro2}</p>
        </section>
        <section className="space-y-3 border-t pt-8">
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            {t.about.whereToStart}
          </h2>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              className="text-primary underline underline-offset-4"
              href={routes.postCategories("articles")}
            >
              {t.nav.articles}
            </Link>
            <Link
              className="text-primary underline underline-offset-4"
              href={routes.postList("ideas")}
            >
              {t.nav.ideas}
            </Link>
            <Link
              className="text-primary underline underline-offset-4"
              href={routes.projects}
            >
              {t.nav.projects}
            </Link>
          </p>
        </section>
        <section className="space-y-3 border-t pt-8">
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            {t.about.readAndSubscribe}
          </h2>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <a
              href="/rss.xml"
              className="text-primary underline underline-offset-4"
            >
              RSS (/rss.xml)
            </a>
            <a
              href="/llms.txt"
              className="text-primary underline underline-offset-4"
            >
              llms.txt
            </a>
            <a
              href="/sitemap.xml"
              className="text-primary underline underline-offset-4"
            >
              Sitemap
            </a>
          </p>
        </section>
      </div>
      <Accordion className="mt-10">
        <AccordionItem value="architecture">
          <AccordionTrigger className="mx-auto max-w-2xl rounded-none border-t border-t-border py-6 font-serif text-lg">
            {t.about.howBuilt}
          </AccordionTrigger>
          <AccordionContent>
            <div className="hidden md:block">
              <DataFlowVisual />
            </div>
            <TechStackSection />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
