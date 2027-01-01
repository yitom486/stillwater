"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { LocaleProvider } from "@/lib/i18n";

export type SiteLocale = "zh" | "en" | "ja" | "ko";

export const SITE_LOCALES: ReadonlyArray<{
  code: SiteLocale;
  bcp47: string;
  label: string;
  shortLabel: string;
}> = [
  { code: "zh", bcp47: "zh-CN", label: "中文", shortLabel: "中" },
  { code: "en", bcp47: "en", label: "English", shortLabel: "EN" },
  { code: "ja", bcp47: "ja", label: "日本語", shortLabel: "日" },
  { code: "ko", bcp47: "ko", label: "한국어", shortLabel: "한" },
] as const;

export interface SiteDictionary {
  brandName: string;
  nav: {
    articles: string;
    ideas: string;
    projects: string;
    about: string;
    home: string;
    search: string;
    searchPlaceholder: string;
    openMenu: string;
    switchTheme: string;
    switchLanguage: string;
  };
  command: {
    title: string;
    description: string;
    inputPlaceholder: string;
    empty: string;
    coreNav: string;
    quickPosts: string;
    appearance: string;
    lightMode: string;
    darkMode: string;
    systemMode: string;
    allSearch: string;
  };
  home: {
    verse: readonly [string, string];
    verseSource: string;
    description: string;
    browseColumns: string;
    readEssays: string;
    featured: string;
    readFull: string;
    recent: string;
    filterAll: string;
    filterColumns: string;
    filterEssays: string;
    noRecent: string;
    loadMore: string;
    columnsTitle: string;
    allColumns: string;
    craftTitle: string;
    postsCount: (n: number) => string;
    readingMinutes: (n: number) => string;
  };
  post: {
    columns: string;
    essays: string;
    allColumns: string;
    allEssays: string;
    collectionLabel: string;
    topicLabel: string;
    tocTitle: string;
    tocShort: string;
    articleList: string;
    copyArticle: string;
    copyMarkdown: string;
    viewMarkdown: string;
    readerMode: string;
    downloadPdf: string;
    readerModeAi: string;
    previous: string;
    next: string;
    unpublished: string;
    readingTimeLabel: (n: number) => string;
    viewsLabel: (n: number) => string;
    likeAria: string;
    likedToast: string;
    aiSummaryTitle: string;
    aiSummarySubtitle: string;
    aiSummaryExpand: string;
    aiSummaryCollapse: string;
    aiSummaryGeneratedBy: (author: string) => string;
  };
  htmlPost: {
    missingArtifact: string;
    back: string;
    openStandalone: string;
    loading: string;
    standaloneBadge: string;
  };
  ideas: {
    title: string;
    subtitle: (n: number) => string;
    allDomains: string;
    share: string;
    copied: string;
    read: string;
  };
  categories: {
    articlesTitle: string;
    articlesDesc: (n: number) => string;
    ideasTitle: string;
    ideasDesc: (n: number) => string;
    backHome: string;
    emptyTitle: string;
    emptyDesc: string;
    defaultDesc: string;
    terrainEntry: string;
    terrainLegendElevation: string;
    terrainLegendPath: string;
    terrainLegendHover: string;
  };
  readingDock: {
    openAria: string;
    outlineTab: string;
    seriesTab: string;
    backToTop: string;
  };
  projects: {
    all: string;
    inProgress: string;
    guide: string;
    relatedPosts: string;
    relatedProducts: string;
    features: string;
    back: string;
    resources: string;
    chapters: string;
    docsHome: string;
    onGitHub: string;
    intro: string;
    tutorial: string;
    local: string;
    excerpt: string;
    chapter: string;
    prev: string;
    next: string;
    desktop: string;
    cross: string;
    development: string;
    descriptions: Record<string, string>;
    title: string;
    subtitle: string;
    docs: string;
    download: string;
    source: string;
  };
  about: {
    eyebrow: string;
    heading: string;
    quote: string;
    quoteSource: string;
    intro1: string;
    intro2: string;
    whereToStart: string;
    readAndSubscribe: string;
    howBuilt: string;
  };
  search: {
    post: string;
    title: string;
    placeholder: string;
    resultsCount: (n: number) => string;
    empty: string;
  };
  footer: {
    source: string;
  };
  notFound: {
    title: string;
    desc: string;
    backHome: string;
    browseColumns: string;
  };
}

