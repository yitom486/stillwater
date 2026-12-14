import { Cloud, FileCode2, GitBranch, Layers, Sparkles, Zap } from "lucide-react";

export const TECH_STACK = [
  {
    category: "Frontend & Interaction",
    subtitle: "界面与交互层",
    icon: Sparkles,
    accent: "text-primary",
    accentBg: "bg-primary/10",
    dot: "bg-primary",
    items: [
      "TanStack Start + TanStack Router",
      "React 19 + TypeScript (Strict)",
      "Tailwind CSS v4 + Editorial Tokens",
      "Base UI (@base-ui/react) via shadcn",
      "Framer Motion + View Transitions API",
    ],
  },
  {
    category: "Content & Rendering",
    subtitle: "三轨内容与渲染管线",
    icon: FileCode2,
    accent: "text-seal",
    accentBg: "bg-seal/10",
    dot: "bg-seal",
    items: [
      "@tanstack/markdown + @tanstack/highlight",
      "Build-time @mdx-js/mdx (Zero Eval)",
      "Standalone .html Sandbox + Auto Height",
      "KaTeX 数学公式 + Mermaid 图表",
      "Fuse.js 纯前端检索 + llms.txt / .md 出口",
    ],
  },
  {
    category: "Edge & Infrastructure",
    subtitle: "边缘计算与部署",
    icon: Cloud,
    accent: "text-primary",
    accentBg: "bg-primary/10",
    dot: "bg-primary",
    items: [
      "Cloudflare Workers + Static Assets",
      "Hono v5 (API / Feeds / Content Negotiation)",
      "Cloudflare D1 (轻量阅读与点赞计数)",
      "Vite 8 + Bun (本地零 Docker 秒起)",
      "GitHub Actions 跨仓联动自动发布",
    ],
  },
] as const;

export const FEATURES = [
  {
    title: "三轨文档格式",
    description:
      "常规长文走 @tanstack/markdown 确定性 AST；复杂交互演示与公式走构建期预编译 MDX；自由视觉作品直接托管完整 .html 单页。",
    icon: Layers,
  },
  {
    title: "权限完全交由 GitHub",
    description:
      "彻底移除用户系统、密码登录与管理后台。谁拥有内容仓库的写入权限，谁就能发布文章，系统零认证攻击面。",
    icon: GitBranch,
  },
  {
    title: "零 VPS · 零 Docker",
    description:
      "从重型全栈容器架构重构为纯 TypeScript 边缘应用：本地单条 bun run dev 秒起，线上运行在 Cloudflare 全球边缘节点。",
    icon: Zap,
  },
] as const;
