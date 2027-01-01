import type { DocumentNode, FolioDocument } from "../src/lib/folio-document";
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
export interface PrintPost {
  slug: string;
  document: FolioDocument;
  sections: Record<string, string>;
}

type ImageResolver = (src: string) => string | undefined;
type Render = (post: PrintPost, image: ImageResolver) => string;

function absoluteLink(href: string) {
  return /^\/(?!\/)/.test(href) ? new URL(href, "https://ty1547.com").href : href;
}

// An authorized local build can use Folio's native printer. It receives the
// exact same v1 document as React, never Markdown or a second parser.
async function loadRenderer(root: string): Promise<Render> {
  const file = pathToFileURL(path.resolve(root, "src/publication.ts")).href;
  const { preparePublication } = await import(file);
  return ({ document, sections }, image) =>
    preparePublication(document, { takeOwnership: true }).typst({
      publication: "Stillwater",
      resolveImage: image,
      resolveLink: absoluteLink,
      sections,
    });
}

// Some original illustrations are JPEGs stored in .png files. Typst
// chooses the decoder from the extension. Only change the staged filename.
export function imageFormat(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (/<svg[\s>]/i.test(data.toString("utf8", 0, 1024))) return "svg";
  return undefined;
}

export function pdfAssetName(src: string) {
  return /^\/content-media\/([a-zA-Z0-9_-]+-[a-f0-9]{12}\.(?:png|jpe?g|webp|svg))$/.exec(src)?.[1];
}

// Bind resources separately. The template cannot use a raw image path from
// the document to access the filesystem, and no node is edited for printing.
export function printBindings({ document, sections }: PrintPost, image: ImageResolver) {
  const anchors = new Map<string, string>();
  const images = new Map<string, string>();
  const links = new Map<string, string>();
  function visit(node: DocumentNode) {
    if ("id" in node && node.id && node.type !== "note" && node.type !== "noteRef")
      anchors.set(node.id, "target-" + anchors.size);
    if ("src" in node && !images.has(node.src)) images.set(node.src, image(node.src) ?? "");
    if ("href" in node) links.set(node.href, absoluteLink(node.href));
    if ("children" in node) for (const child of node.children) visit(child);
  }
  visit(document);
  return {
    document,
    sections,
    anchors: Object.fromEntries(anchors),
    images: Object.fromEntries(images),
    links: Object.fromEntries(links),
  };
}

const template = readFileSync(new URL("./post-print.typ", import.meta.url), "utf8");
function standalone(stage: string): Render {
  return (post, image) => {
    const file = post.slug + ".json";
    writeFileSync(path.join(stage, file), JSON.stringify(printBindings(post, image)));
    return template.replace('"post.json"', JSON.stringify(file));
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
