import { Link as RouterLink } from "@tanstack/react-router";
import type { AnchorHTMLAttributes, ReactNode } from "react";

export interface AppLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string | { pathname?: string };
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
  children?: ReactNode;
}

export default function AppLink({
  href,
  prefetch: _prefetch,
  replace,
  scroll: _scroll,
  children,
  ...rest
}: AppLinkProps) {
  const url = typeof href === "string" ? href : href.pathname ?? "/";
  const isExternal =
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("mailto:") ||
    url.startsWith("tel:") ||
    url.startsWith("#") ||
    url.endsWith(".xml") ||
    url.endsWith(".txt") ||
    url.endsWith(".md") ||
    url.endsWith("/raw");

  if (isExternal) {
    return (
      <a href={url} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <RouterLink to={url} replace={replace} {...(rest as Record<string, unknown>)}>
      {children}
    </RouterLink>
  );
}
