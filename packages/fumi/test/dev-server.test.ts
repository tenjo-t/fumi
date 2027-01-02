import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type ViteDevServer } from "vite";

const fixtures = fileURLToPath(new URL("fixtures", import.meta.url));
let site: string;
let server: ViteDevServer;
let origin: string;

beforeAll(async () => {
  // テスト中にMarkdownを編集するため、コピーしたサイトで動かす
  site = mkdtempSync(`${fixtures}/tmp-`);
  cpSync(`${fixtures}/site`, site, {
    recursive: true,
    filter: (path) => !path.endsWith("/dist"),
  });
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

afterAll(async () => {
  await server?.close();
  rmSync(site, { recursive: true });
});

const fetchPage = async (path: string) =>
  (await fetch(origin + path, { headers: { accept: "text/html" } })).text();

it("404.md のないサイトでも、ページが読み込むFumiのモジュールをすべて配信できる", async () => {
  const entry = /src="([^"]*html-proxy[^"]*)"/
    .exec(await fetchPage("/"))![1]
    .replaceAll("&amp;", "&");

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

it("データローダーの watch をサイトのルート基準で解決する", async () => {
  expect(process.cwd()).not.toBe(site);
  expect(await fetchPage("/")).toContain("First Section, 次の節</footer>");
});

it("draft: true のページも dev では表示し、データローダーに渡す", async () => {
  const res = await fetch(`${origin}/draft.html`, { headers: { accept: "text/html" } });
  expect(res.status).toBe(200);
  expect(await res.text()).toContain("<footer>Draft Section</footer>");
});

it("watch に一致するMarkdownを編集すると、SSRとクライアントの両方のデータを更新する", async () => {
  const clientData = async () => (await fetch(`${origin}/.fumi/toc.data.ts`)).text();
  expect(await fetchPage("/")).not.toContain("Edited Section");
  expect(await clientData()).not.toContain("Edited Section");

  writeFileSync(`${site}/toc.md`, "# Toc\n\n## Edited Section\n");

  await vi.waitFor(async () => expect(await clientData()).toContain("Edited Section"), 5_000);
  await vi.waitFor(async () => expect(await fetchPage("/")).toContain("Edited Section"), 5_000);
}, 15_000);

describe("base を設定した dev サーバー", () => {
  let subServer: ViteDevServer;
  let subOrigin: string;
  const get = (path: string, accept = "text/html") =>
    fetch(subOrigin + path, { headers: { accept } });

  beforeAll(async () => {
    const root = `${fixtures}/sub-path`;
    subServer = await createServer({
      root,
      configFile: `${root}/vite.config.ts`,
      logLevel: "silent",
      optimizeDeps: { noDiscovery: true },
      server: { host: "127.0.0.1", port: 0 },
    });
    await subServer.listen();
    subOrigin = new URL(subServer.resolvedUrls!.local[0]).origin;
  }, 60_000);

  afterAll(() => subServer?.close());

  it.each([
    ["/sub/", "<h1>Home</h1>"],
    ["/sub/guide/first.html", "<h1>First</h1>"],
    [`/sub/${encodeURI("日本語")}.html`, "<h1>日本語</h1>"],
  ])("%s でページを返す", async (path, heading) => {
    const res = await get(path);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(heading);
  });

  it("存在しないページは 404 を返す", async () => {
    expect((await get("/sub/nope.html")).status).toBe(404);
  });

  it("rewrites したページのモジュールを返す", async () => {
    const res = await get("/sub/__app/guide/first.js", "*/*");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
  });

  it("Markdownの画像を表示できる", async () => {
    const html = await (await get("/sub/")).text();
    const images = [...html.matchAll(/<img src="([^"]*)"/g)].map(([, src]) => src);
    expect(images).toHaveLength(2);
    for (const src of images) {
      expect((await get(src, "image/*")).headers.get("content-type")).toBe("image/svg+xml");
    }
  });
});
