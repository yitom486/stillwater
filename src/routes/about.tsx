import { createFileRoute } from "@tanstack/react-router";
import { ContactSection } from "@/components/public/about/contact-section";
import { DataFlowVisual } from "@/components/public/about/data-flow";
import { FeatureSection } from "@/components/public/about/feature-section";
import { HeroSection } from "@/components/public/about/hero-section";
import { TechStackSection } from "@/components/public/about/tech-stack";
import { siteConfig } from "@/config/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: `关于 | ${siteConfig.name}` },
      {
        name: "description",
        content:
          "关于 Stillwater：基于 TanStack Start、Hono v5、Base UI 与 Cloudflare Workers 的零服务器数字花园。",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <HeroSection />
        <FeatureSection />
        <DataFlowVisual />
        <TechStackSection />
        <ContactSection />
      </div>
    </div>
  );
}
