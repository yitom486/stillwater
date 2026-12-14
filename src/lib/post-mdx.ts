import { lazyRouteComponent } from "@tanstack/react-router";
import type { ComponentType, ReactElement } from "react";

type MdxModule = {
  default: (props: { components: Record<string, ComponentType> }) => ReactElement;
};

const modules = import.meta.glob<MdxModule>("../content-generated/mdx/*.js");
const components = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [path, lazyRouteComponent(load)]),
);

export function getCompiledPost(slug: string) {
  const component = components[`../content-generated/mdx/${slug}.js`];
  if (!component) throw new Error(`Missing compiled MDX for ${slug}`);
  return component;
}
