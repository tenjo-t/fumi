import { defineConfig } from "@tenjot/fumi";
import rehypeSlug from "rehype-slug";
import { rehypeTocData } from "./rehype-toc-data";

export default defineConfig({
  title: "Fixture",
  vite: { ssr: { external: ["@tenjot/fumi"] } },
  markdown: { rehypePlugins: [rehypeSlug, rehypeTocData] },
});
