import { defineLoader } from "@tenjot/fumi";

export default defineLoader({
  watch: ["toc.md"],
  load: (files, loadMarkdown) => Promise.all(files.map(loadMarkdown)),
});