const DICTIONARIES: Record<SiteLocale, SiteDictionary> = {
  zh: {
    brandName: "Stillwater",
    nav: {
      articles: "专栏",
      ideas: "随笔",
      projects: "造物",
      about: "关于",
      home: "首页",
      search: "站内搜索",
      searchPlaceholder: "站内搜索",
      openMenu: "打开导航菜单",
      switchTheme: "切换主题",
      switchLanguage: "切换语言",
    },
    command: {
      title: "站内搜索",
      description: "站内搜索、页面或命令",
      inputPlaceholder: "搜索文章、造物、指南或命令…",
      empty: "未找到相关结果。",
      coreNav: "核心导航",
      quickPosts: "内容与指南",
      appearance: "外观与主题",
      lightMode: "浅色模式",
      darkMode: "深色模式",
      systemMode: "跟随系统",
      allSearch: "全站搜索",
    },
    home: {
      verse: ["反者道之动，", "弱者道之用。"],
      verseSource: "《道德经》第四十章",
      description: "记录技术的演进、系统的边界，以及对世界运行方式的思考。",
      browseColumns: "浏览专栏",
      readEssays: "阅读随笔",
      featured: "选读",
      readFull: "阅读全文",
      recent: "近作",
      filterAll: "全部",
      filterColumns: "专栏",
      filterEssays: "随笔",
      noRecent: "暂无其他近作。",
      loadMore: "查看更多",
      columnsTitle: "专栏",
      allColumns: "全部专栏",
      craftTitle: "造物",
      postsCount: (n) => `${n} 篇`,
      readingMinutes: (n) => `${n} 分钟`,
    },
    post: {
      columns: "专栏",
      essays: "随笔",
      allColumns: "全部专栏",
      allEssays: "全部随笔",
      collectionLabel: "专栏目录",
      topicLabel: "同主题随笔",
      tocTitle: "本文目录",
      tocShort: "目录",
      articleList: "文章列表",
      copyArticle: "复制文章",
      copyMarkdown: "复制 Markdown",
      viewMarkdown: "查看纯 Markdown",
      readerMode: "分段阅读",
      downloadPdf: "下载 PDF",
      readerModeAi: "分段阅读（AI 友好）",
      previous: "上一篇",
      next: "下一篇",
      unpublished: "未发布",
      readingTimeLabel: (n) => `${n} 分钟阅读`,
      viewsLabel: (n) => `${n} 次阅读`,
      likeAria: "点赞文章",
      likedToast: "感谢喜欢",
      aiSummaryTitle: "AI 摘要",
      aiSummarySubtitle: "主要观点、例子与思路",
      aiSummaryExpand: "展开",
      aiSummaryCollapse: "收起",
      aiSummaryGeneratedBy: (author) => `模型 · ${author}`,
    },
    htmlPost: {
      missingArtifact: "未找到该 HTML 文档的构建产物。",
      back: "返回",
      openStandalone: "独立全屏",
      loading: "正在载入交互画布…",
      standaloneBadge: "HTML 作品",
    },
    ideas: {
      title: "随笔",
      subtitle: (n) => `共 ${n} 篇随笔，按主题翻阅。`,
      allDomains: "全部",
      share: "分享",
      copied: "已复制",
      read: "阅读",
    },
    categories: {
      articlesTitle: "专栏合集",
      articlesDesc: (n) => `${n} 个专栏，按主题梳理工程实践与技术取舍。`,
      ideasTitle: "随笔主题",
      ideasDesc: (n) => `按领域浏览 ${n} 组随笔。`,
      backHome: "返回首页",
      emptyTitle: "专栏筹备中",
      emptyDesc: "当前没有公开专栏。",
      defaultDesc: "查看该专栏下的文章目录与阅读顺序。",
      terrainEntry: "入口",
      terrainLegendElevation: "专栏 · 海拔与文章数成正比",
      terrainLegendPath: "从入口出发的阅读路径",
      terrainLegendHover: "鼠标移过地图会扰动地形",
    },
    readingDock: {
      openAria: "打开目录与系列导航",
      outlineTab: "本文目录",
      seriesTab: "同系列",
      backToTop: "回顶部",
    },
    projects: {
      all: "全部造物",
      inProgress: "开发中",
      guide: "使用指南",
      relatedPosts: "相关文章",
      relatedProducts: "文中提到的工具",
      features: "主要功能",
      back: "返回造物",
      resources: "作品资源",
      chapters: "文档章节",
      docsHome: "GitHub 文档首页",
      onGitHub: "在 GitHub 查看",
      intro: "站内导读",
      tutorial: "上手指南",
      local: "本地预览",
      excerpt: "阅读仓库文档节选",
      chapter: "阅读本章完整文档",
      prev: "上一节",
      next: "下一节",
      desktop: "桌面应用",
      cross: "桌面与 Web",
      development: "开发中 · 已有桌面版",
      descriptions: {
        montree: "在线文档精读与内置轻量浏览器",
        dawnsight: "按字幕回看视频，留下带时间点的笔记",
        autumnflow: "在同一个工作台使用多种编码智能体",
        lexdistill: "用闪卡和针对性练习学日语、英语与韩语",
      },
      title: "造物",
      subtitle: "从日常使用中发现问题，动手做一件工具。",
      docs: "功能与文档",
      download: "下载",
      source: "源码",
    },
    about: {
      eyebrow: "关于本站",
      heading: "Stillwater",
      quote: "人莫鉴于流水，而鉴于止水。",
      quoteSource: "《庄子·德充符》",
      intro1:
        "Stillwater 是一座持续生长的数字花园。这里记下软件工程与人工智能的实践，也收留一些在阅读和生活中浮现、尚未想透的问题。",
      intro2:
        "首页的水滴由一组旋转的向量勾勒而成。它落下，涟漪渐远，曲线又从原点出发。回头再读一篇旧文，也常会看见当初遗漏的细节。",
      whereToStart: "从哪里读起",
      readAndSubscribe: "阅读与订阅",
      howBuilt: "本站如何构建",
    },
    search: {
      post: "文章",
      title: "站内搜索",
      placeholder: "搜索文章、专栏、造物和指南…",
      resultsCount: (n) => `共找到 ${n} 条结果`,
      empty: "试试产品名、章节名或更短的关键词。",
    },
    footer: {
      source: "本站源码",
    },
    notFound: {
      title: "页面未找到",
      desc: "这个坐标暂时没有内容，或许它已经移动到了新的专栏。",
      backHome: "返回首页",
      browseColumns: "浏览专栏",
    },
  },
  en: {
    brandName: "Stillwater",
    nav: {
      articles: "Series",
      ideas: "Essays",
      projects: "Projects",
      about: "About",
      home: "Home",
      search: "Search",
      searchPlaceholder: "Search",
      openMenu: "Open menu",
      switchTheme: "Toggle theme",
      switchLanguage: "Switch language",
    },
    command: {
      title: "Search",
      description: "Search posts, projects, guides or commands",
      inputPlaceholder: "Search posts, projects, guides or commands…",
      empty: "No matching results.",
      coreNav: "Navigation",
      quickPosts: "Quick Jump",
      appearance: "Appearance",
      lightMode: "Light Mode",
      darkMode: "Dark Mode",
      systemMode: "System Default",
      allSearch: "Full Search",
    },
    home: {
      verse: ["Return is the movement of the Way;", "yielding is how it acts."],
      verseSource: "Tao Te Ching, Chapter 40",
      description:
        "Notes on the evolution of engineering, system boundaries, and how the world runs.",
      browseColumns: "Browse Series",
      readEssays: "Read Essays",
      featured: "Featured",
      readFull: "Read article",
      recent: "Recent",
      filterAll: "All",
      filterColumns: "Series",
      filterEssays: "Essays",
      noRecent: "No other recent notes yet.",
      loadMore: "Load more",
      columnsTitle: "Series",
      allColumns: "All series",
      craftTitle: "Projects",
      postsCount: (n) => `${n} posts`,
      readingMinutes: (n) => `${n} min`,
    },
    post: {
      columns: "Series",
      essays: "Essays",
      allColumns: "All Series",
      allEssays: "All Essays",
      collectionLabel: "Series",
      topicLabel: "In This Topic",
      tocTitle: "On This Page",
      tocShort: "Outline",
      articleList: "Series",
      copyArticle: "Copy page",
      copyMarkdown: "Copy Markdown",
      viewMarkdown: "View raw Markdown",
      readerMode: "Reader view",
      downloadPdf: "Download PDF",
      readerModeAi: "Reader view (AI-friendly)",
      previous: "Previous",
      next: "Next",
      unpublished: "Draft",
      readingTimeLabel: (n) => `${n} min read`,
      viewsLabel: (n) => `${n} views`,
      likeAria: "Like this post",
      likedToast: "Thanks for reading",
      aiSummaryTitle: "AI Brief",
      aiSummarySubtitle: "Key ideas, examples and reasoning",
      aiSummaryExpand: "Read",
      aiSummaryCollapse: "Collapse",
      aiSummaryGeneratedBy: (author) => `Model · ${author}`,
    },
    htmlPost: {
      missingArtifact: "Built HTML artifact was not found.",
      back: "Back",
      openStandalone: "Full screen",
      loading: "Loading interactive page…",
      standaloneBadge: "HTML",
    },
    ideas: {
      title: "Essays",
      subtitle: (n) => `${n} standalone essays, grouped by topic.`,
      allDomains: "All",
      share: "Share",
      copied: "Copied",
      read: "Read",
    },
    categories: {
      articlesTitle: "Series",
      articlesDesc: (n) =>
        `${n} structured series on software engineering and architectural tradeoffs.`,
      ideasTitle: "Essay Topics",
      ideasDesc: (n) => `Browse essays across ${n} topics.`,
      backHome: "Back home",
      emptyTitle: "Coming soon",
      emptyDesc: "No public series available yet.",
      defaultDesc: "Explore chapters and reading order in this series.",
      terrainEntry: "Start",
      terrainLegendElevation: "Series · elevation scales with post count",
      terrainLegendPath: "Reading trails from start",
      terrainLegendHover: "Move pointer to ripple terrain",
    },
    readingDock: {
      openAria: "Open outline and series navigation",
      outlineTab: "Outline",
      seriesTab: "Series",
      backToTop: "Top",
    },
    projects: {
      all: "All projects",
      inProgress: "In development",
      guide: "User guides",
      relatedPosts: "Related reading",
      relatedProducts: "Tools in this article",
      features: "Features",
      back: "Back to projects",
      resources: "Resources",
      chapters: "Chapters",
      docsHome: "Docs on GitHub",
      onGitHub: "View on GitHub",
      intro: "Overview",
      tutorial: "Getting started",
      local: "Local preview",
      excerpt: "Read excerpt",
      chapter: "Read full chapter",
      prev: "Previous",
      next: "Next",
      desktop: "Desktop",
      cross: "Desktop and web",
      development: "In development · Desktop available",
      descriptions: {
        montree: "Read and annotate online docs with a built-in browser.",
        dawnsight: "Jump to a line of dialogue and save timestamped notes.",
        autumnflow: "Work with multiple coding agents in one workspace.",
        lexdistill:
          "Study Japanese, English and Korean with flashcards and targeted practice.",
      },
      title: "Projects",
      subtitle: "Small tools built from real friction in everyday work.",
      docs: "Guide & Docs",
      download: "Download",
      source: "Source",
    },
    about: {
      eyebrow: "About",
      heading: "Stillwater",
      quote:
        "None can mirror themselves in running water; only in still water.",
      quoteSource: "Zhuangzi · De Chong Fu",
      intro1:
        "Stillwater is a living digital garden for software engineering, AI systems, and questions surfaced through reading and daily craft.",
      intro2:
        "The droplet on the homepage is traced by rotating epicycles—falling, rippling outward, and returning to the origin. Re-reading an old note often reveals details missed the first time.",
      whereToStart: "Where to Start",
      readAndSubscribe: "Reading & Feeds",
      howBuilt: "How This Site Is Built",
    },
    search: {
      post: "Post",
      title: "Search",
      placeholder: "Search posts, series, projects and guides…",
      resultsCount: (n) => `${n} matching results`,
      empty: "Try a product name or a shorter keyword.",
    },
    footer: {
      source: "Source",
    },
    notFound: {
      title: "Page Not Found",
      desc: "Nothing sits at these coordinates yet—it may have moved to another series.",
      backHome: "Back Home",
      browseColumns: "Browse Series",
    },
  },
  ja: {
    brandName: "Stillwater",
    nav: {
      articles: "連載",
      ideas: "エッセイ",
      projects: "ツール",
      about: "概要",
      home: "ホーム",
      search: "サイト内検索",
      searchPlaceholder: "サイト内検索",
      openMenu: "メニューを開く",
      switchTheme: "テーマ切替",
      switchLanguage: "言語切替",
    },
    command: {
      title: "サイト内検索",
      description: "記事・ツール・ガイド・コマンドを検索",
      inputPlaceholder: "キーワードを入力して検索...",
      empty: "一致する結果はありません。",
      coreNav: "ナビゲーション",
      quickPosts: "記事とガイド",
      appearance: "外観・テーマ",
      lightMode: "ライトモード",
      darkMode: "ダークモード",
      systemMode: "システム設定に従う",
      allSearch: "詳細検索",
    },
    home: {
      verse: ["反は道の動、", "弱は道の用。"],
      verseSource: "『老子』第四十章",
      description:
        "技術の進化、システムの境界、そして世界が動く仕組みについての記録。",
      browseColumns: "連載を読む",
      readEssays: "エッセイを読む",
      featured: "選読",
      readFull: "全文を読む",
      recent: "最近の記録",
      filterAll: "すべて",
      filterColumns: "連載",
      filterEssays: "エッセイ",
      noRecent: "その他の記事はまだありません。",
      loadMore: "もっと見る",
      columnsTitle: "連載",
      allColumns: "すべての連載",
      craftTitle: "ツール",
      postsCount: (n) => `${n} 記事`,
      readingMinutes: (n) => `約 ${n} 分`,
    },
    post: {
      columns: "連載",
      essays: "エッセイ",
      allColumns: "すべての連載",
      allEssays: "すべてのエッセイ",
      collectionLabel: "連載一覧",
      topicLabel: "同じテーマ",
      tocTitle: "目次",
      tocShort: "目次",
      articleList: "記事一覧",
      copyArticle: "記事をコピー",
      copyMarkdown: "Markdown をコピー",
      viewMarkdown: "生 Markdown を開く",
      readerMode: "リーダー表示",
      downloadPdf: "PDF をダウンロード",
      readerModeAi: "リーダー表示（AI 向け）",
      previous: "前の記事",
      next: "次の記事",
      unpublished: "下書き",
      readingTimeLabel: (n) => `読了目安 ${n} 分`,
      viewsLabel: (n) => `${n} 回閲覧`,
      likeAria: "この記事にいいね",
      likedToast: "お読みいただきありがとうございます",
      aiSummaryTitle: "AI 要約",
      aiSummarySubtitle: "主な論点と具体例、考え方",
      aiSummaryExpand: "開く",
      aiSummaryCollapse: "閉じる",
      aiSummaryGeneratedBy: (author) => `モデル · ${author}`,
    },
    htmlPost: {
      missingArtifact: "HTML ビルド成果物が見つかりませんでした。",
      back: "戻る",
      openStandalone: "全画面で開く",
      loading: "インタラクティブページを読み込み中…",
      standaloneBadge: "HTML",
    },
    ideas: {
      title: "エッセイ",
      subtitle: (n) => `全 ${n} 篇のエッセイをテーマ別に読む。`,
      allDomains: "すべて",
      share: "共有",
      copied: "コピー済",
      read: "読む",
    },
    categories: {
      articlesTitle: "連載一覧",
      articlesDesc: (n) =>
        `${n} つの連載でソフトウェア設計と技術的トレードオフを整理。`,
      ideasTitle: "エッセイテーマ",
      ideasDesc: (n) => `${n} つのテーマからエッセイを探す。`,
      backHome: "ホームへ戻る",
      emptyTitle: "準備中",
      emptyDesc: "公開中の連載はまだありません。",
      defaultDesc: "この連載の記事一覧と読む順番を見る。",
      terrainEntry: "入口",
      terrainLegendElevation: "連載・標高は記事数に比例",
      terrainLegendPath: "入口からの読書ルート",
      terrainLegendHover: "ポインタを動かすと地形が揺らぎます",
    },
    readingDock: {
      openAria: "目次と連載一覧を開く",
      outlineTab: "目次",
      seriesTab: "連載一覧",
      backToTop: "先頭へ",
    },
    projects: {
      all: "すべてのツール",
      inProgress: "開発中",
      guide: "使い方",
      relatedPosts: "関連記事",
      relatedProducts: "記事で紹介したツール",
      features: "主な機能",
      back: "ツール一覧へ",
      resources: "関連リンク",
      chapters: "目次",
      docsHome: "GitHub のドキュメント",
      onGitHub: "GitHub で見る",
      intro: "概要",
      tutorial: "はじめに",
      local: "ローカルプレビュー",
      excerpt: "抜粋を読む",
      chapter: "章の全文を読む",
      prev: "前へ",
      next: "次へ",
      desktop: "デスクトップ",
      cross: "デスクトップと Web",
      development: "開発中 · デスクトップ版あり",
      descriptions: {
        montree: "内蔵ブラウザーでオンライン文書を読み、注釈を付ける",
        dawnsight: "字幕から映像を見返し、時刻付きのメモを残す",
        autumnflow: "複数のコーディングエージェントを一か所で使う",
        lexdistill: "単語カードと個別練習で日本語・英語・韓国語を学ぶ",
      },
      title: "ツール",
      subtitle: "日々の違和感から生まれた小さなソフトウェア。",
      docs: "ガイドとドキュメント",
      download: "ダウンロード",
      source: "ソース",
    },
    about: {
      eyebrow: "このサイトについて",
      heading: "Stillwater",
      quote: "人、流水に鑑みる莫くして、止水に鑑みる。",
      quoteSource: "『荘子・徳充符』",
      intro1:
        "Stillwater はソフトウェア工学と AI システムの実践、そして読書や日常から浮かぶ問いを静かに蓄えるデジタルガーデンです。",
      intro2:
        "トップページの水滴は回転するフーリエ周転円で描かれています。古い記事を読み返すと、当時見落としていた細部に気づくことがあります。",
      whereToStart: "どこから読むか",
      readAndSubscribe: "購読とフィード",
      howBuilt: "サイトの構成",
    },
    search: {
      post: "記事",
      title: "サイト内検索",
      placeholder: "記事・連載・ツール・ガイドを検索…",
      resultsCount: (n) => `${n} 件の結果`,
      empty: "別のキーワードをお試しください。",
    },
    footer: {
      source: "ソースコード",
    },
    notFound: {
      title: "ページが見つかりません",
      desc: "この座標には記事がありません。別の連載へ移動した可能性があります。",
      backHome: "ホームへ戻る",
      browseColumns: "連載を見る",
    },
  },
  ko: {
    brandName: "Stillwater",
    nav: {
      articles: "시리즈",
      ideas: "에세이",
      projects: "프로젝트",
      about: "소개",
      home: "홈",
      search: "사이트 검색",
      searchPlaceholder: "사이트 검색",
      openMenu: "메뉴 열기",
      switchTheme: "테마 전환",
      switchLanguage: "언어 전환",
    },
    command: {
      title: "사이트 검색",
      description: "글, 프로젝트, 가이드 또는 명령 검색",
      inputPlaceholder: "키워드를 입력해 검색하세요...",
      empty: "일치하는 결과가 없습니다.",
      coreNav: "탐색",
      quickPosts: "글과 가이드",
      appearance: "테마 설정",
      lightMode: "라이트 모드",
      darkMode: "다크 모드",
      systemMode: "시스템 설정 따르기",
      allSearch: "전체 검색",
    },
    home: {
      verse: ["되돌아감이 도의 움직임이요,", "부드러움이 도의 쓰임이다."],
      verseSource: "『도덕경』 제40장",
      description:
        "기술의 진화, 시스템의 경계, 그리고 세상이 작동하는 방식에 대한 기록.",
      browseColumns: "시리즈 보기",
      readEssays: "에세이 읽기",
      featured: "추천 글",
      readFull: "전문 읽기",
      recent: "최근 글",
      filterAll: "전체",
      filterColumns: "시리즈",
      filterEssays: "에세이",
      noRecent: "아직 다른 최근 글이 없습니다.",
      loadMore: "더 보기",
      columnsTitle: "시리즈",
      allColumns: "전체 시리즈",
      craftTitle: "프로젝트",
      postsCount: (n) => `${n}편`,
      readingMinutes: (n) => `${n}분`,
    },
    post: {
      columns: "시리즈",
      essays: "에세이",
      allColumns: "전체 시리즈",
      allEssays: "전체 에세이",
      collectionLabel: "시리즈 목록",
      topicLabel: "같은 주제",
      tocTitle: "목차",
      tocShort: "목차",
      articleList: "글 목록",
      copyArticle: "글 복사",
      copyMarkdown: "Markdown 복사",
      viewMarkdown: "원본 Markdown 보기",
      readerMode: "읽기 모드",
      downloadPdf: "PDF 다운로드",
      readerModeAi: "읽기 모드 (AI 친화)",
      previous: "이전 글",
      next: "다음 글",
      unpublished: "초안",
      readingTimeLabel: (n) => `${n}분 읽기`,
      viewsLabel: (n) => `조회 ${n}`,
      likeAria: "이 글 좋아요",
      likedToast: "읽어주셔서 감사합니다",
      aiSummaryTitle: "AI 요약",
      aiSummarySubtitle: "주요 관점과 사례, 그 근거",
      aiSummaryExpand: "열기",
      aiSummaryCollapse: "접기",
      aiSummaryGeneratedBy: (author) => `모델 · ${author}`,
    },
    htmlPost: {
      missingArtifact: "HTML 빌드 결과물을 찾을 수 없습니다.",
      back: "돌아가기",
      openStandalone: "전체 화면",
      loading: "인터랙티브 페이지 불러오는 중…",
      standaloneBadge: "HTML",
    },
    ideas: {
      title: "에세이",
      subtitle: (n) => `총 ${n}편의 에세이를 주제별로 살펴보세요.`,
      allDomains: "전체",
      share: "공유",
      copied: "복사됨",
      read: "읽기",
    },
    categories: {
      articlesTitle: "시리즈 모음",
      articlesDesc: (n) =>
        `${n}개의 연재로 소프트웨어 엔지니어링과 설계 트레이드오프를 정리합니다.`,
      ideasTitle: "에세이 주제",
      ideasDesc: (n) => `${n}개 주제로 에세이를 탐색합니다.`,
      backHome: "홈으로",
      emptyTitle: "준비 중",
      emptyDesc: "공개된 시리즈가 아직 없습니다.",
      defaultDesc: "이 시리즈의 목차와 읽기 순서를 확인합니다.",
      terrainEntry: "입구",
      terrainLegendElevation: "시리즈 · 고도는 글 수에 비례",
      terrainLegendPath: "입구에서 이어지는 읽기 경로",
      terrainLegendHover: "포인터를 움직이면 지형이 일렁입니다",
    },
    readingDock: {
      openAria: "목차 및 시리즈 열기",
      outlineTab: "목차",
      seriesTab: "시리즈",
      backToTop: "맨 위로",
    },
    projects: {
      all: "모든 프로젝트",
      inProgress: "개발 중",
      guide: "사용 가이드",
      relatedPosts: "관련 글",
      relatedProducts: "글에서 소개한 도구",
      features: "주요 기능",
      back: "프로젝트 목록으로",
      resources: "관련 링크",
      chapters: "목차",
      docsHome: "GitHub 문서",
      onGitHub: "GitHub에서 보기",
      intro: "개요",
      tutorial: "시작하기",
      local: "로컬 미리보기",
      excerpt: "발췌문 읽기",
      chapter: "전체 내용 읽기",
      prev: "이전",
      next: "다음",
      desktop: "데스크톱",
      cross: "데스크톱 및 웹",
      development: "개발 중 · 데스크톱 버전 제공",
      descriptions: {
        montree: "내장 브라우저로 온라인 문서를 읽고 주석을 남겨요.",
        dawnsight: "자막으로 영상을 찾아보고 시간과 함께 메모해요.",
        autumnflow: "여러 코딩 에이전트를 한 작업 공간에서 사용해요.",
        lexdistill:
          "플래시 카드와 맞춤 연습으로 일본어, 영어, 한국어를 배워요.",
      },
      title: "프로젝트",
      subtitle: "일상의 불편함에서 출발해 직접 만든 도구들.",
      docs: "가이드 및 문서",
      download: "다운로드",
      source: "소스 코드",
    },
    about: {
      eyebrow: "사이트 소개",
      heading: "Stillwater",
      quote: "사람은 흐르는 물이 아니라 고요히 멈춘 물에 자신을 비춘다.",
      quoteSource: "『장자·덕충부』",
      intro1:
        "Stillwater는 소프트웨어 엔지니어링과 AI 시스템 실천, 그리고 독서와 일상에서 떠오른 질문들을 기록하는 디지털 가든입니다.",
      intro2:
        "첫 화면의 물방울은 회전하는 푸리에 주전원으로 그려집니다. 예전 글을 다시 읽다 보면 처음엔 놓쳤던 결이 보이곤 합니다.",
      whereToStart: "어디서부터 읽을까",
      readAndSubscribe: "구독과 피드",
      howBuilt: "사이트 아키텍처",
    },
    search: {
      post: "글",
      title: "사이트 검색",
      placeholder: "글, 연재, 프로젝트, 가이드 검색…",
      resultsCount: (n) => `총 ${n}개의 결과`,
      empty: "다른 키워드로 검색해 보세요.",
    },
    footer: {
      source: "소스 코드",
    },
    notFound: {
      title: "페이지를 찾을 수 없습니다",
      desc: "이 좌표에는 아직 글이 없습니다. 다른 시리즈로 이동했을 수 있습니다.",
      backHome: "홈으로 돌아가기",
      browseColumns: "시리즈 둘러보기",
    },
  },
};

