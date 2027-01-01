import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  const index = JSON.parse(readFileSync("src/content-generated/guide-search.json", "utf8"));
  const projects = new Set();
  for (const [key, guide] of Object.entries(index)) {
    const [project, chapter] = key.split("/");
    projects.add(project);
    assert.ok(guide.text.trim(), key);
    const chapterPage = await (await request(`/projects/${project}?doc=${chapter}`)).text();
    assert.ok(chapterPage.includes('id="guide"') && chapterPage.includes("markdown-body"), key);
  }
  for (const project of projects) {
    const path = "/projects/" + project;
    assert.ok(homepage.includes(`href="${path}"`), path);
    const result = await (await request("/search?search=" + encodeURIComponent(project))).text();
    assert.ok(result.includes(`href="${path}"`) && result.includes(`href="${path}?doc=`), project);
    await (await request("/images/projects/" + project + ".png", 200, "image/png")).arrayBuffer();
  }
  console.log(`Verified ${projects.size} project searches and ${Object.keys(index).length} guide routes`);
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
  const { CONTENT_POSTS } = await import("../src/content-generated/data.ts");
  const posts = new Map(CONTENT_POSTS.map(p => [p.slug, p]));
  const pdfs = new Set();
  for (const path of urls) {
    const html = await (await request(path)).text();
    assert.ok(html.includes('rel="canonical"') && html.includes(path), path);
    assert.match(html, /property="og:image" content="https?:\/\//);
    assert.match(html, /name="twitter:card"/);
    for (const match of html.matchAll(/\/content-media\/[\w.-]+/g)) media.add(match[0]);
    const slug = path.split("/").at(-1);
    const body = JSON.parse(readFileSync("src/content-generated/bodies/" + slug + ".json", "utf8"));
    const post = posts.get(slug);
    assert.ok(post, path);
    if (post.format === "html") {
      assert.equal(body.folioTheme, null);
    } else {
      assert.ok(["literary", "technical", "academic"].includes(body.folioTheme), path);
      assert.ok(html.includes(`data-folio-theme="${body.folioTheme}"`), path);
    }
    assert.ok(!("rawContent" in body), path);
    if (post.format === "markdown") {
      assert.equal(body.document?.version, 1, path);
      assert.equal(body.document.meta.theme, body.folioTheme, path);
      assert.ok(html.includes('data-folio-version="1"'), path);
      for (const heading of body.headings) assert.ok(html.includes(`id="${heading.id}"`), path + "#" + heading.id);
    } else assert.equal(body.document, null, path);
    if (process.argv.includes("--pdf") && post.format !== "html" && !post.enableJsx)
      assert.equal(body.pdfUrl, "/content-pdf/" + slug + ".pdf", path);
    if (body.pdfUrl) {
      assert.ok(!post.enableJsx && post.format !== "html", path);
      assert.ok(html.includes(`href="${body.pdfUrl}"`), path);
      const response = await request(body.pdfUrl, 200, "application/pdf");
      assert.match(response.headers.get("content-type") ?? "", /^application\/pdf/);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(bytes.subarray(0, 5).toString(), "%PDF-", path);
      assert.ok(bytes.equals(readFileSync("public" + body.pdfUrl)), body.pdfUrl);
      pdfs.add(slug + ".pdf");
    } else assert.ok(!html.includes('href="/content-pdf/'), path);
    const md = await (await request(path + ".md")).text();
    assert.ok(md.startsWith("# "), path);
    assert.equal(await (await request(path + "/raw")).text(), md);
    assert.equal(await (await request(path, 200, "text/markdown")).text(), md);
  }
  const downloads = existsSync("public/content-pdf") ? readdirSync("public/content-pdf") : [];
  assert.deepEqual(new Set(downloads), pdfs);
  console.log(`Verified ${pdfs.size} published PDF downloads`);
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
