import { strict as assert } from "node:assert";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import { compileFolio } from "./folio-document";
import { printBindings } from "./folio-pdf";
import { sectionLabels } from "./folio-theme";
import { summaryMath } from "../src/lib/summary-math";
import { FolioRenderer } from "../src/components/public/post/content/renderers/folio-renderer";

function article(source: string, references?: unknown) {
  const parsed = parseMarkdown(source, {
    extensions: [summaryMath(), ...docsMarkdownExtensions()],
    allowHtml: true,
  });
  const { document, headings } = compileFolio(
    parsed,
    "一篇文章",
    { theme: "academic", author: "作者" },
    { references },
  );
  const sections = sectionLabels(headings, document.meta.theme);
  const web = () =>
    renderToStaticMarkup(
      <FolioRenderer document={document} sections={sections} articleClassName="folio" />,
    );
  const print = () =>
    printBindings({ slug: "one", document, sections }, (url) =>
      url === "/pic.png" ? "local.png" : undefined,
    );
  return { document, headings, web, print };
}

test("React and print use a single editable v1 tree with matching anchors and labels", () => {
  const { document, headings, web, print } = article("## 观察\n\n旧内容\n\n## 观察\n\n[链接](/post)");
  assert.equal(document.version, 1);
  const paragraph = document.children[1];
  assert.ok(paragraph.type === "paragraph");
  paragraph.children = [{ type: "text", value: "修改后的正文" }];
  const before = JSON.stringify(document);
  const html = web();
  const bindings = print();
  assert.equal(bindings.document, document);
  assert.match(html, /修改后的正文/);
  assert.doesNotMatch(html, /旧内容/);
  assert.notEqual(headings[0].id, headings[1].id);
  for (const { id } of headings) {
    assert.ok(html.includes('id="' + id + '"'));
    assert.ok(html.includes('data-section="' + bindings.sections[id] + '"'));
  }
  assert.equal(bindings.links["/post"], "https://ty1547.com/post");
  assert.match(html, /href="\/post"/);
  assert.equal(JSON.stringify(document), before);
});

test("centered attribution, figure captions and constrained image bindings survive both targets", () => {
  const { web, print } = article(
    '<style>body{display:none}</style>\n\n<p align="center">题记<br/>——作者</p>\n\n![图](/pic.png)\n\n<p align="center"><em>图 1</em><br/>说明“文本” ——题注</p>\n\n![外链](https://example.com/external.png)',
  );
  const html = web();
  assert.match(html, /data-align="center">题记<br.*作者/);
  assert.match(html, /<figcaption><em>图 1<\/em><br.*说明“文本”<br.*——.*题注<\/figcaption>/);
  assert.doesNotMatch(html, /display:none|&lt;p/);
  const data = print();
  assert.equal(data.document.children[1].type, "figure");
  assert.equal(data.images["/pic.png"], "local.png");
  assert.equal(data.images["https://example.com/external.png"], "");
});

test("CJK soft wraps join across formatting. Code, spaces and explicit breaks are protected", () => {
  const { web } = article(
    "中\n**文**\n段落……\n\nEnglish\nword\n\n> 引文\n> ——作者\n\n中文 A1 `中A1……`\\\n下一行",
  );
  const html = web();
  assert.match(html, /中<strong>文<\/strong>段落<span class="folio-pair">……/);
  assert.match(html, /English word/);
  assert.match(html, /引文<br.*——.*作者/);
  assert.match(html, /中文 A1 <code>中A1……<\/code><br.*下一行/);
});

test("math nodes replace the second Markdown/MDX parse. Code and currency remain literal", () => {
  const { document, print } = article("公式 $x_1+y$ 和 `$z$`，$10 和 $20。\n\n$$\na^2\n$$");
  const serialized = JSON.stringify(document);
  assert.match(serialized, /"value":"x_1\+y","display":false/);
  assert.deepEqual(document.children[1], { type: "math", value: "a^2", number: 1, id: "folio-eq-1" });
  assert.equal(serialized.match(/"inlineMath"/g)?.length, 1);
  assert.ok(serialized.includes("$z$"));
  assert.equal(print().document, document);
});

test("lists, tables and repeated footnotes retain their links and structure", () => {
  const { web, document } = article(
    "3. 项目\n\n| 左 | 右 |\n|:-|-:|\n| A | B |\n\n注[^a]再注[^a]\n\n[^a]: 注文",
  );
  const html = web();
  assert.match(html, /<ol start="3"/);
  assert.match(html, /text-align:right/);
  assert.match(html, /id="user-content-fnref-a-2"/);
  assert.match(html, /href="#user-content-fnref-a-2"/);
  assert.deepEqual(
    document.children.map((n) => n.type),
    ["list", "table", "paragraph", "notes"],
  );
});

test("resolve forward labels and repeated citations once for the article, TOC and PDF", () => {
  const source = `见 [@sec:demo]、[@eq:wait]、[@tbl:data] 和 [@fig:graph]，参考 [@paper]。

## 停留时间 {#sec:demo}

$$
W = 1
$$
{#eq:wait}

| 值 |
| -- |
| 1 |

{#tbl:data}

![图示](/pic.png)
{#fig:graph}

另见 [@paper]。`;
  const { document, headings, web, print } = article(source, {
    paper: { title: "研究", doi: "10.1234/test" },
  });
  const html = web();
  const { anchors } = print();
  assert.equal(headings[0].title, "停留时间");
  assert.equal(headings.at(-1)?.title, "参考文献");
  assert.equal(sectionLabels(headings, "academic")["folio-bibliography"], undefined);
  for (const id of [headings[0].id, "folio-eq-1", "folio-fig-1", "folio-tbl-1", "folio-bib-1"]) {
    assert.ok(html.includes('id="' + id + '"'));
    assert.ok(html.includes('href="#' + id + '"'));
    assert.match(anchors[id], /^target-\d+$/);
  }
  assert.match(html, /folio-eq-number[^>]*>（1）/);
  assert.equal(html.match(/href="#folio-bib-1"/g)?.length, 2);
  assert.equal(
    document.children.filter((n) => n.type === "paragraph" && n.id === "folio-bib-1").length,
    1,
  );
  assert.match(html, /https:\/\/doi.org\/10.1234\/test/);
  assert.doesNotMatch(html, /\{#|\[@/);
});

test("unresolved labels and unsafe sources fail, literal examples remain code", () => {
  assert.throws(() => article("[@eq:absent]"), /Unresolved label/);
  assert.throws(() => article("## A {#sec:a}\n\n## B {#sec:a}"), /Duplicate label/);
  assert.throws(
    () => article("[@bad]", { bad: { title: "bad", url: "javascript:x" } }),
    /Invalid citation URL/,
  );
  assert.match(article("`[@example]`").web(), /\[@example\]/);
});
