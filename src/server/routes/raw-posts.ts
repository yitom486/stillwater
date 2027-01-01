import { Hono } from "hono";
import { getPostBySlug, isPostType } from "@/lib/content";
import { toPortableMarkdown } from "@/lib/markdown/export";
import { stripLeadingMarkdownHeading } from "@/lib/markdown/leading-heading";
import { loadPostSource } from "@/lib/post-source";
import type { WorkerEnv } from "../types";

export const rawPostRoutes = new Hono<{ Bindings: WorkerEnv }>()
  .get("/resume", (c) => c.redirect("/about", 302))
  .get("/posts/articles", (c) => c.redirect("/posts/articles/categories", 308))
  .get("/posts/:postType/:slug/:format?/:part?", async (c, next) => {
    const { postType, slug, format, part } = c.req.param();
    if (!isPostType(postType) || (part && format !== "read")) return next();

    const accept = c.req.header("accept") ?? "";
    const suffix = !format && /\.(md|txt)$/.exec(slug);
    const kind = format ?? (suffix ? suffix[1] : undefined);
    const negotiated = !kind && !accept.includes("text/html") &&
      (accept.includes("text/markdown") || accept.includes("text/plain"));
    if (!negotiated && !["md", "txt", "raw", "read"].includes(kind ?? "")) return next();

    const post = getPostBySlug(postType, suffix ? slug.slice(0, -suffix[0].length) : slug);
    if (!post) return c.notFound();
    const { rawContent } = await loadPostSource(post.slug);
    const body = stripLeadingMarkdownHeading(
      post.usesMdxModule ? toPortableMarkdown(rawContent) : rawContent,
    );
    const header = post.excerpt ? `# ${post.title}\n\n> ${post.excerpt}\n\n` : `# ${post.title}\n\n`;
    const markdown = negotiated ? accept.includes("text/markdown") : kind === "md" || kind === "raw";
    return c.text(`${header}${body.trim()}\n`, 200, {
      "Content-Type": markdown ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Vary": "Accept",
    });
  });
