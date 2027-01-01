import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  title: "Fixture",
  vite: { ssr: { external: ["@tenjot/fumi"] } },
});
