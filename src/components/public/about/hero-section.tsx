import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";

export function HeroSection() {
  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="mx-auto mb-20 max-w-3xl space-y-6 text-center"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-seal" />
        <span>About · {siteConfig.name}</span>
      </div>

      <h1 className="font-serif text-4xl font-semibold leading-[1.24] tracking-tight text-foreground sm:text-5xl">
        把复杂留给构建期，
        <span className="inline-block bg-gradient-to-r from-primary via-primary/85 to-seal/80 bg-clip-text py-[0.12em] -my-[0.12em] text-transparent">
          把平静还给阅读。
        </span>
      </h1>

      <p className="mx-auto max-w-2xl text-base leading-[1.85] text-muted-foreground sm:text-[17px]">
        {siteConfig.name} 是从重型全栈容器博客演进而来的新一代边缘数字花园：所有文字源自 Git 仓库，构建期完成编译与校验，最终以单一 Cloudflare Worker 轻盈运行在全球边缘节点。
      </p>
    </motion.header>
  );
}
