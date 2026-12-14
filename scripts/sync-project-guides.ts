import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { PRODUCTS, type Product } from "../src/config/products";
import { compileGuide, readChapter } from "./project-guide";

const output = "src/content-generated/project-guides";
const local = process.argv[2] === "--local";
const roots = new Map(process.argv.slice(3).map((dir) => [basename(dir), dir]));

async function download(url: string, optional = false) {
  const headers: Record<string, string> = {
    "User-Agent": "stillwater-guides-sync",
  };
  const ghToken = process.env.GITHUB_TOKEN?.trim();
  if (ghToken && url.startsWith("https://api.github.com/")) {
    headers.Authorization = `Bearer ${ghToken}`;
    headers.Accept = "application/vnd.github+json";
  }
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  if (optional && response.status === 404) return undefined;
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

async function readLocal(root: string, file: string) {
  try {
    return await readFile(join(root, file), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

async function syncProduct(product: Product) {
  const repo = new URL(product.githubUrl).pathname;
  const root = roots.get(product.slug);
  if (local && !root)
    throw new Error(`Missing local checkout: ${product.slug}`);
  let sha = "master";
  if (!local) {
    const commit = await download(
      `https://api.github.com/repos${repo}/commits/master`,
    );
    if (!commit) throw new Error(`Missing commit for ${repo}`);
    sha = JSON.parse(commit).sha;
    if (!/^[a-f0-9]{40}$/.test(sha))
      throw new Error(`Invalid revision for ${repo}`);
  }
  const raw = `https://raw.githubusercontent.com${repo}/${sha}/`;
  const files = new Map<string, string>();
  const entries = [];
  const base = `${product.githubUrl}/blob/${sha}/docs/user-guide/`;
  const destinations = new Map([
    [base + "README.md", `/projects/${product.slug}#docs`],
  ]);
  for (const { id, path } of product.documents) {
    const filename = path.startsWith("docs/user-guide/")
      ? basename(path)
      : id + ".md";
    destinations.set(
      base + filename,
      `/projects/${product.slug}?doc=${id}#guide`,
    );
  }

  for (const chapter of product.documents) {
    const { path, markdown, sections } = await readChapter(
      chapter,
      async (file) => {
        const text =
          files.get(file) ??
          (local && root
            ? await readLocal(root, file)
            : await download(raw + file, true));
        if (text !== undefined) {
          if (!text.trim()) throw new Error(`Empty file in ${repo}: ${file}`);
          files.set(file, text);
        }
        return text;
      },
    );
    const url = `${product.githubUrl}/blob/${sha}/${path}`;
    const document = compileGuide(markdown, url, sections, destinations);
    const tutorial = path === `docs/user-guide/${chapter.id}.md`;
    if (
      tutorial &&
      document.children[0]?.type === "heading" &&
      document.children[0].depth === 1
    ) {
      document.children.shift();
      if (!document.children.length)
        throw new Error(`No tutorial body in ${url}`);
    }
    entries.push({
      file: `${output}/${product.slug}/${chapter.id}.json`,
      data: {
        url: local ? undefined : url,
        excerpt: Boolean(sections),
        tutorial,
        document,
      },
      // Ignore unrelated code commits, including the revision in relative links.
      fingerprint: [
        product.slug,
        chapter.id,
        path,
        JSON.stringify(document).replaceAll("/" + sha + "/", "/master/"),
      ],
    });
    console.log(
      `${product.slug}/${chapter.id} ← ${path} @ ${local ? "local" : sha.slice(0, 8)}`,
    );
  }
  return entries;
}

const projects = await Promise.all(PRODUCTS.map(syncProduct));
for (const product of PRODUCTS) {
  await mkdir(`${output}/${product.slug}`, { recursive: true });
}
const hash = createHash("sha256");
for (const { file, data, fingerprint } of projects.flat()) {
  await writeFile(file, JSON.stringify(data));
  hash.update(JSON.stringify(fingerprint));
}
await writeFile("public/project-guides.sha256", hash.digest("hex") + "\n");
