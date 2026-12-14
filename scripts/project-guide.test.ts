import assert from "node:assert/strict";
import { test } from "node:test";
import { compileGuide, readChapter } from "./project-guide";

const url = "https://github.com/example/app/blob/abc/docs/user-guide/start.md";
const chapter = {
  id: "start",
  title: "开始",
  path: "README.md",
  sections: ["开始"],
};

test("prefer the chapter in docs/user-guide and only fall back when absent", async () => {
  const path = "docs/user-guide/start.md";
  const readme = "## 开始\n\n公开内容";
  const dedicated = await readChapter(chapter, async (file) => {
    assert.equal(file, path);
    return "完整指南";
  });
  assert.deepEqual(dedicated, { path, markdown: "完整指南" });
  const fallback = await readChapter(chapter, async (file) =>
    file === "README.md" ? readme : undefined,
  );
  assert.deepEqual(fallback, {
    path: "README.md",
    markdown: readme,
    sections: ["开始"],
  });
  await assert.rejects(
    readChapter(chapter, async () => {
      throw new Error("503");
    }),
    /503/,
  );
  await assert.rejects(
    readChapter({ ...chapter, sections: undefined }, async () => undefined),
  );
});

test("match visible heading text, include subsections and stop at the next peer", () => {
  const text = [
    "## 其他",
    "不要发布",
    "## [开始](./start.md)",
    "### 说明",
    "正文",
    "```md",
    "## 示例",
    "```",
    "## 结束",
    "不要发布",
  ].join("\n\n");
  const doc = JSON.stringify(compileGuide(text, url, ["开始"]));
  assert.match(doc, /正文/);
  assert.match(doc, /## 示例/);
  assert.doesNotMatch(doc, /不要发布|结束/);
  assert.throws(() => compileGuide(text, url, ["缺失"]));
  assert.throws(() =>
    compileGuide(text + "\n\n## 开始\n\n重复", url, ["开始"]),
  );
});

test("resolve relative links and images against the pinned revision", () => {
  const doc = JSON.stringify(
    compileGuide(
      "[下一节](./next.md) ![图](../img.png) [x](javascript:alert)",
      url,
    ),
  );
  assert.ok(
    doc.includes(
      "https://github.com/example/app/blob/abc/docs/user-guide/next.md",
    ),
  );
  assert.ok(
    doc.includes(
      "https://raw.githubusercontent.com/example/app/abc/docs/img.png",
    ),
  );
  assert.doesNotMatch(doc, /javascript:/);
});

test("keep registered tutorial links on the site and leave other links pinned", () => {
  const links = new Map([
    [new URL("notes.md", url).href, "/projects/app?doc=notes#guide"],
  ]);
  const text = "[笔记](./notes.md) [其他](./other.md)";
  const result = JSON.stringify(compileGuide(text, url, undefined, links));
  assert.ok(result.includes("/projects/app?doc=notes#guide"));
  assert.ok(result.includes(new URL("other.md", url).href));
});
