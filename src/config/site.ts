const verse = ["反者道之动，", "弱者道之用。"] as const;

export const siteConfig = {
  name: "Stillwater",
  verse,
  title: verse.join(""),
  description: "记录技术的演进、系统的边界，以及对世界运行方式的思考。",
  url: "https://ty1547.com",
  ogImage: "/images/garden-hero.jpg",
  source: "https://github.com/yitom486/stillwater",
} as const;
