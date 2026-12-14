# Stillwater

零 VPS、零 Docker 的边缘博客系统，承接自 [`blog_fr`](https://github.com/sumanin5/blog_fr) 的公开阅读站。

## 技术栈

- **前端框架**：TanStack Start + React 19 + Base UI (`@base-ui/react`) + Tailwind CSS v4 + Vite 8
- **内容引擎**：`.md`（`@tanstack/markdown`）、`.mdx`/公式（构建期 `@mdx-js/mdx` 预编译 ESM）、独立 `.html`（沙箱 `iframe` 沉浸/全屏视图）
- **边缘服务**：Cloudflare Workers（`cloudflare.config.ts`）+ Hono v5（API、RSS、Sitemap、`llms.txt`、`.md`/`.txt` 内容协商）
- **轻量动态数据**：Cloudflare D1（文章浏览量、点赞数）
- **内容与权限**：GitHub 内容仓库（沿用 `.content-contract.json` v1 显式 `slug` 规范），构建期编译，无后台登录与用户系统

## 本地开发（零 Docker）

```bash
bun install
bun run dev                # 构建内容索引并启动本地 Workers + SSR + 本地 D1
```

如需指向外部内容仓库目录：

```bash
CONTENT_DIR=/path/to/your-content-repo bun run dev
```

## 常用命令

```bash
bun run content:build      # 校验并编译内容仓库
bun run typecheck          # TypeScript 类型检查
bun run build              # 生产构建（产出到 .cloudflare/output）
bun run preview            # 本地预览构建后的 Worker
bun run deploy             # 使用 cf CLI 部署到 Cloudflare Workers
```

## 首次上线 Cloudflare

1. 安装或登录 Cloudflare CLI：`npx cf auth login`
2. 创建 D1 数据库：`npx cf d1 create stillwater-db`（或按需在 `cloudflare.config.ts` 中补全 `id`）
3. 执行生产构建并发布：`bun run deploy`
4. 在 Cloudflare Dashboard（或 `cloudflare.config.ts` 的 `domains`）绑定自定义域名 `ty1547.com`
