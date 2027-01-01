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

## Folio 排版与 PDF

普通文章仅在构建时用 TanStack 解析一次。`scripts/folio-document.ts` 将结果转换为 Folio v1 文档。目录、编号、React 正文和 PDF 都来自这棵树。网页直接渲染节点并复用代码复制、Mermaid、图片和公式组件。MDX、独立 HTML 阅读器和项目指南保留各自的渲染路径。

每篇文章的正文快照存放在 `src/content-generated/bodies`。原文另存于 `src/content-generated/sources`，复制、订阅和原文导出时才读取。正文渲染不再需要 Markdown 字符串。插图与后续居中图注合并，独立题记保留居中。中英文间距、标点禁则、成对破折号与省略号在显示时处理，代码与原文保持不变。

在文章或栏目 `index.md` 的 YAML 中加入以下配置即可选择主题。

```yaml
folio_theme: academic
```

覆盖顺序为单篇文章、栏目配置、内置栏目映射、文章类型。输入无效的主题名会在构建时报出文件位置。

| 主题 | 默认栏目 |
| --- | --- |
| `literary` 文学 | 人间世、三十题记、比特漫笔，其余随笔 |
| `technical` 技术 | FastAPI、Django、Next.js，其余技术文章 |
| `academic` 学术 | 数海拾贝、RL 奥德赛 |

### 公式、图表和文献

以下示例中，正文可以先引用后面的公式。学术主题默认给独立公式编号。显式设置 `number_equations: false` 后，仅标有标签的公式参与编号。行内公式不编号。

```md
---
folio_theme: academic
references:
  little:
    author: John D. C. Little
    title: "A Proof for the Queuing Formula: L = λW"
    year: 1961
    doi: 10.1287/opre.9.3.383
---

参见 [@sec:law] 中的 [@eq:little] 和原论文 [@little]。

## 利特尔定律 {#sec:law}

$$
L = \lambda W
$$
{#eq:little}
```

标题末尾写 `{#sec:key}`。图片或表格后空一行，单独写 `{#fig:key}` 或 `{#tbl:key}`。用 `[@fig:key]`、`[@tbl:key]` 引用。全篇标签须唯一。图、表、公式分别计数。代码和已有链接中的示例不会被改写。

`references` 中每项可用标题字符串，也可提供 `title`、`author`、`publisher`、`year`、`doi`、`url`。多项引用可写成 `[@first; @second]`。文献按首次出现编号，重复引用复用同一条，未引文献不展示。缺失引用、重复标签、标签位置错误和非 HTTP(S) 文献链接都会使构建失败。网页和 PDF 各自使用文档树中的编号与链接。现阶段支持顺序编码，未接入 BibTeX 或 CSL。

### 网页与 PDF 构建

`bun run build:pdf` 会在 Vite 打包前为可见的普通 Markdown 生成 `public/content-pdf/<slug>.pdf`。本地请在 Python 3.12 虚拟环境中安装 `typst==0.15.2`，系统安装 Noto CJK 和 DejaVu 字体。带公式的文章首次编译需要下载 Typst 的 `@preview/mitex:0.2.7`。仅运行 `bun run build` 或 `bun run dev` 会清理历史 PDF 并隐藏下载入口。运行 `bunx vite preview` 可预览已生成的生产构建。

```sh
bun run build:pdf
bun run typecheck
node scripts/check-build.mjs --pdf
FOLIO_TEST_PDF=1 bun test scripts
```

### PDF 导出选项

在 [folio.config.ts](./folio.config.ts) 里设置全站默认值。栏目 `index.md` 和单篇文章可在 YAML 头部添加以下字段。构建时按字段合并，优先级依次为文章、栏目、全站。修改后重新运行 `bun run build:pdf`，网页的交互式图表和原始 Markdown 不受影响。

```yaml
folio_pdf:
  mermaid: render
  diagramWidth: 96
  codeKeepLines: 14
```

- `mermaid` 默认 `render`。渲染失败时构建中止，并指明文章和图表序号。`auto` 会发出警告并保留失败图的源码。`source` 直接排印源码。
- `diagramWidth` 是版心宽度的百分比上限，接受 25 到 100 的整数。纵向长图会按高度进一步缩小。
- `codeKeepLines` 是尽量保持在同一页的代码行数，接受 0 到 100 的整数。超过行数或实测高度超过 90 mm 时允许分页。设为 0 时所有代码块均可分页。列表和代码前以冒号结尾的引导段会尽量跟随后文。

只有需要生成图表时才会启动本地 Chromium。构建器会查找 Playwright Chromium 或已安装的 Chrome，也可通过环境变量 `FOLIO_CHROMIUM` 指向浏览器可执行文件。CI 使用运行器的 Chrome。未安装浏览器的开发机可执行 `bunx playwright-core install chromium`。同一批文档的相同图表只渲染一次。浏览器离线运行，使用本地 Mermaid 生成高分辨率 PNG，临时资源在构建结束时清理。

### 选择打印模板

