import { defineConfig } from "@tenjot/fumi";
import tailwindcss from "@tailwindcss/vite";
import remarkShikiHighlight from "@tenjot/remark-shiki-highlight";

export default defineConfig({
  title: "Fumi",
  titleTemplate: ":title | Fumi",
  description: "A static site generator for Vue + remark",
  rewrites(path) {
    return path.replace(/\/\d+\.(.*\.html$)/, "/$1");
  },
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ["@tenjot/fumi"],
    },
  },
  markdown: {
    remarkPlugins: [[remarkShikiHighlight, { theme: "catppuccin-mocha" }]],
  },
});
