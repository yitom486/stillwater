import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", open: false }, logLevel: "error" });
try {
  const base = server.resolvedUrls.local[0];
  async function request(path, status = 200, accept = "text/html") {
    const response = await fetch(new URL(path, base), {
      headers: { accept }, redirect: "manual",
    });
    assert.equal(response.status, status, path);
    return response;
  }
  const homepage = await (await request("/")).text();
  assert.ok(!homepage.includes("rawContent"));
  const resume = await request("/resume", 302);
  assert.equal(resume.headers.get("location"), "/about");
  for (const path of ["/rss.xml", "/llms.txt", "/llms-full.txt", "/about", "/search"]) {
    await (await request(path)).text();
  }
  const sitemap = await (await request("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .filter((path) => /^\/posts\/(articles|ideas)\/(?!categories$)[^/]+$/.test(path));
  assert.equal(urls.length, readdirSync("src/content-generated/bodies").length);
  const media = new Set(existsSync("public/content-media") ? readdirSync("public/content-media", { withFileTypes: true })
    .filter((file) => file.isFile()).map((file) => "/content-media/" + file.name) : []);
  for (const path of urls) {
    const html = await (await request(path)).text();
    assert.ok(html.includes('rel="canonical"') && html.includes(path), path);
    assert.match(html, /property="og:image" content="https?:\/\//);
    assert.match(html, /name="twitter:card"/);
    for (const match of html.matchAll(/\/content-media\/[\w.-]+/g)) media.add(match[0]);
    const md = await (await request(path + ".md")).text();
    assert.ok(md.startsWith("# "), path);
    assert.equal(await (await request(path + "/raw")).text(), md);
    assert.equal(await (await request(path, 200, "text/markdown")).text(), md);
  }
  for (const path of media) {
    const response = await request(path, 200, "image/*");
    if (/\.(svg|png|jpe?g|webp|avif|gif)$/i.test(path)) {
      assert.match(response.headers.get("content-type") ?? "", /^image\//);
    }
    await response.arrayBuffer();
  }
  await request("/posts/ideas/__missing__.md", 404);
  console.log(`Verified ${urls.length} public posts, ${media.size} media assets, Markdown exports, feeds and legacy redirect`);
} finally {
  await server.close();
}
