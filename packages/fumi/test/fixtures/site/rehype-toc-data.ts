import type { Root } from "hast";
import { toString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

export function rehypeTocData() {
  return (tree: Root, file: VFile) => {
    const toc: { id: string; text: string }[] = [];
    visit(tree, "element", (node) => {
      if (node.tagName === "h2") {
        toc.push({ id: String(node.properties.id), text: toString(node) });
      }
    });
    file.data.page = { ...(file.data.page as object), toc };
  };
}
