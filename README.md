# Stillwater

零 VPS、零 Docker 的边缘博客系统，承接自 [`blog_fr`](https://github.com/sumanin5/blog_fr) 的公开阅读站。

## 技术栈

- **前端框架**：TanStack Start + React 19 + Base UI (`@base-ui/react`) + Tailwind CSS v4 + Vite 8
- **内容引擎**：`.md`（`@tanstack/markdown`）、`.mdx`/公式（构建期 `@mdx-js/mdx` 预编译 ESM）、独立 `.html`（沙箱 `iframe` 沉浸/全屏视图）
- **边缘服务**：Cloudflare Workers（`cloudflare.config.ts`）+ Hono v5（API、RSS、Sitemap、`llms.txt`、`.md`/`.txt` 内容协商）
- **轻量动态数据**：Cloudflare D1（文章浏览量、点赞数）
- **内容与权限**：GitHub 内容仓库（沿用 `.content-contract.json` v1 显式 `slug` 规范），构建期编译，无后台登录与用户系统

## 发布规则

- 只有显式标记 `status: published`、到达发布时间且专栏未隐藏的内容才会进入公开构建和 AI 导读候选。省略状态默认为草稿。状态接受 `draft`、`published` 和 `archived`（非公开），非法值和无效日期会中止构建。
- `published_at` 优先于 `date`。没有时区的日期按北京时间解析，可写 `2026-12-01`、`2026-12-01 09:00:00` 或 `2026-12-01T09:00:00+08:00`。未填写日期时取当前路径最早的 Git 提交时间，无历史时使用文件修改时间。
- `content-updated` 部署使用通知携带的提交 SHA，拉取完整内容历史。每天北京时间 10:23 和 22:23 巡检时一并检查 `/next-publication.txt`（下次发布时间的 Unix 秒数，`0` 表示暂无计划），有到期文章或项目文档变化时触发重新构建。首次启用需先正常部署一次。
- 首页和搜索使用公开摘要。正文和 MDX 按文章加载。隐藏后重新构建可以从新产物中移除内容，无法撤回已经下载的副本。公开 Git 仓库里的源文件仍然可见。
- 旧地址 `/resume` 暂时跳转至 `/about`。

## 本地开发（零 Docker）

建议使用 Bun 1.4.5 和 Node.js 22，与 CI 保持一致。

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
bun test scripts           # 发布规则、构建隔离和文档测试
bun run build              # 生产构建（产出到 .cloudflare/output）
bun run typecheck          # 首次构建生成路由类型后执行
node scripts/check-build.mjs  # 本地检查生产产物的页面、媒体和导出
bun run preview            # 本地预览构建后的 Worker
bun run deploy             # 使用 cf CLI 部署到 Cloudflare Workers
```

## 造物文档

站内短导读放在 `src/project-guides/<项目>/<章节 ID>.md`。章节顺序、标题和公开来源由 `src/config/products.ts` 中的 `documents` 指定。同步只读取四个项目的 `master` 分支，每个项目固定到一次提交。

| 项目 | 优先读取的 `docs/user-guide/` 文件 | 专用文件尚未建立时的节选来源 |
| --- | --- | --- |
| Montree | `start.md`、01 至 06 号 Markdown 文件 | 首篇可回退到 `README.md`，编号文件缺失时停止同步 |
| Dawnsight | `start.md`、`notes.md`、`chapters.md` | `README.md`、`ROADMAP.md` |
| AutumnFlow | `start.md`、`workspace.md`、`approvals.md` | `README.md`、`docs/06_current_architecture.md`、`CHANGELOG.md` |
| LexDistill | `start.md`、`review.md`、`roadmap.md` | `README.md`、`docs/learner-model.md`、`docs/mvp-roadmap.md` |

专用文件会全文展示，只放可公开发布的内容。仅当专用文件返回 404 时才使用已配置的节选。每段从 `sections` 中指定的标题开始，包含子标题，遇到同级或更高层级标题结束。标题缺失、重名或下载异常会中止同步。新增章节要同时登记 ID 和站内导读，未登记的文件不会自动发布。

本地先运行 `bun run guides:sync`，再运行 `bun run dev` 或 `bun run build`。快照保存在 `src/content-generated/project-guides/`，无需提交。没有快照时仍可离线阅读站内导读。

在提交前可以从四个本地工作目录预览。目录名应与仓库名相同，顺序不限。

```bash
bun run guides:sync --local ../montree ../../rust/dawnsight ../autumnflow ../lexdistill
bun run dev
```

本地预览会标明来源。运行 `bun run guides:sync` 可恢复 GitHub 快照。按章节 ID 命名的上手教程直接显示正文，编号参考文档和节选可在导读下方展开。相互引用时使用相对链接，例如 `[下一节](./review.md)`，站内会自动跳到已登记的章节。

CI 和部署工作流在构建前同步。Stillwater 每天北京时间 10:23 和 22:23 检查四个公开仓库。定时任务对比已发布的 `/project-guides.sha256`，只有站内文档变化才构建并发布。读取线上摘要失败会停止本次检查。首次正常部署会生成摘要。无需在源仓库配置 Webhook 或密钥。

需要立即刷新时，手动运行 Stillwater 部署工作流即可。原有的 `project-docs-updated` 事件入口仍可使用。

## 首次上线 Cloudflare

1. 安装或登录 Cloudflare CLI：`npx cf auth login`
2. 创建 D1 数据库：`npx cf d1 create stillwater-db`（或按需在 `cloudflare.config.ts` 中补全 `id`）
3. 执行生产构建并发布：`bun run deploy`
4. 在 Cloudflare Dashboard（或 `cloudflare.config.ts` 的 `domains`）绑定自定义域名 `ty1547.com`
