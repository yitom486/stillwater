// Node/Bun build step only. Public builds never need private packages or a diagram service.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright-core";

export interface PdfOptions {
  mermaid: "render" | "source" | "auto";
  diagramWidth: number;
  codeKeepLines: number;
}
export const pdfDefaults: Readonly<PdfOptions> = Object.freeze({
  mermaid: "render",
  diagramWidth: 96,
  codeKeepLines: 14,
});

export function resolvePdfOptions(...layers: unknown[]): PdfOptions {
  const out = { ...pdfDefaults };
  for (const raw of layers) {
    if (raw === undefined) continue;
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw Error("folio_pdf must be a mapping");
    for (const [key, value] of Object.entries(raw)) {
      if (key === "mermaid" && (value === "render" || value === "source" || value === "auto"))
        out.mermaid = value;
      else if (
        key === "diagramWidth" &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 25 &&
        value <= 100
      )
        out.diagramWidth = value;
      else if (
        key === "codeKeepLines" &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 100
      )
        out.codeKeepLines = value;
      else
        throw Error(
          "Invalid folio_pdf." +
            key +
            " (mermaid: render|source|auto, diagramWidth: 25–100, codeKeepLines: 0–100)",
        );
    }
  }
  return out;
}

type Tree = { type: string; children?: readonly Tree[]; language?: string; value?: string };
type PrintJob = { slug: string; document: Tree; pdf?: Partial<PdfOptions> };
export interface Diagram {
  src: string;
  width: number;
}
export interface PrintPlan {
  codeKeepLines: number;
  diagrams: Record<string, Diagram>;
}
function* sources(node: Tree): Generator<string> {
  if (
    node.type === "code" &&
    node.language?.toLowerCase() === "mermaid" &&
    typeof node.value === "string"
  )
    yield node.value;
  if (node.children) for (const child of node.children) yield* sources(child);
}
async function openRenderer() {
  const { chromium } = await import("playwright-core");
  const executablePath =
    process.env.FOLIO_CHROMIUM ||
    [
      chromium.executablePath(),
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ].find((p) => existsSync(p));
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1600, height: 1200 },
      deviceScaleFactor: 2,
      offline: true,
      serviceWorkers: "block",
    });
    await page.route("**/*", (route) => route.abort());
    await page.setContent(
      "<!doctype html><html lang=\"zh-CN\"><head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:\"><style>body{margin:0;background:white}svg{display:block}main{padding:12px;width:max-content}</style></head><body><main></main></body></html>",
    );
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve("mermaid/dist/mermaid.min.js"),
    });
    return { browser, page };
  } catch (error) {
    await browser.close();
    throw error;
  }
}

// Keep the SVG in an offline page. Rasterize there so foreignObject labels,
// fonts and arrow markers survive Typst, without shipping active SVG or raw HTML.
async function draw(page: Page, source: string, stage: string) {
  if (source.length > 50000) throw Error("Mermaid exceeds 50000 characters");
  const { width, height } = await page.evaluate(async (text) => {
    const api = (globalThis as typeof globalThis & { mermaid: typeof import("mermaid").default })
      .mermaid;
    const host = document.querySelector("main")!;
    host.replaceChildren();
    api.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      theme: "base",
      fontFamily: "Noto Sans CJK SC, sans-serif",
      themeVariables: {
        fontSize: "17px",
        primaryColor: "#eef4ff",
        primaryTextColor: "#162f52",
        primaryBorderColor: "#7397d9",
        lineColor: "#416593",
        edgeLabelBackground: "#ffffff",
      },
      flowchart: {
        useMaxWidth: false,
        wrappingWidth: 340,
        nodeSpacing: 32,
        rankSpacing: 26,
        padding: 10,
        curve: "linear",
      },
    });
    await document.fonts.ready;
    const result = await api.render("folioChart", text);
    host.innerHTML = result.svg;
    const root = host.querySelector("svg");
    if (!root || root.querySelector(".error-icon,.error-text")) throw Error("Invalid Mermaid output");
    const { width, height } = root.viewBox.baseVal;
    if (!(width > 0 && height > 0 && width < 20000 && height < 20000))
      throw Error("Invalid diagram size");
    const scale = Math.min(2.5, 1200 / width, 1700 / height);
    root.style.maxWidth = "none";
    root.style.width = Math.ceil(width * scale) + "px";
    root.style.height = Math.ceil(height * scale) + "px";
    await document.fonts.ready;
    return { width, height };
  }, source);
  const png = await page
    .locator("main")
    .screenshot({ type: "png", animations: "disabled", timeout: 15000 });
  const src = "folio-diagram-" + createHash("sha256").update(png).digest("hex").slice(0, 24) + ".png";
  const path = join(stage, src);
  try {
    writeFileSync(path, png, { flag: "wx" });
  } catch (error: any) {
    if (error.code !== "EEXIST" || realpathSync(path) !== path || !readFileSync(path).equals(png))
      throw error;
  }
  // Limit height as well as width so portrait graphs fit B5 and A4 pages.
  return { src, width: Math.max(1, Math.floor((120 * width) / height)) };
}

/** Reuse one browser per batch. Return file bindings separately from the original AST. */
export async function preparePrints(jobs: readonly PrintJob[], stage: string) {
  stage = resolve(stage);
  const result = new Map<string, PrintPlan>();
  const cache = new Map<string, Diagram>();
  let renderer: Promise<{ browser: Browser; page: Page }> | undefined;
  try {
    for (const job of jobs) {
      if (result.has(job.slug)) throw Error("Duplicate PDF job " + job.slug);
      const options = resolvePdfOptions(job.pdf);
      const diagrams: Record<string, Diagram> = Object.create(null);
      result.set(job.slug, { codeKeepLines: options.codeKeepLines, diagrams });
      if (options.mermaid === "source") continue;
      let index = 0;
      for (const source of sources(job.document)) {
        index++;
        try {
          let item = cache.get(source);
          if (!item) {
            renderer ??= openRenderer();
            const { page, browser } = await renderer;
            // A pathological graph must not stall a whole build, even during page.evaluate.
            const timer = setTimeout(() => {
              void page.close().catch(() => {});
            }, 30000);
            try {
              item = await draw(page, source, stage);
              cache.set(source, item);
            } finally {
              clearTimeout(timer);
              if (page.isClosed()) {
                renderer = undefined;
                await browser.close();
              }
            }
          }
          diagrams[source] = { src: item.src, width: Math.min(item.width, options.diagramWidth) };
        } catch (error) {
          const message =
            "[folio] " + job.slug + " Mermaid #" + index + ": " + String(error).split("\n")[0];
          if (options.mermaid !== "auto")
            throw Error(message + " (check Chrome or FOLIO_CHROMIUM and diagram syntax)", {
              cause: error,
            });
          console.warn(message + "; exporting the source instead");
        }
      }
    }
    return result;
  } finally {
    const session = await renderer?.catch(() => undefined);
    await session?.browser.close();
  }
}
