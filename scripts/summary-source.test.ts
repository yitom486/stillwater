import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { parse } from "yaml";
import { localProvider, readArticleNote, selectSummary, sourceDigest, summaryInput, summaryPath, validateLocales } from "./generate-ai-summaries";

const locales = {
  zh: "旋转后地面标记前进一条边，位置记为 $X_n$。",
  en: "Each roll moves the ground marker $X_n$ by one side.",
  ja: "一回転がすと地面の目印 $X_n$ は一辺分進む。",
  ko: "한 번 굴리면 바닥의 표시 $X_n$이 한 변만큼 움직인다.",
};

test("local mode never takes credentials or URLs from the cloud settings", () => {
  const env = { AI_SUMMARY_API_KEY: "cloud", AI_SUMMARY_BASE_URL: "https://example.com" };
  assert.throws(() => localProvider(env), /AI_SUMMARY_LOCAL_MODEL/);
  const local = localProvider({ ...env, AI_SUMMARY_LOCAL_MODEL: "example" });
  assert.equal(local.apiKey, "");
  assert.equal(local.baseUrl, "http://127.0.0.1:11434/v1");
  assert.throws(() => localProvider({ AI_SUMMARY_LOCAL_BASE_URL: "https://example.com" }), /loopback/);
});

test("current local edits win, outdated or incomplete summaries stay hidden", () => {
  const input = summaryInput("ideas", "post.md", {}, "位置 $X_n$");
  const local = { ...input, provider: "local", model: "one", generatedAt: "2025-01-01", locales };
  const cloud = { ...local, provider: "cloud", generatedAt: "2026-01-01" };
  assert.equal(selectSummary(input, local, cloud), local);
  assert.equal(selectSummary(input, { ...local, contentHash: "old" }, cloud), cloud);
  assert.equal(selectSummary({ ...input, contentHash: "changed" }, local, cloud), null);
  assert.throws(() => validateLocales({ ...locales, ko: "" }, input.promptVersion), /ko/);
});

test("a note follows its article, preserves the byline, and goes stale when the source changes", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "stillwater-byline-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filePath = path.join(dir, "带.标点的标题.mdx");
  const sidecar = path.join(dir, "带.标点的标题.summary.yaml");
  for (const ext of ["md", "mdx", "html"]) {
    assert.equal(summaryPath(path.join(dir, "带.标点的标题." + ext)), sidecar);
  }
  const source = { filePath, sourceSha256: sourceDigest("a\nb"), ...summaryInput("ideas", filePath, {}, "a\nb") };
  assert.equal(readArticleNote(source), null);
  const note = { author: "ChatGPT", sourceSha256: sourceDigest("a\r\nb"), locales };
  writeFileSync(sidecar, JSON.stringify(note));
  assert.equal(readArticleNote(source)?.model, "ChatGPT");
  writeFileSync(sidecar, JSON.stringify({ ...note, author: "Pen name", model: "model-id" }));
  assert.equal(readArticleNote(source)?.author, "Pen name");
  assert.equal(readArticleNote(source)?.model, "model-id");
  assert.equal(readArticleNote({ ...source, sourceSha256: sourceDigest("edited") }), null);
  writeFileSync(sidecar, JSON.stringify({ ...note, author: "" }));
  assert.throws(() => readArticleNote(source), /Missing author/);
});

test("local runner saves four languages beside the source and never falls through to cloud generation", async (t) => {
  const cwd = mkdtempSync(path.join(tmpdir(), "stillwater-summary-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(path.join(cwd, "src"));
  const dir = path.join(cwd, "content/ideas/math");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.md"), "---\nslug: math\n---");
  writeFileSync(path.join(dir, "sample.md"), "---\nslug: sample\nstatus: published\n---\n" + "位置 $X_n$。".repeat(40));
  const requests: string[] = [];
  const server = createServer(async (req, res) => {
    let data = "";
    for await (const part of req) data += part;
    requests.push([req.url, req.headers.authorization, JSON.parse(data).model].join("|"));
    res.end(JSON.stringify({ model: "served-model", choices: [{ message: { content: JSON.stringify(locales) } }] }));
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const url = "http://127.0.0.1:" + address.port + "/v1";
  const run = (...args: string[]) => promisify(execFile)(process.execPath,
    [path.resolve("scripts/generate-ai-summaries.ts"), "--slug=sample", ...args], {
      cwd, env: { ...process.env, CONTENT_DIR: path.join(cwd, "content"),
        AI_SUMMARY_LOCAL_BASE_URL: url, AI_SUMMARY_LOCAL_MODEL: "test-model", AI_SUMMARY_LOCAL_API_KEY: "",
        AI_SUMMARY_API_KEY: "unused", AI_SUMMARY_BASE_URL: url },
    });
  await run();
  await run();
  await run("--cloud", "--force");
  assert.deepEqual(requests, ["/v1/chat/completions||test-model"]);
  const saved = parse(readFileSync(path.join(dir, "sample.summary.yaml"), "utf8"));
  assert.equal(saved.author, "served-model");
  assert.equal(saved.model, "served-model");
  assert.deepEqual(saved.locales, locales);
});
