import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";

const site = fileURLToPath(new URL("fixtures/site", import.meta.url));
let server: ViteDevServer;
let origin: string;

beforeAll(async () => {
  server = await createServer({
    root: site,
    configFile: `${site}/vite.config.ts`,
    logLevel: "silent",
    // 依存の最適化が終わる前にcloseすると、Viteが完了を待ち続けて止まらない
    optimizeDeps: { noDiscovery: true },
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  origin = new URL(server.resolvedUrls!.local[0]).origin;
}, 60_000);

afterAll(() => server.close());

it("404.md のないサイトでも、ページが読み込むFumiのモジュールをすべて配信できる", async () => {
  const page = await fetch(`${origin}/`, { headers: { accept: "text/html" } });
  const entry = /src="([^"]*html-proxy[^"]*)"/.exec(await page.text())![1];

  const statuses = new Map<string, number>();
  async function load(path: string) {
    if (statuses.has(path)) return;
    const res = await fetch(origin + path);
    statuses.set(path, res.status);
    const code = await res.text();
    for (const [, dep] of code.matchAll(/(?:from|import)\s*"(\/[^"]+)"/g)) {
      if (dep.includes("/fumi/dist/")) await load(dep);
    }
  }
  await load(entry);

  expect([...statuses.keys()].some((path) => path.includes("/router-"))).toBe(true);
  expect([...statuses].filter(([, status]) => status !== 200)).toEqual([]);
}, 30_000);
