import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import type { Root } from "hast";
import { selectAll } from "hast-util-select";
import type { Plugin } from "unified";
import type { FumiConfig } from "../config";
import { fileToUrl, rewritePath } from "../route";
import { isPagePath, withBase } from "../url";

export interface LinkOptions {
  root: string;
  base: string;
  publicDir: string;
  rewrites: FumiConfig["rewrites"];
}

export interface PageLink {
  /** Markdownに書かれたリンク */
  href: string;
  /** リンク先のページ (`/guide/index.html`) */
  page: string;
}

export interface MarkdownLinks {
  /** サイト内のページへのリンク */
  pages: PageLink[];
  /** importする画像。HTML内では`imagePlaceholder`で表す。 */
  images: string[];
}

export const imagePlaceholder = (index: number | string) => `__FUMI_IMAGE_${index}__`;

// プロトコル付き・`//`・`#`・`?`で始まるURLと空文字はそのまま出力する
const passThroughRe = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?|$)/i;
const urlRe = /^([^?#]*)(.*)$/s;

function decode(path: string) {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

export function isPublicFile(publicDir: string, path: string) {
  return publicDir !== "" && existsSync(join(publicDir, path));
}

/** Markdown内のリンクと画像を公開先のURLに変換し、`file.data.links`に記録する */
export const rehypeLinks: Plugin<[LinkOptions], Root> = function (options) {
  const { root, base, publicDir, rewrites } = options;

  return (tree, file) => {
    const source = fileToUrl(file.path, root);
    const output = rewritePath(rewrites, source);
    const links: MarkdownLinks = { pages: [], images: [] };

    for (const { properties } of selectAll("a[href]", tree)) {
      const href = String(properties.href);
      if (passThroughRe.test(href)) continue;
      const [, rawPath, suffix] = urlRe.exec(href)!;
      const path = decode(rawPath);

      if (path.endsWith(".md")) {
        const target = posix.resolve(posix.dirname(source), path);
        if (!isPublicFile(publicDir, target)) {
          const page = rewritePath(rewrites, fileToUrl(target));
          links.pages.push({ href, page });
          properties.href = withBase(base, encodeURI(page)) + suffix;
          continue;
        }
      } else if (isPagePath(path)) {
        const target = posix.resolve(posix.dirname(output), path);
        const isDirectory = /(?:^|\/)\.{0,2}$/.test(path);
        const page = isDirectory
          ? posix.join(target, "index.html")
          : target.replace(/(?:\.html)?$/, ".html");
        links.pages.push({ href, page });
      }
      if (path.startsWith("/")) properties.href = withBase(base, href);
    }

    for (const { properties } of selectAll("img[src]", tree)) {
      const src = String(properties.src);
      if (passThroughRe.test(src)) continue;
      const [path, hash = ""] = src.split(/(?=#)/);
      const specifier = decode(path);
      properties.src = imagePlaceholder(links.images.length) + hash;
      links.images.push(/^\.{0,2}\//.test(specifier) ? specifier : `./${specifier}`);
    }

    file.data.links = links;
  };
};
