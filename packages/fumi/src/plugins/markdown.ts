import { relative } from "node:path";
import type { Plugin } from "vite";
import { type PluggableList, type Plugin as UnifiedPlugin, unified } from "unified";
import type { Root } from "hast";
import { select } from "hast-util-select";
import { toText } from "hast-util-to-text";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import matter from "gray-matter";
import type { PageData } from "../client/data";
import { type FumiConfig, resolveFumiConfig } from "../config";
import { collectPublishedPages, fileToUrl, rewritePath } from "../route";
import { compileComponents, readComponents, rehypeComponents } from "./components";
import { imagePlaceholder, isPublicFile, type MarkdownLinks, rehypeLinks } from "./links";

export interface MarkdownOptions {
  /** remark-parse の後に適用する remark プラグイン */
  remarkPlugins?: PluggableList;
  /** remark-rehype の後に適用する rehype プラグイン */
  rehypePlugins?: PluggableList;
}

const extractTitle: UnifiedPlugin<[], Root> = function () {
  return (tree, file) => {
    const node = select("h1", tree);
    if (node) {
      file.data.title = toText(node);
    }
  };
};

export function createProcessor(options: MarkdownOptions = {}) {
  let remark = unified().use(remarkParse);
  if (options.remarkPlugins?.length) remark = remark.use(options.remarkPlugins);
  let rehype = remark.use(remarkRehype, { allowDangerousHtml: true });
  if (options.rehypePlugins?.length) rehype = rehype.use(options.rehypePlugins);
  rehype.use(extractTitle);
  return rehype.use(rehypeStringify, { allowDangerousHtml: true });
}

export function markdown(options: MarkdownOptions, fumiConfig: FumiConfig): Plugin {
  let processor: ReturnType<typeof createProcessor>;
  let root: string;
  let publicDir: string;
  let isServe = false;
  let pages = new Set<string>();
  let deadLinks: string[] = [];
  return {
    name: "fumi:markdown",
    configResolved(config) {
      root = config.root;
      publicDir = config.publicDir;
      isServe = config.command === "serve";
      processor = createProcessor(options)
        .use(rehypeLinks, {
          root,
          base: config.base,
          publicDir,
          rewrites: fumiConfig.rewrites,
        })
        .use(rehypeComponents);
    },
    async buildStart() {
      if (isServe) return;
      deadLinks = [];
      pages = new Set(
        (await collectPublishedPages(root)).map((p) => rewritePath(fumiConfig.rewrites, p)),
      );
    },
    buildEnd(error) {
      if (error || fumiConfig.ignoreDeadLinks || !deadLinks.length) return;
      this.error(`Found ${deadLinks.length} dead link(s):\n  ${deadLinks.sort().join("\n  ")}`);
    },
    transform: {
      filter: { id: /\.md$/ },
      async handler(source, id) {
        const { content, data: frontmatter } = matter(source);
        const components = readComponents(frontmatter);
        const names = Object.keys(components);
        const file = await processor.process({
          value: content,
          path: id,
          data: { components: names },
        });
        const links = file.data.links as MarkdownLinks;
        if (!isServe) {
          for (const { href, page } of links.pages) {
            if (pages.has(page) || isPublicFile(publicDir, page)) continue;
            deadLinks.push(`${relative(root, id)}: ${href}`);
          }
        }

        const html = `<div class="fumi-markdown-content">${file.toString()}</div>`;
        const render = names.length
          ? `${compileComponents(html, id, names)}
const components = { ${names.map((name, i) => `${name}: _component_${i}`).join(", ")} };
export default { components, render };`
          : `import { createStaticVNode } from "vue";
export default { render: () => createStaticVNode(${JSON.stringify(html)}, 1) };`;

        const imports = [
          ...Object.values(components).map((path, i) => [`_component_${i}`, path]),
          ...links.images.map((path, i) => [`_image_${i}`, path]),
        ].map(([name, path]) => `import ${name} from ${JSON.stringify(path)};\n`);
        const code = links.images.reduce(
          (code, _, i) => code.replaceAll(imagePlaceholder(i), `" + _image_${i} + "`),
          render,
        );

        const pageConfig: FumiConfig = { ...frontmatter };
        if (pageConfig.title == null && file.data.title != null) {
          pageConfig.title = file.data.title as string;
        }
        const resolvedConfig = resolveFumiConfig(fumiConfig, pageConfig);
        const path = rewritePath(fumiConfig.rewrites, fileToUrl(id, root));

        const data: PageData = {
          path,
          isNotFound: path === "/404.html",
          frontmatter,
          data: file.data.page as PageData["data"],
          ...resolvedConfig,
        };

        const hmr = isServe
          ? `
import { __hmrUpdatePage } from "@tenjot/fumi/client";
if (import.meta.hot) {
  import.meta.hot.accept((mod) => { if (mod) __hmrUpdatePage(mod); });
}`
          : "";

        return `${imports.join("")}${code}
export const __pageData = JSON.parse(${JSON.stringify(JSON.stringify(data))})${hmr}`;
      },
    },
  };
}
