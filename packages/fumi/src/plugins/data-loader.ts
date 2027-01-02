import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { type Plugin, loadConfigFromFile, normalizePath } from "vite";
import { glob } from "tinyglobby";
import pm from "picomatch";
import matter from "gray-matter";
import type { PageData } from "../client/data";
import type { DataLoader } from "../content-loader";
import { type FumiConfig, resolveFumiConfig } from "../config";
import { createProcessor, MarkdownOptions } from "./markdown";
import { fileToUrl, isDraft, rewritePath } from "../route";

export function dataLoader(markdownOptions: MarkdownOptions, config: FumiConfig): Plugin {
  const depToLoaderModuleIdsMap = new Map<string, Set<string>>();
  const idToLoaderModulesMap = new Map<string, DataLoader<unknown>>();

  const processor = createProcessor(markdownOptions);
  async function loadMarkdown(root: string, file: string) {
    const src = await readFile(file, "utf-8");
    const { content, data: frontmatter } = matter(src);
    const vfile = await processor.process({ value: content, path: file });

    const pageConfig: FumiConfig = { ...frontmatter };
    if (pageConfig.title == null && vfile.data.title != null) {
      pageConfig.title = vfile.data.title as string;
    }
    const resolvedConfig = resolveFumiConfig(config, pageConfig);

    const path = fileToUrl(file, root);

    return {
      path: rewritePath(config.rewrites, path),
      isNotFound: false,
      ...resolvedConfig,
      frontmatter,
      data: vfile.data.page as PageData["data"],
    };
  }

  return {
    name: "fumi:data-loader",

    sharedDuringBuild: true,

    load: {
      filter: { id: /\.data\.[tj]s$/ },
      async handler(id) {
        const root = this.environment.config.root;
        const isBuild = this.environment.config.command === "build";

        let loader: DataLoader<unknown>;
        const existing = idToLoaderModulesMap.get(id);
        if (existing) {
          loader = existing;
        } else {
          // tsをコンパイルしてインポートするために利用
          const res = await loadConfigFromFile({} as any, id);

          if (!res?.config) return null;

          if (!isBuild) {
            for (const dep of res.dependencies) {
              const depPath = normalizePath(resolve(dep));
              let set = depToLoaderModuleIdsMap.get(depPath);
              if (!set) {
                depToLoaderModuleIdsMap.set(depPath, (set = new Set()));
              }
              set.add(id);
            }
          }

          loader = res.config as DataLoader<unknown>;
          if (!isBuild) {
            idToLoaderModulesMap.set(id, loader);
          }
        }

        let data;
        if (loader.watch) {
          let watchFiles = (
            await glob(loader.watch, {
              cwd: root,
              absolute: true,
              expandDirectories: true,
              ignore: ["**/node_modules/**", "**/.fumi/**"],
            })
          ).sort();
          if (isBuild) {
            const drafts = await Promise.all(watchFiles.map(isDraft));
            watchFiles = watchFiles.filter((_, i) => !drafts[i]);
          }
          data = await loader.load(watchFiles, (file) => loadMarkdown(root, file));
        } else {
          data = await loader.load();
        }

        if (!isBuild) {
          idToLoaderModulesMap.set(id, loader);
        }

        const result = `export const data = JSON.parse(${JSON.stringify(JSON.stringify(data))})`;

        return result;
      },
    },
    hotUpdate({ file, modules: existingMods }) {
      const modules = [];
      const normalizedFile = normalizePath(file);
      const relativeFile = normalizePath(relative(this.environment.config.root, file));

      if (depToLoaderModuleIdsMap.has(normalizedFile)) {
        for (const id of depToLoaderModuleIdsMap.get(normalizedFile) ?? []) {
          idToLoaderModulesMap.delete(id);
          const mod = this.environment.moduleGraph.getModuleById(id);
          if (mod) modules.push(mod);
        }
      }

      for (const [id, loader] of idToLoaderModulesMap.entries()) {
        if (
          loader.watch?.some((pattern) =>
            pm(pattern)(isAbsolute(pattern) ? normalizedFile : relativeFile),
          )
        ) {
          const mod = this.environment.moduleGraph.getModuleById(id);
          if (mod) modules.push(mod);
        }
      }

      return modules.length ? [...existingMods, ...modules] : undefined;
    },
  };
}
