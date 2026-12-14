import { Suspense, lazy, useEffect, useState } from "react";
import { ArrowRight, Compass } from "lucide-react";
import { motion } from "framer-motion";
import Link from "@/components/compat/app-link";
import type { ContentCategory } from "@/lib/content-types";
import { routes } from "@/lib/routes";

const LazyFourierOrbit = lazy(() =>
  import("@/components/public/home/fourier-orbit").then((mod) => ({
    default: mod.FourierOrbit,
  })),
);

function FourierOrbitFallback() {
  return (
    <div className="flex aspect-square w-full items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border border-primary/25 border-t-primary" />
    </div>
  );
}

interface HeroSectionProps {
  topics?: ContentCategory[];
  totalPosts?: number;
}

export function HeroSection({ topics = [], totalPosts = 0 }: HeroSectionProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative w-full overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 pb-14 pt-12 sm:px-8 md:pb-20 md:pt-18">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* 左侧：开放呼吸感主文案 + 流动主题胶囊 */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="space-y-7 lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-border/70 bg-card/70 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-seal/60 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-seal" />
              </span>
              <span>DIGITAL GARDEN · {totalPosts} NOTES</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-serif text-4xl font-semibold leading-[1.28] tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem]">
                代码之外，
                <span className="inline-block bg-gradient-to-r from-primary via-primary/85 to-seal/80 bg-clip-text py-[0.12em] -my-[0.12em] text-transparent">
                  思考之中。
                </span>
              </h1>
              <p className="max-w-xl text-base leading-[1.85] text-muted-foreground sm:text-[17px]">
                记录工程架构的真实取舍、人工智能的演化脉络，以及深夜偶得的片段随想。一切内容源自 Git，轻盈生长于边缘网络。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/posts/articles/categories"
                className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground"
              >
                <Compass className="h-4 w-4" />
                <span>探索专栏地图</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/posts/ideas"
                className="group inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/60 px-5 py-3 text-sm text-foreground backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-card"
              >
                <span>翻阅想法流</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            </div>

            {topics.length > 0 && (
              <div className="pt-3">
                <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/75">
                  Explore Topics
                </p>
                <div className="flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <Link
                      key={topic.id}
                      href={routes.postCategory(topic.postType, topic.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/65 bg-background/70 px-3 py-1 text-xs text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card hover:text-foreground"
                    >
                      <span>{topic.name}</span>
                      <span className="font-mono text-[10px] opacity-60">
                        {topic.postCount}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* 右侧：无硬边框悬浮傅里叶画布 + 同心水波底纹 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
            className="relative flex justify-center lg:col-span-5 lg:justify-end"
          >
            {/* 柔和的同心水波光环（无方框边界） */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[44%] -z-10 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/10 bg-primary/[0.03] blur-[1px] sm:h-[380px] sm:w-[380px]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[44%] -z-10 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/12 sm:h-[260px] sm:w-[260px]"
            />

            <div className="flex w-full max-w-[400px] flex-col gap-2">
              <div className="flex items-center justify-between px-2 font-mono text-[11px] text-muted-foreground/75">
                <span className="tracking-[0.16em] uppercase">Fourier Epicycles</span>
                <span>
                  z(t) ≈ Σ<sub>|n|≤N</sub> cₙ e<sup>int</sup>
                </span>
              </div>

              {mounted ? (
                <Suspense fallback={<FourierOrbitFallback />}>
                  <LazyFourierOrbit />
                </Suspense>
              ) : (
                <FourierOrbitFallback />
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
