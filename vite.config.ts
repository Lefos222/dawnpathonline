// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import type { Plugin } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

/** Host that serves this project's `/__l5e/assets-v1` artwork. */
const ARTWORK_ORIGIN = process.env["BASE44_ARTWORK_ORIGIN"] ?? "https://dawnpathonline.lovable.app";

/**
 * Illustrated art is referenced through `*.asset.json` manifests whose `url` is the relative
 * path `/__l5e/assets-v1/...` — served only by Lovable's hosting edge, which the Base44 preview
 * does not sit behind, so every scene, portrait, logo and ambient track would render broken.
 * When the preview flag is set, point those manifests at the absolute artwork origin instead.
 * The flag is unset on Lovable, so hosted behaviour is unchanged.
 */
function previewArtworkPlugin(): Plugin | null {
  if (process.env["BASE44_PREVIEW_MODE"] !== "1") return null;
  const origin = ARTWORK_ORIGIN.replace(/\/+$/, "");

  return {
    name: "base44-preview-artwork",
    apply: "serve",
    enforce: "pre",
    transform(_code, id) {
      const file = id.split("?")[0] ?? "";
      if (!file.endsWith(".asset.json")) return;
      let manifest: { url?: string };
      try {
        manifest = JSON.parse(_code) as { url?: string };
      } catch {
        return;
      }
      if (!manifest.url?.startsWith("/__l5e/")) return;
      // Return JSON, not JS: Vite's json plugin still transforms this module into its ESM form.
      return { code: JSON.stringify({ ...manifest, url: `${origin}${manifest.url}` }), map: null };
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  plugins: [previewArtworkPlugin()].filter((plugin): plugin is Plugin => plugin !== null),
});