const STORAGE_KEY = "stillwater-locale";

function isValidLocale(value: string | null | undefined): value is SiteLocale {
  return value === "zh" || value === "en" || value === "ja" || value === "ko";
}

function detectBrowserLocale(): SiteLocale {
  if (typeof navigator === "undefined") return "zh";
  const lang = (navigator.language || "").toLowerCase();
  if (lang.startsWith("ja")) return "ja";
  if (lang.startsWith("ko")) return "ko";
  if (lang.startsWith("en")) return "en";
  return "zh";
}

function getBcp47(locale: SiteLocale): string {
  return SITE_LOCALES.find((item) => item.code === locale)?.bcp47 ?? "zh-CN";
}

interface SiteLocaleContextValue {
  locale: SiteLocale;
  bcp47: string;
  setLocale: (next: SiteLocale) => void;
  t: SiteDictionary;
}

const SiteLocaleContext = createContext<SiteLocaleContextValue>({
  locale: "zh",
  bcp47: "zh-CN",
  setLocale: () => {},
  t: DICTIONARIES.zh,
});

export function SiteLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SiteLocale>("zh");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const next = isValidLocale(stored) ? stored : detectBrowserLocale();
      setLocaleState(next);
      document.documentElement.lang = getBcp47(next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLocale = useCallback((next: SiteLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = getBcp47(next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const bcp47 = getBcp47(locale);
  const value = useMemo<SiteLocaleContextValue>(
    () => ({
      locale,
      bcp47,
      setLocale,
      t: DICTIONARIES[locale],
    }),
    [locale, bcp47, setLocale],
  );

  return (
    <SiteLocaleContext.Provider value={value}>
      <LocaleProvider locale={bcp47}>{children}</LocaleProvider>
    </SiteLocaleContext.Provider>
  );
}

export function useSiteLocale() {
  return useContext(SiteLocaleContext);
}

export function formatLocalizedDate(
  dateString: string | undefined,
  bcp47: string,
  fallback: string,
): string {
  if (!dateString) return fallback;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString.slice(0, 10);
  try {
    return new Intl.DateTimeFormat(bcp47, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return dateString.slice(0, 10);
  }
}
