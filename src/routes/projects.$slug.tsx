import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { siteConfig } from "@/config/site";
import Link from "@/components/compat/app-link";
import { ArrowLeft } from "lucide-react";
import { getProductBySlug } from "@/config/products";
import {
  ProjectDocs,
  type RepositoryGuide,
} from "@/components/public/projects/project-docs";

const guides = import.meta.glob<string>("../project-guides/*/*.md", {
  query: "?raw",
  import: "default",
});

const sources = import.meta.glob<RepositoryGuide>(
  "../content-generated/project-guides/*/*.json",
  { import: "default" },
);

export const Route = createFileRoute("/projects/$slug")({
  validateSearch: (search: Record<string, unknown>): { doc?: string } =>
    typeof search.doc === "string" ? { doc: search.doc } : {},
  loaderDeps: ({ search }) => ({ doc: search.doc }),
  beforeLoad: ({ params }) => {
    if (params.slug === "inkdown") {
      throw redirect({
        to: "/projects/$slug",
        params: { slug: "montree" },
        statusCode: 301,
        replace: true,
      });
    }
  },
  loader: async ({ params, deps }) => {
    const product = getProductBySlug(params.slug);
    if (!product) {
      throw notFound();
    }
    const chapter =
      product.documents.find((item) => item.id === deps.doc) ??
      product.documents.find((item) => item.id === product.defaultDoc) ??
      product.documents[0];
    if (!chapter) throw notFound();

    const loadGuide =
      guides[`../project-guides/${product.slug}/${chapter.id}.md`];
    if (!loadGuide) throw notFound();
    const loadSource =
      sources[
        `../content-generated/project-guides/${product.slug}/${chapter.id}.json`
      ];
    const [markdown, source] = await Promise.all([loadGuide(), loadSource?.()]);
    return { product, chapter, markdown, source };
  },
  head: ({ loaderData, match }) => ({
    meta: [
      {
        title: [
          match.search.doc && loaderData?.chapter.title,
          loaderData?.product.name ?? "项目",
          siteConfig.name,
        ]
          .filter(Boolean)
          .join(" | "),
      },
      {
        name: "description",
        content: loaderData?.product.summary ?? siteConfig.description,
      },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { product, chapter, markdown, source } = Route.useLoaderData();

  const resources = [
    { label: "下载客户端", href: product.releasesUrl },
    { label: "查看源码", href: product.githubUrl },
    { label: "阅读指南", href: "#docs" },
  ];

  return (
    <article className="mx-auto max-w-5xl space-y-14 px-5 py-12 md:px-8">
      <header className="space-y-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          返回造物
        </Link>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
            {product.name}
          </h1>
          <span className="text-sm text-muted-foreground">
            {product.statusText}
          </span>
        </div>
        <p className="font-serif text-xl leading-relaxed">{product.tagline}</p>
        <p className="max-w-3xl leading-8 text-muted-foreground">
          {product.summary}
        </p>
        <nav
          aria-label="作品资源"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-primary"
        >
          {resources.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="border-b border-primary/40 py-2 hover:border-primary"
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
      <section id="features" className="scroll-mt-24 border-t pt-8">
        <h2 className="font-serif text-2xl font-semibold">主要功能</h2>
        <dl className="mt-4 divide-y">
          {product.features.map((feature) => (
            <div
              key={feature.title}
              className="grid gap-2 py-5 sm:grid-cols-[1fr_2fr] sm:gap-8"
            >
              <dt className="font-serif font-semibold">{feature.title}</dt>
              <dd className="text-sm leading-7 text-muted-foreground">
                {feature.description}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <ProjectDocs
        product={product}
        chapter={chapter}
        markdown={markdown}
        source={source}
      />
    </article>
  );
}
