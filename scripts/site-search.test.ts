import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSearch,
  destination,
  snippet,
  type SearchEntry,
} from "../src/lib/search-ranking";
import { mentionsProduct } from "../src/lib/product-links";
import { guideText } from "./guide-index";
import { parseMarkdown } from "@tanstack/markdown/parser";

const app: SearchEntry = {
  kind: "project",
  title: "Montree · 山木",
  label: "造物",
  keywords: "浏览器",
  text: "在线文档",
  to: "/projects/montree",
};
const guide: SearchEntry = {
  kind: "guide",
  title: "网页精读",
  label: app.title,
  keywords: "",
  text: "阅读模式 内置轻量浏览器 支持提取正文",
  introLength: 4,
  to: app.to,
  doc: "web",
};
const post: SearchEntry = {
  kind: "post",
  title: "一次导出",
  label: "随笔",
  keywords: "Montree, AutumnFlow",
  text: "",
  to: "/posts/ideas/export",
};
const find = createSearch([guide, post, app]);

test("product names precede guide and metadata hits, including full-width queries", () => {
  assert.equal(find("  ＭＯＮＴＲＥＥ ")[0], app);
  assert.equal(find("山木")[0], app);
  assert.deepEqual(find("山木 提取正文"), [guide]);
  assert.deepEqual(find("AUTUMNFLOW"), [post]);
  assert.deepEqual(find(" "), []);
  assert.deepEqual(find("完全无关的关键词"), []);
});

test("guide result opens a hidden reference only for terms in that reference", () => {
  assert.deepEqual(destination(guide, "阅读模式"), {
    to: app.to,
    search: { doc: "web" },
    hash: "guide",
  });
  assert.deepEqual(destination(guide, "山木 提取正文"), {
    to: app.to,
    search: { doc: "web", full: true },
    hash: "reference",
  });
  assert.deepEqual(destination(app, "山木"), { to: app.to });
  assert.ok(
    snippet("前文".repeat(120) + guide.text, "提取正文").includes("提取正文"),
  );
});

test("guide text keeps lists, code and tables without indexing target URLs", () => {
  const text = guideText(
    parseMarkdown(
      "- [字幕](https://example.org/irrelevant)\n\n|操作|\n|---|\n|\u0060Ctrl+P\u0060|",
    ),
  );
  assert.match(text, /字幕/);
  assert.match(text, /Ctrl\+P/);
  assert.doesNotMatch(text, /irrelevant/);
});

test("related posts use exact keyword or tag matches only", () => {
  const item = {
    metaKeywords: "软件， Montree , other",
    tags: [{ id: "a", name: "AUTUMNFLOW", slug: "autumnflow", color: "" }],
  };
  assert.ok(mentionsProduct(item, { slug: "montree" }));
  assert.ok(mentionsProduct(item, { slug: "autumnflow" }));
  assert.ok(!mentionsProduct(item, { slug: "tree" }));
});
