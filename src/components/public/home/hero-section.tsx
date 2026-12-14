import { Suspense, lazy, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/components/compat/app-link";
import { routes } from "@/lib/routes";
import { useSiteLocale } from "@/lib/site-i18n";

const LazyFourierOrbit = lazy(() =>
  import("./fourier-orbit").then((mod) => ({ default: mod.FourierOrbit })),
);

function OrbitPlaceholder() {
  return <div aria-hidden className="h-44 sm:mb-8 sm:aspect-[5/4] sm:h-auto" />;
}

export function HeroSection() {
  const { locale, t } = useSiteLocale();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isLatin = locale === "en";

  return (
    <section className="grid items-center gap-3 pb-8 pt-6 sm:grid-cols-[1.2fr_1fr] sm:gap-6 sm:py-12 lg:py-16">
      <div className="space-y-4 sm:space-y-5 md:space-y-7">
        <h1
          className={
            isLatin
              ? "font-serif text-[clamp(1.85rem,6.5vw,2.5rem)] font-semibold leading-[1.24] tracking-tight text-foreground sm:text-[clamp(2rem,4vw,3.35rem)]"
              : "font-serif text-[clamp(2.125rem,8.8vw,2.875rem)] font-semibold leading-[1.38] tracking-[0.065em] text-foreground sm:text-[clamp(2.25rem,5.4vw,4.25rem)]"
          }
        >
          {t.home.verse.map((line) => (
            <span
              key={line}
              className={isLatin ? "block" : "block whitespace-nowrap"}
            >
              {line}
            </span>
          ))}
        </h1>
        <p className="flex items-center gap-3 font-serif text-sm tracking-[0.14em] text-muted-foreground">
          <span aria-hidden className="h-px w-8 bg-seal" />
          {t.home.verseSource}
        </p>
        <p className="max-w-md text-sm leading-7 text-muted-foreground md:text-base md:leading-8">
          {t.home.description}
        </p>
        <div className="flex gap-7 text-sm">
          <Link
            href={routes.postCategories("articles")}
            className="inline-flex items-center gap-2 border-b border-primary py-2 font-medium text-primary hover:border-seal"
          >
            {t.home.browseColumns} <ArrowRight className="size-4" />
          </Link>
          <Link
            href={routes.postList("ideas")}
            className="inline-flex items-center gap-2 py-2 hover:text-primary"
          >
            {t.home.readEssays} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
      <div className="mx-auto hidden w-full max-w-[440px] sm:block">
        <Suspense fallback={<OrbitPlaceholder />}>
          {mounted ? <LazyFourierOrbit /> : <OrbitPlaceholder />}
        </Suspense>
      </div>
    </section>
  );
}
