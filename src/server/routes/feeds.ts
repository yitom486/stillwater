import { toPortableMarkdown } from "@/lib/markdown/export";
import { stripLeadingMarkdownHeading } from "@/lib/markdown/leading-heading";
import { loadPostBody } from "@/lib/post-body";
import { Hono } from "hono";
import { getAllPublishedPosts, getCategories } from "@/lib/content";
import { PRODUCTS } from "@/config/products";
import { siteConfig } from "@/config/site";
import type { WorkerEnv } from "../types";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function getSiteUrl(env?: WorkerEnv): string {
  return (env?.SITE_URL || siteConfig.url).replace(/\/$/, "");
}

export const feedRoutes = new Hono<{ Bindings: WorkerEnv }>()
  .get("/rss.xml", (c) => {
    const baseUrl = getSiteUrl(c.env);
    const posts = getAllPublishedPosts();
    const items = posts
      .map((post) => {
        const link = `${baseUrl}/posts/${post.postType}/${post.slug}`;
        const pubDate = post.publishedAt
          ? new Date(post.publishedAt).toUTCString()
          : new Date().toUTCString();
        return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(post.excerpt)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

    return c.body(xml, 200, {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/sitemap.xml", (c) => {
    const baseUrl = getSiteUrl(c.env);
    const posts = getAllPublishedPosts();
    const articleCategories = getCategories("articles");
    const ideaCategories = getCategories("ideas");

    const urls: Array<{ loc: string; lastmod?: string }> = [
      { loc: `${baseUrl}/` },
      { loc: `${baseUrl}/posts/articles/categories` },
      { loc: `${baseUrl}/posts/ideas/categories` },
      { loc: `${baseUrl}/search` },
      { loc: `${baseUrl}/about` },
      { loc: `${baseUrl}/projects` },
      ...PRODUCTS.map((product) => ({
        loc: `${baseUrl}/projects/${product.slug}`,
      })),
      ...articleCategories.map((cat) => ({
        loc: `${baseUrl}/posts/articles/categories/${cat.slug}`,
      })),
      ...ideaCategories.map((cat) => ({
        loc: `${baseUrl}/posts/ideas/categories/${cat.slug}`,
      })),
      ...posts.map((post) => ({
        loc: `${baseUrl}/posts/${post.postType}/${post.slug}`,
        lastmod: post.publishedAt ?? undefined,
      })),
    ];

    const body = urls
      .map((item) => {
        const lastmod = item.lastmod
          ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>`
          : "";
        return `  <url>\n    <loc>${escapeXml(item.loc)}</loc>${lastmod}\n  </url>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;

    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/llms.txt", (c) => {
    const baseUrl = getSiteUrl(c.env);
    const posts = getAllPublishedPosts();

    const lines = [
      `# ${siteConfig.name}`,
      "",
      `> ${siteConfig.description}`,
      "",
      "## Posts",
      ...posts.map(
        (post) =>
          `- [${post.title}](${baseUrl}/posts/${post.postType}/${post.slug}.md): ${post.excerpt || post.title}`,
      ),
      "",
      `Full export: ${baseUrl}/llms-full.txt`,
    ];

    return c.text(lines.join("\n"), 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  })
  .get("/llms-full.txt", async (c) => {
    const baseUrl = getSiteUrl(c.env);
    const posts = getAllPublishedPosts();

    const sections = await Promise.all(posts.map(async (post) => {
      const { rawContent } = await loadPostBody(post.slug);
      const body = post.usesMdxModule ? toPortableMarkdown(rawContent) : rawContent;
      return `# ${post.title}\n\nURL: ${baseUrl}/posts/${post.postType}/${post.slug}\n\n${stripLeadingMarkdownHeading(body)}`;
    }));

    return c.text(sections.join("\n\n---\n\n"), 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    });
  });
