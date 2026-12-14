import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultViewTransition: {
      types: ({ pathChanged }) => {
        if (!pathChanged) return false;
        if (typeof window !== "undefined") {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return false;
          }
          if (document.documentElement.dataset.vt === "theme") {
            return false;
          }
        }
        return ["route-change"];
      },
    },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