公共 CI 与部署默认运行 `scripts/post-print.typ`，不需要私有仓库凭据。直接接入 Folio 可使用源码，或安装带 `@yitom/folio/pdf` 入口的本地包。源码目录先执行 `npm ci`。这两种接入都复用同一份文档、章节编号和导出配置。两种模板的分页可能不同。

```sh
# 直接使用已安装依赖的 Folio 源码
FOLIO_ROOT=../Folio bun run build:pdf

# 已安装 Folio 本地包时，使用包的 PDF 入口
FOLIO_ROOT=@yitom/folio bun run build:pdf
```

只有实际输出的文件才提供下载。MDX、启用 JSX 的 Markdown 和独立 HTML 不导出。普通 Markdown 里的数学公式进入同一份文档，网页使用 KaTeX，打印使用 MiTeX。打印时仅使用站内构建生成的本地插图，外部图片保留替代文字，Mermaid 按导出选项处理。下载目录每次构建都会重建，不保留撤稿或转为隐藏的文章。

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

CI 和部署工作流在构建前同步。四个源仓库的通知工作流会在指南或 README 变更时发送 `project-docs-updated` 事件，需在发送端配置 `STILLWATER_DISPATCH_TOKEN`。独立的定时巡检无需跨仓库密钥。它先检查到期文章，再对比 `/project-guides.sha256`，两者均无变化时跳过发布。也可以手动运行 Stillwater 部署工作流。

## 站内搜索与文章关联

搜索页和快捷搜索共用排序逻辑。文章检索标题、专栏、摘要、标签和元数据。指南索引只从已登记的导读和同步后的可见文字生成，命中折叠内容时会展开对应章节。修改导读或同步文档后重新运行 `bun run content:build` 更新索引。

文章的 `meta_keywords` 或 `tags` 包含完整项目标识时，文章和项目页会互相链接。标识忽略英文大小写，可用英文或中文逗号分隔关键词。例如 `meta_keywords: 生命周期, Montree, AutumnFlow`。只有已发布的文章才参与匹配。

## 本地维护 AI 摘要

日常发布只读取已有摘要。写作时由 AI 助手通读定稿，直接在 `blog-content` 的文章旁撰写同名 `.summary.yaml`。例如 `实验.html` 与 `实验.summary.yaml` 放在同一目录，Markdown 和 MDX 也替换原扩展名。摘要的 `author` 单独署名，原文作者与列表短介保持不变。

站点优先展示与原文 SHA-256 匹配的四语摘要，其次才使用匹配的云端缓存。两者都过期时，文章照常发布，隐藏摘要入口。单篇文章可用 `ai_summary: false` 关闭摘要。常规写作无需运行生成脚本。

### 可选的 JSON 导入

让助手阅读原文，生成 JSON 文件，包含 `model` 和 `locales`。`model` 记录本次写摘要的实际模型身份，默认也是摘要署名。用户指定笔名时可另填 `author`。接口生成时优先使用响应中的模型名，缺失时用请求指定的模型名。不要复制其他助手的署名。`locales` 必须提供 `zh`、`en`、`ja`、`ko` 四份 Markdown。行内数学用 `$...$`，独立公式用 `$$...$$`，JSON 字符串中的反斜杠需要转义。导入会绑定文章版本并检查公式，全程无需模型接口。

```bash
bun run ai:summaries --import --slug=rolling-triangle-to-circle < note.json
bun run dev
```

### 使用本机推理服务

在 `.env.local` 填写已安装的 `AI_SUMMARY_LOCAL_MODEL`。本机服务需要支持 OpenAI 兼容的 Chat Completions 和 JSON 输出。默认地址为 `http://127.0.0.1:11434/v1`，可用 `AI_SUMMARY_LOCAL_BASE_URL` 改为其他回环地址。需要鉴权时单独设置 `AI_SUMMARY_LOCAL_API_KEY`。

```bash
bun run ai:summaries --slug=rolling-triangle-to-circle --force
```

去掉 `--force` 可以复用现有摘要。省略 `--slug` 时批量处理已发布文章。导入和本机生成都会写入文章旁的 `.summary.yaml`，导入或强制生成会替换该文件。预览后将摘要随原文提交到内容仓库。

### 手动使用云端备用模型

在 GitHub Actions 手动运行 Deploy Stillwater，勾选 `ai_summary_cloud`，可用 `ai_summary_slug` 限定文章。云端生成只补充缺少有效本地摘要的文章，即使启用强制刷新也保留有效的本地版本。推送、定时任务和内容仓库通知均不会调用云端模型。

## 首次上线 Cloudflare

1. 安装或登录 Cloudflare CLI：`npx cf auth login`
2. 创建 D1 数据库：`npx cf d1 create stillwater-db`（或按需在 `cloudflare.config.ts` 中补全 `id`）
3. 执行生产构建并发布：`bun run deploy`
4. 在 Cloudflare Dashboard（或 `cloudflare.config.ts` 的 `domains`）绑定自定义域名 `ty1547.com`
