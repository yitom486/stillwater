export interface Product {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  platform: "desktop" | "cross" | "development";
  githubUrl: string;
  releasesUrl: string;
  docsUrl: string;
  features: { title: string; description: string }[];
  defaultDoc?: string;
  documents: { id: string; title: string; path: string; sections?: string[] }[];
}

function project(
  data: Omit<Product, "githubUrl" | "releasesUrl" | "docsUrl">,
  guide = "README.md",
): Product {
  const githubUrl = `https://github.com/yitom486/${data.slug}`;
  return {
    ...data,
    githubUrl,
    releasesUrl: `${githubUrl}/releases`,
    docsUrl: `${githubUrl}/blob/master/${guide}`,
  };
}

export const PRODUCTS: Product[] = [
  project(
    {
      slug: "montree",
      name: "Montree · 山木",
      tagline: "在线文档精读与内置轻量浏览器",
      summary:
        "粘贴网址，先读正文和目录。遇到交互示例，切到「原网页」直接操作，再点「提取到阅读器」继续批注。两种模式都能用 AI 伴读。",
      platform: "desktop",
      features: [
        {
          title: "从网址开始精读",
          description:
            "在「在线文档」中粘贴链接。阅读模式会提取正文、整理标题层级，适合沿着目录查阅技术文档、划词和做批注。",
        },
        {
          title: "切换到原网页",
          description:
            "在顶栏选择「原网页」，用内置浏览器登录站点、查看原始排版或运行示例。需要保留正文时，选择「提取到阅读器」。",
        },
        {
          title: "对照原文写笔记",
          description:
            "在文件树中右键选择「在副屏打开」，一侧保留网页、PDF 或电子书，另一侧写 Markdown。也可以选中一段原文，请 AI 结合上下文解释。",
        },
      ],
      defaultDoc: "start",
      documents: [
        {
          id: "start",
          title: "用山木读第一篇网页",
          path: "README.md",
          sections: ["🚀 快速开始"],
        },
        {
          id: "workspace",
          title: "安装与工作区",
          path: "docs/user-guide/01-install-and-workspace.md",
        },
        {
          id: "web",
          title: "在线文档与内置浏览器",
          path: "docs/user-guide/02-reading-and-library.md",
        },
        {
          id: "writing",
          title: "双屏写作、Typst 与 Office",
          path: "docs/user-guide/03-writing-and-dual-pane.md",
        },
        {
          id: "companion",
          title: "接入 AI 伴读",
          path: "docs/user-guide/04-ai-companion-setup.md",
        },
        {
          id: "examples",
          title: "伴读提问示例",
          path: "docs/user-guide/05-ai-workflows-and-scenarios.md",
        },
        {
          id: "shortcuts",
          title: "快捷键与常见问题",
          path: "docs/user-guide/06-workspace-shortcuts-and-faq.md",
        },
      ],
    },
    "docs/user-guide/README.md",
  ),
  project({
    slug: "dawnsight",
    name: "Dawnsight",
    tagline: "AI 视频阅读器，按字幕查找片段，按时间点做笔记",
    summary:
      "把一段视频当作可检索的文稿来读。点击台词就能回到对应画面，记下的引文、截图和笔记也能带回原片核对。",
    platform: "desktop",
    features: [
      {
        title: "从台词定位画面",
        description:
          "打开文稿，点击台词跳转到对应画面。没有字幕时，可以按需启用本地语音转写。",
      },
      {
        title: "记录时间点",
        description:
          "在播放位置记下想法，附上台词和关键画面。回看时可从笔记跳回视频，也可以导出 Markdown。",
      },
      {
        title: "向视频提问",
        description:
          "开启 AI 对话后，可以结合字幕、章节和当前画面提问。普通播放、阅读字幕和记笔记无需启动 AI。",
      },
    ],
    documents: [
      {
        id: "start",
        title: "从视频中找到一句话",
        path: "README.md",
        sections: ["安装与开始使用", "像阅读一样观看视频", "字幕与文稿"],
      },
      {
        id: "notes",
        title: "时间点笔记与 AI 对话",
        path: "README.md",
        sections: ["时间点笔记与批注", "可选的 AI 视频对话"],
      },
      {
        id: "chapters",
        title: "章节导航与 AI 分段",
        path: "ROADMAP.md",
        sections: ["章节与 AI 分段"],
      },
    ],
  }),
  project({
    slug: "autumnflow",
    name: "AutumnFlow · 秋水",
    tagline: "连接多种编码智能体的桌面与 Web 工作台",
    summary:
      "通过 ACP 协议接入 Codex、Claude Code 等编码智能体，在同一工作区里交代任务、确认操作并查看文件改动。",
    platform: "cross",
    features: [
      {
        title: "选择编码智能体",
        description:
          "复用本机已登录的命令行工具，选择项目和智能体后开始会话。可用的模型与会话操作随接入的工具而变化。",
      },
      {
        title: "跟进任务",
        description:
          "在对话中查看计划和工具调用，处理权限请求或补充说明。需要核对细节时，可用 @ 引用工作区文件。",
      },
      {
        title: "审查修改",
        description:
          "对照 Git 差异逐项查看代码，在内置终端运行检查。重新打开工作区后可以继续之前的会话。",
      },
    ],
    documents: [
      {
        id: "start",
        title: "连接第一个编码智能体",
        path: "README.md",
        sections: ["安装包", "支持的智能体"],
      },
      {
        id: "workspace",
        title: "找回上次的会话",
        path: "docs/06_current_architecture.md",
        sections: ["1. 设计目标", "4. 数据所有权", "6. Chord 实时同步"],
      },
      {
        id: "approvals",
        title: "检查并批准一次修改",
        path: "CHANGELOG.md",
        sections: ["0.2.7 - 2026-12-14"],
      },
    ],
  }),
  project({
    slug: "lexdistill",
    name: "LexDistill",
    tagline: "面向日语、英语和韩语的 AI 自适应学习工作室",
    summary:
      "根据近期错题与知识点掌握情况安排练习。AI 给出批改和讲解，间隔复习帮助你在之后的学习中反复巩固薄弱项。",
    platform: "development",
    features: [
      {
        title: "安排复习",
        description: "用 FSRS 间隔重复算法安排词汇、语法和易混句型的闪卡复习。",
      },
      {
        title: "针对薄弱项练习",
        description:
          "根据近期错误生成练习，查看主观题的多维批改与讲解，再从错题本回到需要巩固的知识点。",
      },
      {
        title: "保留学习记录",
        description:
          "桌面端将卡片、错题和学情记录保存在本地数据库。切换辅导模型后，仍可沿用已有的学习进度。",
      },
    ],
    documents: [
      {
        id: "start",
        title: "查词与第一张闪卡",
        path: "README.md",
        sections: ["About"],
      },
      {
        id: "review",
        title: "闪卡复习与错题追踪",
        path: "docs/learner-model.md",
        sections: [
          "2.1 优势与薄弱项量化判定算法",
          "三、学习卡片与 FSRS 记忆衰减调度",
          "四、做题记录与全功能错题本 (Mistake Notebook)",
        ],
      },
      {
        id: "roadmap",
        title: "安排下一次学习",
        path: "docs/mvp-roadmap.md",
        sections: ["产品平台策略（2026-09-23）", "里程碑全景一览"],
      },
    ],
  }),
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}
