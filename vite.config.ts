import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

// Mermaid only renders in browser useEffect; stub it in the Cloudflare Worker SSR bundle
// to keep the Worker bundle lean and well under the Workers size limit.
function ssrClientOnlyStubPlugin(): Plugin {
  const virtualId = "\0ssr-client-only-stub";
  return {
    name: "stillwater-ssr-client-only-stub",
    enforce: "pre",
    resolveId(source) {
      if (
        this.environment?.name === "ssr" &&
        (source === "mermaid" || source.endsWith("/not-found/lost-coordinate-3d"))
      ) {
        return virtualId;
      }
      return null;
    },
    load(id) {
      if (id === virtualId) {
        return "export default function ClientOnly() { return null; }";
      }
      return null;
    },
  };
}

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    ssrClientOnlyStubPlugin(),
    cloudflare({
      viteEnvironment: { name: "ssr" },
    }),
    tanstackStart(),
    tailwindcss(),
    react(),
  ],
});
