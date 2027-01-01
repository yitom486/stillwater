import { toPortableMarkdown } from "@/lib/markdown/export";
import { stripLeadingMarkdownHeading } from "@/lib/markdown/leading-heading";
import { loadPostSource } from "@/lib/post-source";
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

const FEED_CACHE_CONTROL = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

const rssMemo = new Map<string, string>();
const sitemapMemo = new Map<string, string>();
const llmsMemo = new Map<string, string>();
const llmsFullMemo = new Map<string, string>();

export const feedRoutes = new Hono<{ Bindings: WorkerEnv }>()
  .get("/rss.xml", (c) => {
    const baseUrl = getSiteUrl(c.env);
    let xml = rssMemo.get(baseUrl);
    if (xml === undefined) {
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

      xml = `<?xml version="1.0" encoding="UTF-8"?>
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
      rssMemo.set(baseUrl, xml);
    }

    return c.body(xml, 200, {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": FEED_CACHE_CONTROL,
    });
  })
  .get("/sitemap.xml", (c) => {
    const baseUrl = getSiteUrl(c.env);
    let xml = sitemapMemo.get(baseUrl);
    if (xml === undefined) {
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

      xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
      sitemapMemo.set(baseUrl, xml);
    }

    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": FEED_CACHE_CONTROL,
    });
  })
  .get("/llms.txt", (c) => {
    const baseUrl = getSiteUrl(c.env);
    let text = llmsMemo.get(baseUrl);
    if (text === undefined) {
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
      text = lines.join("\n");
      llmsMemo.set(baseUrl, text);
    }

    return c.text(text, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": FEED_CACHE_CONTROL,
    });
  })
  .get("/llms-full.txt", async (c) => {
    const baseUrl = getSiteUrl(c.env);
    let text = llmsFullMemo.get(baseUrl);
    if (text === undefined) {
      const posts = getAllPublishedPosts();
      const sections = await Promise.all(
        posts.map(async (post) => {
          const { rawContent } = await loadPostSource(post.slug);
          const body = post.usesMdxModule ? toPortableMarkdown(rawContent) : rawContent;
          return `# ${post.title}\n\nURL: ${baseUrl}/posts/${post.postType}/${post.slug}\n\n${stripLeadingMarkdownHeading(body)}`;
        }),
      );
      text = sections.join("\n\n---\n\n");
      llmsFullMemo.set(baseUrl, text);
    }

    return c.text(text, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": FEED_CACHE_CONTROL,
    });
  });
