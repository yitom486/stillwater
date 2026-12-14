import { Home, BookOpen, Info, Lightbulb, Rocket } from "lucide-react";
import type React from "react";

export type MenuItem = {
  title: string;
  link: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  items?: MenuItem[];
};

export const MenuArray: MenuItem[] = [
  {
    title: "首页",
    link: "/",
    icon: Home,
    description: "返回首页",
  },
  {
    title: "专栏",
    link: "/posts/articles/categories",
    icon: BookOpen,
    description: "体系化深度思考与工程实践专题",
  },
  {
    title: "随笔",
    link: "/posts/ideas",
    icon: Lightbulb,
    description: "独立成篇的阅读札记与思考",
  },
  {
    title: "造物",
    link: "/projects",
    icon: Rocket,
    description: "开源工具与实验作品",
  },
  {
    title: "关于",
    link: "/about",
    icon: Info,
    description: "关于本站的理念与技术架构",
  },
];
