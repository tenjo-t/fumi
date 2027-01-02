import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  title: "Components",
  vite: {
    build: { assetsInlineLimit: 0 },
    ssr: { external: ["@tenjot/fumi"] },
  },
});
