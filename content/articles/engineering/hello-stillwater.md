---
title: "止水：从重型全栈到零 VPS 边缘博客"
slug: "hello-stillwater"
status: "published"
featured: true
published_at: "2026-12-14"
tags: ["Cloudflare", "Hono", "TanStack Start", "架构"]
excerpt: "人莫鉴于流水，而鉴于止水。记录如何告别 Docker 与 VPS，用 TanStack Start + Hono v5 + Cloudflare Workers + D1 重建个人数字花园。"
---

## 为什么叫 Stillwater（止水）

> 人莫鉴于流水，而鉴于止水。——《庄子·德充符》

从 `blog_fr` 迁移到 `stillwater`，核心动机只有一个：**让个人写作重新变轻**。

## 架构取舍

1. **Git 即唯一真源**：所有文章、专栏 `index.md` 与相对路径图片都留在内容仓库，遵循 `.content-contract.json` v1 显式 `slug` 约定。
2. **构建期编译内容**：不再维护服务端 `git pull` 与双向同步，构建阶段完成校验、TOC 提取、链接重写与搜索索引生成。
3. **边缘动态层**：Cloudflare Workers 上由 **Hono v5** 统一接管 `/api/*`、`/rss.xml`、`/sitemap.xml`、`/llms.txt` 与 `.md`/`.txt` 内容协商，**D1** 仅保存浏览量与点赞等轻量动态指标。
4. **本地零 Docker**：Windows / Linux 均只需一条 `bun run dev` 即可同时启动前端 SSR 与本地 D1 模拟。

```ts
// 每一篇内容都拥有稳定的显式 slug 与纯净的 Markdown 出口
const url = "/posts/articles/hello-stillwater.md";
```

更多关于极简取舍的随想，可阅读 [关于削减复杂度的笔记](../../ideas/notes/on-simplicity.md)。
