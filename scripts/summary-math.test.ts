import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";
import { SummaryMarkdown } from "../src/components/public/post/components/ai-summary-card";
import { buildContextExcerpt, stripToPlainText, summaryVersion, validateSummaryMath } from "./generate-ai-summaries";

async function render(note: string) {
  const stream = await renderToReadableStream(createElement(SummaryMarkdown, { note }));
  await stream.allReady;
  return new Response(stream).text();
}

test("HTML extraction retains one decoded TeX source per equation", () => {
  const inline = katex.renderToString("a < b");
  const display = katex.renderToString("D_N=\\sum_{n=3}^N s_n", { displayMode: true });
  const html = `<p>距离 ${inline}</p>${display}<script>${inline}</script>`;
  assert.equal(stripToPlainText(html, true), "距离 $a < b$ $$D_N=\\sum_{n=3}^N s_n$$");
});

test("only mathematical posts invalidate the previous prompt version", () => {
  assert.equal(summaryVersion("原价 $10 现价 $5，示例 `$x$`"), "v4-objective-brief");
  assert.equal(summaryVersion("设 $X_n$ 为左端点"), "v5-math");
  assert.equal(summaryVersion("$$\\frac{1}{2}$$"), "v5-math");
});

test("long excerpts never cut through the only formula", () => {
  const formula = "$$D_N=\\sum_{n=3}^N s_n$$";
  const sample = buildContextExcerpt("a".repeat(5994) + formula + "b".repeat(18000));
  assert.equal(sample.split("$").length - 1, 4);
  assert.ok(sample.includes(formula));
});

test("missing formulas, invalid TeX and broken JSON escapes fail validation", () => {
  assert.throws(() => validateSummaryMath("X_n + s_n", "zh"), /Missing/);
  assert.throws(() => validateSummaryMath("$\\frac{1}{$", "ko"));
  assert.throws(() => validateSummaryMath("$\frac{1}{2}$", "en"), /escape/);
  assert.equal(validateSummaryMath("距離 $X_n$ と $s_n$", "ja"), 2);
});

test("summary Markdown renders math within lists and as displays, but preserves code and prices", async () => {
  const html = await render([
    "## 距离", "", "- 位置 $X_{n+1}$", "",
    "$$", "D_N=\\sum_{n=3}^{N}s_n", "$$", "",
    "`$x$` and $10 to $20 and \\$5", "", "```", "$y$", "```",
  ].join("\n"));
  assert.match(html, /<h2[^>]*>距离/);
  assert.match(html, /<li>.*math-inline/);
  assert.match(html, /katex-display/);
  assert.equal(html.match(/class="katex"/g)?.length, 2);
  assert.match(html, /<code>\$x\$<\/code> and \$10 to \$20 and \$5/);
  assert.match(html, /<pre\b.*\$y\$/);
});

test("invalid formulas fall back to escaped text and raw HTML stays disabled", async () => {
  const html = await render("$\\badcommand{<img src=x>}$ <script>alert(1)</script>");
  assert.doesNotMatch(html, /<img|<script/);
  assert.match(html, /&lt;img/);
});
