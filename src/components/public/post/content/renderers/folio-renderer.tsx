import { createElement, lazy, Suspense, type ReactNode } from "react";
import type { FolioDocument, Part, Span, Picture } from "@/lib/folio-document";
import { cn } from "@/lib/utils";
import { MarkdownImage, MarkdownLink, MarkdownPre } from "./tanstack-markdown-renderer";

const KatexMath = lazy(() =>
  import("@/components/public/mdx/components/katex-math").then(({ KatexMath }) => ({
    default: KatexMath,
  })),
);

function allowed(url: string, image = false) {
  const value = url.replace(/[\x00-\x20\x7f]/g, "");
  return (
    !/^[a-z][a-z0-9+.-]*:/i.test(value) ||
    /^https?:/i.test(value) ||
    (!image && /^(mailto|tel):/i.test(value))
  );
}
function picture(n: Picture, key?: number) {
  return allowed(n.src, true) ? (
    <MarkdownImage key={key} src={n.src} alt={n.alt} title={n.title} />
  ) : (
    n.alt
  );
}
const ref = (id: string, index = 1) => "user-content-fnref-" + id + (index > 1 ? "-" + index : "");

function inline(nodes: Span[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        // Keep the two halves of a Chinese dash or ellipsis on one line.
        if (!/——|……/.test(n.value)) return n.value;
        return n.value.split(/(——|……)/).map((piece, k) =>
          k % 2 ? (
            <span key={k} className="folio-pair">
              {piece}
            </span>
          ) : (
            piece
          ),
        );
      case "break":
        return n.hard ? <br key={i} /> : " ";
      case "inlineCode":
        return <code key={i}>{n.value}</code>;
      case "inlineMath":
        return (
          <Suspense key={i} fallback={<span>{n.value}</span>}>
            <KatexMath latex={n.value} isBlock={n.display} />
          </Suspense>
        );
      case "emphasis":
        return <em key={i}>{inline(n.children)}</em>;
      case "strong":
        return <strong key={i}>{inline(n.children)}</strong>;
      case "strike":
        return <del key={i}>{inline(n.children)}</del>;
      case "link":
        return allowed(n.href) ? (
          <MarkdownLink key={i} className={n.role && "folio-" + n.role} href={n.href} title={n.title}>
            {inline(n.children)}
          </MarkdownLink>
        ) : (
          inline(n.children)
        );
      case "image":
        return picture(n, i);
      case "noteRef":
        return (
          <sup key={i}>
            <a
              id={ref(n.id, n.referenceIndex)}
              data-footnote-ref=""
              aria-describedby="footnote-label"
              href={"#user-content-fn-" + n.id}
            >
              {n.number}
            </a>
          </sup>
        );
    }
  });
}

interface Props {
  document: FolioDocument;
  sections: Record<string, string>;
  articleClassName: string;
}

// Render the build snapshot directly. Raw Markdown is used only for copying
// and export, never as an alternate source for the reader.
export function FolioRenderer({ document, sections, articleClassName }: Props) {
  if (document.version !== 1 || document.type !== "document") throw Error("Unsupported Folio document");
  function blocks(nodes: Part[], tight = false): ReactNode {
    return nodes.map((n, i) => {
      switch (n.type) {
        case "paragraph":
          return tight ? (
            inline(n.children)
          ) : (
            <p key={i} id={n.id} data-align={n.align}>
              {inline(n.children)}
            </p>
          );
        case "heading":
          return createElement(
            "h" + n.level,
            {
              key: i,
              id: n.id,
              "data-section": Object.hasOwn(sections, n.id) ? sections[n.id] : undefined,
              className: "scroll-mt-28",
            },
            inline(n.children),
            <a href={"#" + n.id} className="heading-anchor" aria-hidden="true" tabIndex={-1}>
              #
            </a>,
          );
        case "math":
          return (
            <div className="folio-formula" id={n.id} key={i}>
              <Suspense fallback={<span>{n.value}</span>}>
                <KatexMath latex={n.value} isBlock />
              </Suspense>
              {n.number && <span className="folio-eq-number">（{n.number}）</span>}
            </div>
          );
        case "rule":
          return <hr key={i} />;
        case "figure":
          return (
            <figure key={i} id={n.id}>
              {picture(n)}
              {n.children.length > 0 && <figcaption>{inline(n.children)}</figcaption>}
            </figure>
          );
        case "quote":
          return (
            <blockquote key={i} data-alert={n.alert}>
              {blocks(n.children)}
            </blockquote>
          );
        case "code":
          return (
            <MarkdownPre key={i} data-lang={n.language} data-filename={n.file}>
              <code>{n.value}</code>
            </MarkdownPre>
          );
        case "list": {
          const items = n.children.map((item, k) => (
            <li key={k}>
              {item.checked !== undefined && <input type="checkbox" disabled checked={item.checked} />}
              {blocks(item.children, n.tight)}
            </li>
          ));
          return n.start === null ? (
            <ul key={i}>{items}</ul>
          ) : (
            <ol key={i} start={n.start}>
              {items}
            </ol>
          );
        }
        case "table": {
          const rows = n.children.map((row, r) => {
            const Cell = r === 0 ? "th" : "td";
            return (
              <tr key={r}>
                {row.children.map((cell, c) => (
                  <Cell key={c} style={{ textAlign: n.align[c] ?? undefined }}>
                    {inline(cell.children)}
                  </Cell>
                ))}
              </tr>
            );
          });
          return (
            <div key={i} id={n.id} className="my-7 overflow-x-auto rounded-xl border border-border/70">
              <table className="my-0">
                {n.number && <caption>表 {n.number}</caption>}
                <thead>{rows[0]}</thead>
                <tbody>{rows.slice(1)}</tbody>
              </table>
            </div>
          );
        }
        case "notes":
          return (
            <section key={i} data-footnotes="" className="footnotes">
              <h2 id="footnote-label" className="sr-only">
                注释
              </h2>
              <ol>
                {n.children.map((note) => (
                  <li key={note.id} id={"user-content-fn-" + note.id}>
                    {blocks(note.children)}
                    {Array.from({ length: note.referenceCount ?? 1 }, (_, k) => (
                      <a
                        key={k}
                        data-footnote-backref=""
                        className="data-footnote-backref"
                        aria-label={`返回注释 ${note.number} 的第 ${k + 1} 处引用`}
                        href={"#" + ref(note.id, k + 1)}
                      >
                        ↩
                      </a>
                    ))}
                  </li>
                ))}
              </ol>
            </section>
          );
      }
    });
  }
  return (
    <article
      className={cn(articleClassName, "markdown-body")}
      lang="zh-CN"
      data-folio-theme={document.meta.theme}
      data-folio-version={document.version}
    >
      {blocks(document.children)}
    </article>
  );
}
