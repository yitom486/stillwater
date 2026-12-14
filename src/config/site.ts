export const siteConfig = {
  name: "Stillwater",
  title: "代码之外，思考之中",
  description:
    "记录技术思考，构建更好的数字花园。这里有深度的工程探讨与深夜的灵感瞬间。",
  url: "https://ty1547.com",
  ogImage: "/images/garden-hero.jpg",
  links: {
    github: "https://github.com/sumanin5",
    twitter: "https://twitter.com/yourusername",
    email: "mailto:contact@ty1547.com",
  },
  emails: [
    {
      label: "工作事务",
      address: "contact@ty1547.com",
    },
    {
      label: "代码交流",
      address: "dev@ty1547.com",
    },
  ],
  author: {
    name: "Tomy",
    email: "contact@ty1547.com",
    github: "https://github.com/sumanin5",
  },
} as const;

export type SiteConfig = typeof siteConfig;
