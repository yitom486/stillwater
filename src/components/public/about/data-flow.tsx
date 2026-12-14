import type React from "react";
import { motion } from "framer-motion";
import { Cloud, Cpu, GitBranch } from "lucide-react";
import { cn } from "@/lib/utils";

interface FlowStepProps {
  icon: React.ElementType;
  title: string;
  desc: string;
  accent: string;
  delay: number;
  active?: boolean;
  badge: string;
  description: string;
}

function FlowArrow({ delay, direction, className }: { delay: number; direction: "horizontal" | "vertical"; className?: string }) {
  const isHorizontal = direction === "horizontal";

  return (
    <div
      className={cn(
        "relative flex items-center justify-center",
        isHorizontal ? "h-4 w-full" : "h-10 w-4",
        className,
      )}
    >
      <motion.div
        initial={isHorizontal ? { scaleX: 0 } : { scaleY: 0 }}
        whileInView={isHorizontal ? { scaleX: 1 } : { scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ delay, duration: 0.7, ease: "easeInOut" }}
        className={cn(
          "origin-left overflow-hidden rounded-full bg-border/50",
          isHorizontal ? "h-[2px] w-full" : "h-full w-[2px]",
        )}
      >
        <motion.div
          animate={
            isHorizontal ? { x: ["-100%", "100%"] } : { y: ["-100%", "100%"] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
          className={cn(
            isHorizontal
              ? "h-full w-1/2 bg-gradient-to-r from-transparent via-primary/70 to-transparent"
              : "h-1/2 w-full bg-gradient-to-b from-transparent via-primary/70 to-transparent",
          )}
        />
      </motion.div>
    </div>
  );
}

function FlowStep({
  icon: Icon,
  title,
  desc,
  accent,
  delay,
  active,
  badge,
  description,
}: FlowStepProps) {
  return (
    <div className="z-10 flex w-full min-w-0 flex-1 flex-col items-center md:w-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay, type: "spring", stiffness: 120, damping: 18 }}
        className={cn(
          "relative flex h-[172px] w-full max-w-[270px] flex-col items-center justify-center rounded-2xl border bg-background/85 p-6 transition-all duration-300",
          active
            ? "border-primary/45 shadow-sm ring-1 ring-primary/15"
            : "border-border/70",
        )}
      >
        <div
          className={cn(
            "mb-3.5 rounded-2xl border border-border/60 bg-card p-3.5 shadow-2xs",
            accent,
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
        <h4 className="font-serif text-base font-semibold tracking-tight text-foreground">
          {title}
        </h4>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {desc}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: delay + 0.15 }}
        className="mt-6 max-w-[270px] space-y-2.5 px-2 text-center"
      >
        <span className="inline-block rounded-full border border-border/70 bg-background/80 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-muted-foreground">
          {badge}
        </span>
        <p className="text-xs leading-relaxed text-muted-foreground text-balance">
          {description}
        </p>
      </motion.div>
    </div>
  );
}

export function DataFlowVisual() {
  return (
    <section className="relative mb-24 w-full overflow-hidden rounded-3xl border border-border/70 bg-card/65 py-16 backdrop-blur-sm sm:py-20">
      <div className="pointer-events-none absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_65%)]" />

      <div className="relative mx-auto max-w-5xl px-6">
        <div className="mb-14 space-y-2 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            Architecture · Data Flow
          </p>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            从 Git 提交到全球边缘直出
          </h2>
        </div>

        <div className="relative flex flex-col items-center justify-between gap-4 md:flex-row md:items-start">
          <FlowStep
            icon={GitBranch}
            title="Git Content Repo"
            desc=".md · .mdx · .html"
            accent="text-seal"
            delay={0}
            badge="01 · SOURCE"
            description="在本地或 GitHub 提交文章与素材，遵循显式 slug 契约，仓库写权限即发布权限。"
          />

          <div className="my-2 flex h-12 w-full shrink-0 items-center justify-center md:my-0 md:h-auto md:w-14 md:pt-[84px]">
            <FlowArrow delay={0.15} direction="horizontal" className="hidden md:flex" />
            <FlowArrow delay={0.15} direction="vertical" className="flex md:hidden" />
          </div>

          <FlowStep
            icon={Cpu}
            title="Build-Time Pipeline"
            desc="Vite 8 · AST · Precompiled MDX"
            accent="text-primary"
            delay={0.25}
            active
            badge="02 · COMPILE"
            description="构建期完成 Markdown AST 解析、MDX 静态编译、图片哈希化、HTML 防乱跳桥接与搜索索引生成。"
          />

          <div className="my-2 flex h-12 w-full shrink-0 items-center justify-center md:my-0 md:h-auto md:w-14 md:pt-[84px]">
            <FlowArrow delay={0.4} direction="horizontal" className="hidden md:flex" />
            <FlowArrow delay={0.4} direction="vertical" className="flex md:hidden" />
          </div>

          <FlowStep
            icon={Cloud}
            title="Cloudflare Worker"
            desc="Hono v5 · TanStack Start · D1"
            accent="text-primary"
            delay={0.5}
            badge="03 · EDGE SERVE"
            description="单一 Worker 全球边缘输出 SSR 页面、RSS/llms.txt/.md 出口，并用轻量 D1 实时记录阅读与点赞。"
          />
        </div>
      </div>
    </section>
  );
}
