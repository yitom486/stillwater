import { Hono } from "hono";
import { getPostBySlug, isPostType } from "@/lib/content";
import type { WorkerEnv } from "../types";

function renderMarkdownExport(title: string, excerpt: string, rawContent: string): string {
  const header = excerpt ? `# ${title}\n\n> ${excerpt}\n\n` : `# ${title}\n\n`;
  return `${header}${rawContent.trim()}\n`;
}

export const rawPostRoutes = new Hono<{ Bindings: WorkerEnv }>()
  .get("/posts/articles", (c) => {
    return c.redirect("/posts/articles/categories", 308);
  })
  .get("/posts/:postType/:slug/raw", (c) => {
    const postType = c.req.param("postType");
    const slug = c.req.param("slug");
    if (!isPostType(postType)) return c.notFound();
    const post = getPostBySlug(postType, slug);
    if (!post) return c.notFound();

    return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/posts/:postType/:slug/read", (c) => {
    const postType = c.req.param("postType");
    const slug = c.req.param("slug");
    if (!isPostType(postType)) return c.notFound();
    const post = getPostBySlug(postType, slug);
    if (!post) return c.notFound();

    return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/posts/:postType/:slug/read/:part", (c) => {
    const postType = c.req.param("postType");
    const slug = c.req.param("slug");
    if (!isPostType(postType)) return c.notFound();
    const post = getPostBySlug(postType, slug);
    if (!post) return c.notFound();

    return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/posts/:postType/:slug/txt", (c) => {
    const postType = c.req.param("postType");
    const slug = c.req.param("slug");
    if (!isPostType(postType)) return c.notFound();
    const post = getPostBySlug(postType, slug);
    if (!post) return c.notFound();

    return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/posts/:postType/:slugParam", async (c, next) => {
    const postType = c.req.param("postType");
    const slugParam = c.req.param("slugParam");

    if (!isPostType(postType)) {
      return next();
    }

    if (slugParam.endsWith(".md") || slugParam.endsWith(".txt")) {
      const isTxt = slugParam.endsWith(".txt");
      const slug = slugParam.slice(0, isTxt ? -4 : -3);
      const post = getPostBySlug(postType, slug);
      if (!post) return c.notFound();

      return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
        "Content-Type": isTxt
          ? "text/plain; charset=utf-8"
          : "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }

    const accept = c.req.header("accept") ?? "";
    if (
      (accept.includes("text/markdown") || accept.includes("text/plain")) &&
      !accept.includes("text/html")
    ) {
      const post = getPostBySlug(postType, slugParam);
      if (!post) return c.notFound();
      const contentType = accept.includes("text/markdown")
        ? "text/markdown; charset=utf-8"
        : "text/plain; charset=utf-8";
      return c.text(renderMarkdownExport(post.title, post.excerpt, post.rawContent), 200, {
        "Content-Type": contentType,
        "Vary": "Accept",
      });
    }

    return next();
  });
