import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { toPortableMarkdown } from "../src/lib/markdown/export";
import { parseSourceFile, publication } from "./publication";

const now = Date.parse("2026-12-01T01:00:00Z");

test("only an explicit published status can release a post", () => {
  for (const status of [undefined, "draft", "archived"]) {
    assert.equal(publication({ status }, "sample", now).visible, false);
  }
  assert.equal(publication({ status: "published" }, "sample", now).visible, true);
  for (const status of ["publised", "", false, null]) {
    assert.throws(() => publication({ status }, "sample", now), /sample: invalid status/);
  }
});

test("date-only and naive timestamps use UTC+8, including HTML comment headers", () => {
  for (const date of ["2026-12-01 09:00:00", "'2026-12-01 09:00:00'", "2026-12-01T09:00:00+08:00", "2026-12-01T01:00:00Z"]) {
    const { meta } = parseSourceFile(`<!--\n---\nstatus: published\ndate: ${date}\n---\n-->\nbody`, true);
    assert.equal(publication(meta, "sample", now - 1).scheduled, true);
    assert.equal(publication(meta, "sample", now).visible, true);
  }
  assert.equal(publication({ date: "2026-12-01" }, "sample", now).date, "2026-11-30T16:00:00.000Z");
  for (const date of ["2026/12/01", "2026-02-29", "2026-12-11 28:00:00", null]) {
    assert.throws(() => publication({ date }, "sample", now), /invalid publication date/);
  }
});

test("portable MDX keeps prose and fenced examples", () => {
  const body = '<DeepDive>\ntext\n</DeepDive>\n<Chart />\n~~~jsx\n<Chart />\n~~~';
  assert.equal(toPortableMarkdown(body), 'text\n*[交互内容：Chart，请在原文页面查看]*\n~~~jsx\n<Chart />\n~~~');
});

test("build excludes private files before copying assets and removes stale output", { timeout: 60000 }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "stillwater-content-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "content");
  const put = (file: string, text: string) => {
    const dest = path.join(root, file);
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, text);
  };
  const post = (file: string, slug: string, fields: string, body: string) =>
    put("ideas/" + file, `---\nslug: ${slug}\n${fields}\n---\n${body}`);
  const build = () => spawnSync(process.execPath, [path.resolve("scripts/build-content.ts")], {
    cwd: dir, encoding: "utf8", env: { ...process.env, CONTENT_DIR: root },
  });
  const get = (file: string) => readFileSync(path.join(dir, file), "utf8");
  const pub = "status: published";
  put(".content-contract.json", '{"version":1}');
  post("中文/index.md", "notes", "", "[live](./live.mdx)");
  post("中文/live.mdx", "live", pub + "\ntags: A, B", "# Live\n\n<DeepDive>PUBLIC_BODY</DeepDive>\n\n![image](assets/open.svg)");
  post("中文/test.html", "page", pub, '<a href="./live.mdx">Live</a><a href="./draft.md">not available</a>');
  post("中文/draft.md", "draft", "status: draft\ncover: assets/private.svg", "PRIVATE");
  post("中文/omitted.md", "omitted", "", "PRIVATE");
  post("中文/later.mdx", "later", pub + "\npublished_at: 2099-01-01", "<PRIVATE />");
  post("中文/delay.html", "delay", pub + "\ndate: 2099-02-01", "<h1>PRIVATE</h1>");
  post("hidden/index.md", "hidden", "hidden: true\ncover: assets/private.svg", "PRIVATE");
  post("hidden/demo.html", "demo", pub, "PRIVATE");
  post("hidden/test.mdx", "test", pub, "<PRIVATE />");
  put("ideas/中文/assets/open.svg", "OPEN");
  put("ideas/中文/assets/private.svg", "PRIVATE");
  put("ideas/hidden/assets/private.svg", "PRIVATE");
  const result = build();
  assert.equal(result.status, 0, result.stderr);
  const data = get("src/content-generated/data.ts");
  assert.doesNotMatch(data, /PRIVATE|PUBLIC_BODY|rawContent|contentMdx|omitted|hidden|delay|later/);
  assert.match(data, /\/posts\/ideas\/live/);
  assert.match(data, /"name": "B"/);
  assert.match(get("public/content-html/page.html"), /href="\/posts\/ideas\/live"/);
  assert.match(get("src/content-generated/sources/live.json"), /PUBLIC_BODY.*\/content-media\/open-/);
  assert.equal(get("public/next-publication.txt"), String(Date.parse("2098-12-31T16:00:00Z") / 1000));
  const files = (sub: string) => readdirSync(path.join(dir, sub)).sort();
  assert.deepEqual(files("src/content-generated/sources"), ["live.json", "page.json"]);
  assert.deepEqual(files("src/content-generated/bodies"), ["live.json", "page.json"]);
  assert.deepEqual(files("src/content-generated/mdx"), ["live.js"]);
  assert.deepEqual(files("public/content-html"), ["page.html"]);
  assert.equal(files("public/content-media").length, 1);
  post("中文/live.mdx", "live", "status: draft", "PRIVATE");
  post("中文/test.html", "page", "status: draft", "PRIVATE");
  const rebuilt = build();
  assert.equal(rebuilt.status, 0, rebuilt.stderr);
  assert.deepEqual(files("src/content-generated/mdx"), []);
  assert.deepEqual(files("src/content-generated/sources"), []);
  assert.deepEqual(files("src/content-generated/bodies"), []);
  assert.ok(!existsSync(path.join(dir, "public/content-media")));
  assert.ok(!existsSync(path.join(dir, "public/content-html")));
  post("中文/live.mdx", "live", pub, "<DeepDive>");
  assert.match(build().stderr, /MDX compile failed/);
  post("中文/live.mdx", "live", "status: typo", "PRIVATE");
  assert.match(build().stderr, /invalid status/);
});
