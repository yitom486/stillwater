import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ARTICLE_BASE_CLASSNAME,
  getArticleClassName,
} from "../src/components/public/post/content/post-content-styles";
import { sectionLabels, selectTheme } from "./folio-theme";
import { imageFormat, pdfAssetName } from "./folio-pdf";

test("post overrides category, then curated collection, then post type", () => {
  const theme = (category: string, inherited?: string, own?: string) =>
    selectTheme("ideas", category, inherited, own, "sample.md");
  for (const slug of ["ren-jian-shi", "san-shi-ti-ji", "bi-te-man-bi"])
    assert.equal(theme(slug), "literary");
  for (const slug of ["fastapi-engineering-practice", "next-cache", "django-styleguide"])
    assert.equal(theme(slug), "technical");
  for (const slug of ["shu-hai-shi-bei", "rlao-de-sai"]) assert.equal(theme(slug), "academic");
  assert.equal(theme("rlao-de-sai", "literary"), "literary");
  assert.equal(theme("rlao-de-sai", "literary", "technical"), "technical");
  assert.equal(theme("notes"), "literary");
  assert.equal(selectTheme("articles", "new", null, null, "demo.md"), "technical");
  assert.throws(() => theme("notes", undefined, "typo"), /sample.md: folio_theme/);
  assert.throws(() => theme("notes", "constructor"), /index.md: folio_theme/);
});

test("theme selection preserves external classes and leaves guides alone", () => {
  for (const preset of ["literary", "technical", "academic"] as const) {
    const classes = getArticleClassName("extra", preset).split(/\s+/);
    assert.ok(classes.includes("folio"));
    assert.ok(classes.includes("extra"));
    assert.ok(!classes.some((name) => name.includes("prose")));
  }
  assert.equal(getArticleClassName(), ARTICLE_BASE_CLASSNAME);
  assert.equal(getArticleClassName("extra", null), ARTICLE_BASE_CLASSNAME + " extra");
});

test("print media is restricted to generated assets and detects mismatched suffixes", () => {
  const name = "example-0123456789ab.png";
  assert.equal(pdfAssetName("/content-media/" + name), name);
  for (const src of [
    "../" + name,
    "file:///etc/passwd",
    "https://example.org/" + name,
    "/content-media/../" + name,
    "/content-media/private.png",
    "/content-media/x-0123456789ab.typ",
  ]) {
    assert.equal(pdfAssetName(src), undefined);
  }
  assert.equal(imageFormat(Buffer.from([255, 216, 255, 224])), "jpg");
  assert.equal(imageFormat(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), "png");
  assert.equal(imageFormat(Buffer.from("not an image")), undefined);
});

test("section labels honor explicit numbers and never alter heading IDs", () => {
  const headings = [
    { level: 2, title: "03. 调和级数", id: "section" },
    { level: 3, title: "第一种看法", id: "section-1" },
    { level: 2, title: "小结", id: "section-2" },
  ];
  assert.deepEqual(sectionLabels(headings, "literary"), {});
  assert.deepEqual(sectionLabels(headings, "technical"), { "section-2": "04" });
  assert.deepEqual(sectionLabels(headings, "academic"), { "section-1": "3.1", "section-2": "4" });
  assert.equal(headings[1].id, "section-1");
});

test(
  "publication gate controls both download visibility and stale PDF cleanup",
  { timeout: 60000 },
  (t) => {
    const dir = mkdtempSync(path.join(tmpdir(), "stillwater-print-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const root = path.join(dir, "content");
    const idea = (name: string, meta: string, body = "正文") => {
      const file = path.join(root, "ideas", name);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(
        file,
        `---\nslug: ${path.parse(file).name === "index" ? path.basename(path.dirname(file)) : path.parse(file).name}\n${meta}\n---\n${body}`,
      );
    };
    const build = (enabled: boolean) => {
      const r = spawnSync(process.execPath, [path.resolve("scripts/build-content.ts")], {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env, CONTENT_DIR: root, FOLIO_PDF: enabled ? "1" : "0", FOLIO_ROOT: "" },
      });
      assert.equal(r.status, 0, r.stderr);
    };
    const body = (slug: string) =>
      JSON.parse(readFileSync(path.join(dir, "src/content-generated/bodies", slug + ".json"), "utf8"));
    const downloads = path.join(dir, "public/content-pdf");
    const pub = "status: published";
    idea("notes/index.md", "folio_theme: academic\nfolio_pdf: { mermaid: source, codeKeepLines: 8 }");
    idea(
      "notes/live.md",
      pub + "\nfolio_theme: technical\nfolio_pdf: { mermaid: render }",
      '# 标题\n\n## 章节\n\n#read("secret")\n\n~~~mermaid\nflowchart TD\n A[开始] --> B[完成]\n~~~',
    );
    idea("notes/interactive.mdx", pub, "<Demo />");
    idea("notes/draft.md", "status: draft");
    idea("notes/later.md", pub + "\ndate: 2099-02-03");
    idea("hidden/index.md", "hidden: true");
    idea("hidden/secret.md", pub);
    mkdirSync(downloads, { recursive: true });
    writeFileSync(path.join(downloads, "old.pdf"), "unpublished");
    build(false);
    assert.equal(body("interactive").folioTheme, "academic");
    assert.equal(body("live").folioTheme, "technical");
    assert.equal(body("live").pdfUrl, null);
    const web = body("live").document;
    assert.equal(web.version, 1);
    assert.equal(web.meta.theme, "technical");
    assert.equal(body("interactive").document, null);
    assert.ok(!("rawContent" in body("live")));
    assert.ok(!existsSync(downloads));
    if (process.env.FOLIO_TEST_PDF !== "1") return;
    build(true);
    assert.deepEqual(readdirSync(downloads), ["live.pdf"]);
    assert.equal(body("interactive").pdfUrl, null);
    assert.deepEqual(body("live").document, web);
    assert.equal(body("live").pdfUrl, "/content-pdf/live.pdf");
    assert.equal(readFileSync(path.join(downloads, "live.pdf")).subarray(0, 5).toString(), "%PDF-");
    assert.match(readFileSync(path.join(downloads, "live.pdf"), "latin1"), /\/Subtype\s*\/Image/);
    // Removing the override should disable rendering and leave the reader untouched.
    idea(
      "notes/live.md",
      pub + "\nfolio_theme: technical",
      '# 标题\n\n## 章节\n\n#read("secret")\n\n~~~mermaid\nflowchart TD\n A[开始] --> B[完成]\n~~~',
    );
    build(true);
    assert.doesNotMatch(readFileSync(path.join(downloads, "live.pdf"), "latin1"), /\/Subtype\s*\/Image/);
    assert.deepEqual(body("live").document, web);
    idea("notes/live.md", "status: draft");
    build(true);
    assert.ok(!existsSync(downloads));
  },
);
