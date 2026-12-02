import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "components/index": "src/components/index.ts",
    "lib/index": "src/lib/index.ts",
    "pages/index": "src/pages/index.ts",
    "store/index": "src/store/index.ts",
    "providers/index": "src/providers/index.ts",
    "guards/index": "src/guards/index.ts",
    "layouts/index": "src/layouts/index.ts",
    "types/index": "src/types/index.ts",
    "hooks/index": "src/hooks/index.ts",
    "utils/index": "src/utils/index.ts",
    "models/index": "src/models/index.ts",
    "observability/index": "src/observability/index.ts",
    "i18n/index": "src/i18n/index.ts",
    "eslint/index": "src/eslint/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  splitting: true,
  loader: {
    ".svg": "dataurl",
    ".png": "dataurl",
    ".jpg": "dataurl",
    ".jpeg": "dataurl",
    ".gif": "dataurl",
    ".webp": "dataurl",
  },
  external: [
    "react",
    "react-dom",
    "react-router",
    "zustand",
    "zustand/middleware",
    "@tanstack/react-query",
    "nuqs",
  ],
  // The opt-in frosted stylesheet ships as plain CSS next to the bundles
  // (`@seliseblocks/genesis-os/frosted.css`); tsup only bundles JS, so copy it.
  onSuccess:
    "node -e \"require('fs').copyFileSync('src/styles/frosted.css','dist/frosted.css')\"",
  esbuildOptions(options) {
    options.banner = {
      js: '"use client"',
    };
  },
});
