import type { FolioTheme } from "@/lib/content-types";
import Image from "@/components/compat/app-image";
import React from "react";
import type { MarkdownDocument } from "@tanstack/markdown";
import { Markdown, type MarkdownComponents } from "@tanstack/markdown/react";

import { MermaidDiagram } from "@/components/public/mdx/components/mermaid-diagram";
import { CopyButton } from "@/components/public/mdx/utils/copy-button";
import { cn } from "@/lib/utils";
import { highlightMarkdownCode, normalizeCodeLanguage } from "@/lib/markdown/highlight";

interface TanStackMarkdownRendererProps {
  document: MarkdownDocument;
  articleClassName?: string;
  folioTheme?: FolioTheme | null;
  sections?: Record<string, string>;
  allowHtml?: boolean;
}

type MarkdownPreProps = React.ComponentPropsWithoutRef<"pre"> & {
  "data-lang"?: string;
  "data-meta"?: string;
  "data-code-title"?: string;
  "data-filename"?: string;
};

function extractCodeElement(children: React.ReactNode) {
  const child = React.Children.toArray(children).find(React.isValidElement) as
    | React.ReactElement<{
        children?: React.ReactNode;
        className?: string;
      }>
    | undefined;

  return {
    code: typeof child?.props.children === "string" ? child.props.children : "",
    className: child?.props.className ?? "",
  };
}

/**
 * TanStack Markdown 负责 pre/code 容器，这里只接管：
 * - 代码高亮（TanStack Highlight）
 * - Mermaid 分支
 * - 代码块工具栏与复制
 */
function MarkdownPre({
  children,
  className,
  "data-lang": dataLang,
  "data-filename": filename,
  ...props
}: MarkdownPreProps) {
  const { code, className: codeClassName } = extractCodeElement(children);
  const language = normalizeCodeLanguage(dataLang || codeClassName.replace("language-", ""));
  const languageLabel = language === "plaintext" ? "text" : language;

  if (!code) {
    return (
      <pre className={className} {...props}>
        {children}
      </pre>
    );
  }

  if (language === "mermaid") {
    return <MermaidDiagram code={code} />;
  }

  let highlighted: string | null = null;
  try {
    highlighted = highlightMarkdownCode(code, language);
  } catch (error) {
    console.error("TanStack Highlight error:", error);
  }

  return (
    <div className="group my-7 overflow-hidden rounded-2xl border border-border/75 bg-card/75">
      <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/40 px-4 py-2">
        <span className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {filename || languageLabel}
        </span>
        <CopyButton code={code} />
      </div>

      <pre className="tm-code overflow-x-auto p-4 text-[13px] leading-7" data-lang={language}>
        {highlighted ? (
          <code
            className={cn("language-" + language, "bg-transparent p-0 text-inherit")}
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        ) : (
          <code className={cn("language-" + language, "bg-transparent p-0")}>{code}</code>
        )}
      </pre>
    </div>
  );
}

function MarkdownImage({ src, alt, title, width, height }: React.ComponentPropsWithoutRef<"img">) {
  if (!src) return null;

  return (
    <Image
      src={String(src)}
      alt={alt || ""}
      title={title}
      width={Number(width) || 1200}
      height={Number(height) || 800}
      unoptimized
      className="mx-auto h-auto max-w-full rounded-xl border border-border/70"
    />
  );
}

function MarkdownLink({ href, children, ...props }: React.ComponentPropsWithoutRef<"a">) {
  const external = Boolean(href && /^https?:\/\//i.test(href));

  return (
    <a
      {...props}
      href={href}
      {...(external ? { target: "_blank", rel: "nofollow noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

const SectionLabels = React.createContext<Readonly<Record<string, string>>>({});

function heading(tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") {
  return function SectionHeading({ id, ...props }: React.ComponentPropsWithoutRef<"h2">) {
    const labels = React.useContext(SectionLabels);
    const label = id && Object.hasOwn(labels, id) ? labels[id] : undefined;
    return React.createElement(tag, { id, className: "scroll-mt-28", "data-section": label, ...props });
  };
}

const markdownComponents: MarkdownComponents = {
  pre: MarkdownPre,
  img: MarkdownImage,
  a: MarkdownLink,
  table: (props) => (
    <div className="my-7 overflow-x-auto rounded-xl border border-border/70">
      <table className="my-0" {...props} />
    </div>
  ),
  h1: heading("h1"),
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  h5: heading("h5"),
  h6: heading("h6"),
};

export function TanStackMarkdownRenderer({
  document,
  articleClassName,
  folioTheme,
  sections,
  allowHtml = true,
}: TanStackMarkdownRendererProps) {
  return (
    <article
      className={cn(articleClassName, "markdown-body")}
      data-folio-theme={folioTheme ?? undefined}
    >
      <SectionLabels.Provider value={sections ?? {}}>
        <Markdown
          components={markdownComponents}
          allowHtml={allowHtml}
          headingAnchors={{
            content: "#",
            className: "heading-anchor",
            ariaHidden: true,
            tabIndex: -1,
          }}
        >
          {document}
        </Markdown>
      </SectionLabels.Provider>
    </article>
  );
}
