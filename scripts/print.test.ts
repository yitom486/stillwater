import { test } from "node:test";
import { strict as assert } from "node:assert";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { postPdfOptions, printBindings } from "./folio-pdf";
import { preparePrints, resolvePdfOptions } from "./print";

test("PDF overrides are per field, per post, and independent of web metadata", () => {
  const category = { mermaid: "source", diagramWidth: 70 };
  const config = postPdfOptions("article.md", category, { mermaid: "auto", codeKeepLines: 0 });
  assert.deepEqual(config, { mermaid: "auto", diagramWidth: 70, codeKeepLines: 0 });
  assert.deepEqual(postPdfOptions("next.md", undefined, undefined), {
    mermaid: "render",
    diagramWidth: 96,
    codeKeepLines: 14,
  });
  assert.equal(category.mermaid, "source");
  assert.throws(
    () => postPdfOptions("bad.md", undefined, { mermaid: false }),
    /bad.md: Invalid folio_pdf.mermaid/,
  );
  for (const value of [
    null,
    [],
    "code",
    { unknown: true },
    { codeKeepLines: -1 },
    { codeKeepLines: 1.2 },
    { diagramWidth: 101 },
    { diagramWidth: "90" },
  ])
    assert.throws(() => resolvePdfOptions(value), /folio_pdf/);
});

test("a source-only article and a plain article do not launch Chrome or mutate the AST", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "stillwater-pdf-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const document = {
    type: "document",
    version: 1,
    title: "示例",
    meta: { author: "", theme: "technical" },
    children: [{ type: "code", language: "mermaid", value: "this would fail to parse" }],
  } as const;
  const post = {
    slug: "one",
    sections: {},
    document: structuredClone({ ...document, children: [...document.children] }),
    pdf: resolvePdfOptions({ mermaid: "source", codeKeepLines: 8 }),
  };
  const before = JSON.stringify(post.document);
  const plans = await preparePrints([post, { slug: "two", document: { type: "document" } }], dir);
  const bindings = printBindings(post, () => undefined, plans.get("one"));
  assert.equal(bindings.print.codeKeepLines, 8);
  assert.equal(plans.get("two")?.codeKeepLines, 14);
  assert.deepEqual(Object.keys(bindings.print.diagrams), []);
  assert.equal(JSON.stringify(post.document), before);
  assert.deepEqual(readdirSync(dir), []);
});
