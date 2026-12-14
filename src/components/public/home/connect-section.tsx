import { ArrowUpRight } from "lucide-react";
import Link from "@/components/compat/app-link";

export function ConnectSection() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/75 px-7 py-10 backdrop-blur-sm sm:px-10 sm:py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-12">
        <div className="space-y-3 md:col-span-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            Colophon · More to Explore
          </p>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            不止于文章，也记录亲手打磨的工具与作品
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            查看独立开发的开源项目矩阵，或通过 RSS 与{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              /llms.txt
            </code>{" "}
            订阅每一次更新。
          </p>
        </div>

        <div className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground"
          >
            <span>精选项目</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-5 py-2.5 text-sm text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/60"
          >
            <span>关于本站</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
