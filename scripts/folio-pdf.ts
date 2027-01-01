import type { MarkdownDocument } from "@tanstack/markdown";
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { summaryMath } from "../src/lib/summary-math";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { FolioTheme } from "../src/lib/content-types";

interface PrintPost {
  slug: string;
  title: string;
  author: string;
  markdown: string;
  theme: FolioTheme;
  document: MarkdownDocument;
  math: boolean;
  sections: Record<string, string>;
}

type Render = (post: PrintPost, image: (src: string) => string | undefined) => string;

// Load at build time only. No SDK, AST or Typst dependency in the Worker.
async function loadRenderer(root: string): Promise<Render> {
  const source = (file: string) => pathToFileURL(path.resolve(root, "src", file)).href;
  const { parseArticle, walk } = await import(source("index.ts"));
  const { renderTypst } = await import(source("typst.ts"));
  return (post, image) => {
    // Front matter and the leading H1 have already been handled by Stillwater.
    const doc = parseArticle("---\n{}\n---\n" + post.markdown, { extractTitle: false });
    doc.title = post.title;
    doc.meta.author = post.author;
    for (const node of walk(doc)) {
      if (node.type === "link" && /^\/(?!\/)/.test(node.href)) {
        node.href = new URL(node.href, "https://ty1547.com").href;
      }
    }
    return renderTypst(doc, { theme: post.theme, publication: "Stillwater", resolveImage: image });
  };
}

// Some original illustrations are JPEGs stored in .png files. Typst
// chooses the decoder from the extension. Only change the staged filename.
export function imageFormat(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP")
    return "webp";
  if (/<svg[\s>]/i.test(data.toString("utf8", 0, 1024))) return "svg";
  return undefined;
}

export function pdfAssetName(src: string) {
  return /^\/content-media\/([a-zA-Z0-9_-]+-[a-f0-9]{12}\.(?:png|jpe?g|webp|svg))$/.exec(src)?.[1];
}

// Public CI can print directly from Stillwater's parsed TanStack tree.
// Only the optional private backend loads the Folio SDK.
const template = readFileSync(new URL("./post-print.typ", import.meta.url), "utf8");
function standalone(stage: string): Render {
  return (post, image) => {
    const tree = post.math
      ? parseMarkdown(post.markdown, { extensions: [summaryMath(), ...docsMarkdownExtensions()] })
      : post.document;
    const data = { title: post.title, theme: post.theme, author: post.author, nodes: tree.children };
    const json = JSON.stringify(data, (_key, node) => {
      if (node?.type === "image") return { ...node, src: image(node.src) ?? "" };
      if (node?.type === "link" && /^\/(?!\/)/.test(node.href)) {
        return { ...node, href: new URL(node.href, "https://ty1547.com").href };
      }
      if (node?.type === "heading" && node.id && Object.hasOwn(post.sections, node.id)) {
        return { ...node, section: post.sections[node.id] + "  " };
      }
      return node;
    });
    // Slugs are validated before being used for filenames. No Markdown is
    // interpolated into the Typst program.
    writeFileSync(path.join(stage, post.slug + ".json"), json);
    return template.replace('"post.json"', JSON.stringify(post.slug + ".json"));
  };
}

export async function createPdfPublisher(mediaRoot: string) {
  const output = path.resolve("public/content-pdf");
  // Remove stale exports even on builds that have PDFs disabled.
  rmSync(output, { recursive: true, force: true });
  if (process.env.FOLIO_PDF !== "1") return null;
  const sdk = process.env.FOLIO_ROOT ? await loadRenderer(process.env.FOLIO_ROOT) : undefined;
  const queue: PrintPost[] = [];
  return {
    add(post: PrintPost) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) throw new Error("Invalid PDF slug");
      queue.push(post);
      return "/content-pdf/" + post.slug + ".pdf";
    },
    compile() {
      if (!queue.length) return;
      const stage = mkdtempSync(path.resolve(".folio-build-"));
      const result = path.join(stage, "result");
      try {
        mkdirSync(result);
        const render = sdk ?? standalone(stage);
        // Never resolve an arbitrary filesystem path or fetch remote images.
        const image = (src: string) => {
          const name = pdfAssetName(src);
          if (!name) return;
          const file = path.join(mediaRoot, name);
          if (!existsSync(file) || statSync(file).size > 16 * 1024 * 1024) return;
          const data = readFileSync(file);
          const ext = imageFormat(data);
          if (!ext) return;
          const stagedName = path.parse(name).name + "." + ext;
          writeFileSync(path.join(stage, stagedName), data);
          return stagedName;
        };
        for (const post of queue) {
          writeFileSync(path.join(stage, post.slug + ".typ"), render(post, image));
        }
        // A single interpreter reuses the system font cache across the batch.
        execFileSync(
          process.platform === "win32" ? "python" : "python3",
          [
            "-I",
            "-c",
            [
              "from pathlib import Path",
              "import typst",
              "for f in sorted(Path.cwd().glob('*.typ')):",
              "    print('[folio]', f.stem, flush=True)",
              "    typst.compile(str(f), root=str(Path.cwd()), output=str(Path('result') / (f.stem + '.pdf')))",
            ].join("\n"),
          ],
          { cwd: stage, stdio: "inherit" },
        );
        for (const { slug } of queue) {
          const bytes = readFileSync(path.join(result, slug + ".pdf"));
          if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) || bytes.length > 25 * 1024 * 1024)
            throw new Error("Invalid or oversized PDF for " + slug);
        }
        mkdirSync(path.dirname(output), { recursive: true });
        renameSync(result, output);
        console.log(`[folio] Published ${queue.length} static PDFs`);
      } finally {
        rmSync(stage, { recursive: true, force: true });
      }
    },
  };
}
