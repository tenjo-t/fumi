import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  title: "Undeclared",
  vite: {
    build: { assetsInlineLimit: 0 },
    ssr: { external: ["@tenjot/fumi"] },
  },
});
