import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  ignoreDeadLinks: process.env.IGNORE_DEAD_LINKS === "true",
  vite: { ssr: { external: ["@tenjot/fumi"] } },
});
