import { bindings, defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  worker: {
    name: "stillwater",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/server.ts",
    domains: ["ty1547.com", "www.ty1547.com"],
    assets: {
      htmlHandling: "none",
    },
    observability: {
      enabled: true,
      headSamplingRate: 1,
      issues: {
        enabled: true,
      },
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        headSamplingRate: 1,
        persist: true,
      },
    },
    env: {
      SITE_URL: bindings.text("https://ty1547.com"),
      DB: bindings.d1({
        id: "dfe39a1f-0013-4ab8-92c4-61a997e2e61d",
        name: "stillwater-db",
      }),
    },
  },
});
