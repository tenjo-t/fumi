import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  title: "Sub Path",
  rewrites: (path) => path.replace(/\/\d+\./, "/"),
  vite: {
    base: process.env.FUMI_TEST_BASE ?? "/sub/",
    build: { assetsInlineLimit: 0 },
    ssr: { external: ["@tenjot/fumi"] },
  },
});
