import { createFileRoute } from "@tanstack/react-router";
import { BentoShowcase } from "@/components/public/home/bento-showcase";
import { ConnectSection } from "@/components/public/home/connect-section";
import { HeroSection } from "@/components/public/home/hero-section";
import { ReadingShelf } from "@/components/public/home/reading-shelf";
import {
  getAllPublishedPosts,
  getCategories,
  getPostsByType,
} from "@/lib/content";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const allPosts = getAllPublishedPosts();
  const articleCategories = getCategories("articles");
  const ideaCategories = getCategories("ideas");
  const allTopics = [...articleCategories, ...ideaCategories].filter(
    (c) => c.postCount > 0,
  );
  const ideas = getPostsByType("ideas");

  // 精选大卡片：优先挑有封面且互动/最新的深度文章
  const leadPost =
    allPosts.find((p) => p.enableJsx && p.coverMedia) ??
    allPosts.find((p) => p.coverMedia) ??
    allPosts[0];

  const shelfPosts = allPosts.filter((p) => p.id !== leadPost?.id);

  return (
    <div className="flex min-h-screen flex-col">
      <HeroSection topics={allTopics} totalPosts={allPosts.length} />

      <div className="mx-auto w-full max-w-6xl space-y-20 px-5 pb-12 sm:px-8 md:space-y-24">
        <BentoShowcase
          leadPost={leadPost}
          recentIdeas={ideas}
          categories={articleCategories}
        />

        <ReadingShelf posts={shelfPosts} />

        <ConnectSection />
      </div>
    </div>
  );
}
