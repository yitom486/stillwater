import { bindings, defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  worker: {
    name: "stillwater",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/server.ts",
    assets: {
      htmlHandling: "none",
    },
    observability: {
      enabled: true,
    },
    env: {
      SITE_URL: bindings.text("https://ty1547.com"),
      DB: bindings.d1({
        name: "stillwater-db",
      }),
    },
  },
});
