import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const fixture = (name: string) => resolve(packageRoot, "test/fixtures", name);

function buildSite(name: string, env: Record<string, string> = {}) {
  return spawnSync(
    process.execPath,
    [resolve(packageRoot, "node_modules/vite/bin/vite.js"), "build", "--app"],
    {
      cwd: fixture(name),
      encoding: "utf-8",
      env: { ...process.env, NODE_ENV: "production", ...env },
    },
  );
}

const readPage = (path: string, site = "site") =>
  readFileSync(resolve(fixture(site), "dist", path), "utf-8");

describe("本番ビルド", () => {
  beforeAll(() => {
    const result = buildSite("site");
    expect(result.status, result.stderr).toBe(0);
  }, 60_000);

  it("lang 未指定のページはテンプレートの lang を維持する", () => {
    expect(readPage("index.html")).toContain('<html lang="ja">');
  });

  it("frontmatter の lang で <html lang> を上書きする", () => {
    expect(readPage("english.html")).toContain('<html lang="en">');
  });

  it("本文の $ を置換パターンとして展開しない", () => {
    expect(readPage("dollar.html")).toContain("<p>body $&#x26; $' $$ $1 end</p>");
  });

  it("head の $ を置換パターンとして展開しない", () => {
    expect(readPage("dollar.html")).toContain('content="head $&#x26; $&#x27; $$ end"');
  });

  it("プラグインが file.data.page に書いた値を page.data で読める", () => {
    const html = readPage("toc.html");
    expect(html).toContain('<h2 id="first-section">First Section</h2>');
    expect(html).toContain('<a href="#first-section">First Section</a>');
    expect(html).toContain('<a href="#次の節">次の節</a>');
  });

  it("プラグインが file.data.page に書いた値を loadMarkdown の結果からも読める", () => {
    expect(readPage("index.html")).toContain("<footer>First Section, 次の節</footer>");
  });

  it("draft: true のページを出力しない", () => {
    const exists = (path: string) => existsSync(resolve(fixture("site"), "dist", path));
    expect(exists("draft.html")).toBe(false);
    expect(exists("__app/draft.js")).toBe(false);
    expect(exists("english.html")).toBe(true);
  });

  it("draft: true のページをデータローダーに渡さない", () => {
    expect(readPage("index.html")).not.toContain("Draft Section");
  });
});

it("コンポーネントの setup が失敗したら、ページ名を示してビルドを失敗させる", () => {
  const result = buildSite("broken-site");
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("error /index.md: setup failed");
}, 60_000);

describe("base を設定したビルド", () => {
  const read = (path: string) => readPage(path, "sub-path");
  const hrefOf = (html: string, text: string) =>
    new RegExp(`<a href="([^"]*)">${text}</a>`).exec(html)?.[1];
  const srcOf = (html: string, alt: string) =>
    new RegExp(`<img src="([^"]*)" alt="${alt}">`).exec(html)?.[1];

  beforeAll(() => {
    const result = buildSite("sub-path");
    expect(result.status, result.stderr).toBe(0);
  }, 60_000);

  it.each([
    ["relative", "/sub/guide/first.html#sec"],
    ["absolute", "/sub/guide/first.html?q=1"],
    ["reference", "/sub/guide/first.html"],
    ["directory", "./guide/"],
    ["html", "/sub/guide/first.html"],
    ["japanese", `/sub/${encodeURI("日本語")}.html`],
    ["file", "/sub/file.txt"],
    ["external", "https://example.com/a.md"],
    ["hash", "#home"],
  ])("%s リンクを公開先のURLにする", (text, href) => {
    expect(hrefOf(read("index.html"), text)).toBe(href);
  });

  it("rewrites で移動したページからのリンクも解決する", () => {
    expect(hrefOf(read("guide/first.html"), "home")).toBe("/sub/index.html");
  });

  it("相対画像を出力し、SSRとクライアントで同じURLを使う", async () => {
    const src = srcOf(read("guide/first.html"), "pic")!;
    expect(src).toMatch(/^\/sub\/assets\/pic-.+\.svg$/);
    expect(existsSync(resolve(fixture("sub-path"), "dist", src.slice("/sub/".length)))).toBe(true);
    const clientPage = pathToFileURL(resolve(fixture("sub-path"), "dist/__app/guide/first.js"));
    const { default: component } = await import(/* @vite-ignore */ clientPage.href);
    expect(component.render().children).toContain(`<img src="${src}" alt="pic">`);
    expect(srcOf(read("index.html"), "relative image")).toBe(src);
  });

  it("public の画像に base を付ける", () => {
    expect(srcOf(read("index.html"), "public image")).toBe("/sub/public.svg");
  });

  it("Vueコンポーネントの画像も、出力したファイルを指す", () => {
    const src = /class="logo" src="\/sub\/([^"]*)"/.exec(read("index.html"))![1];
    expect(existsSync(resolve(fixture("sub-path"), "dist", src))).toBe(true);
  });

  it.each([
    ["guide/first.html", "/sub/guide/first.html"],
    ["index.html", "/sub/"],
    ["guide/index.html", "/sub/guide/"],
  ])("%s の route.path を %s にする", (file, path) => {
    expect(read(file)).toContain(`<p class="path">${path}</p>`);
  });
});

describe("リンク切れ", () => {
  it("すべてのリンク切れを、ファイル名とともに報告してビルドを失敗させる", () => {
    const result = buildSite("dead-links");
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("index.md: ./nope.md");
    expect(result.stderr).toContain("other.md: /missing/page.html#a");
    expect(result.stderr).toContain("index.md: ./draft.md");
    expect(result.stderr).not.toContain("./other.md");
  }, 60_000);

  it("ignoreDeadLinks を指定するとビルドを続ける", () => {
    const result = buildSite("dead-links", { IGNORE_DEAD_LINKS: "true" });
    expect(result.status, result.stderr).toBe(0);
  }, 60_000);
});

it("パス以外の base はビルドを失敗させる", () => {
  const result = buildSite("sub-path", { FUMI_TEST_BASE: "./" });
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('"/" で始まるパス');
}, 60_000);

describe("Markdown内のコンポーネント", () => {
  const read = (path: string) => readPage(path, "components");
  const counter = (text: string) => `<button class="counter">${text}</button>`;

  beforeAll(() => {
    const result = buildSite("components");
    expect(result.status, result.stderr).toBe(0);
  }, 60_000);

  it("文字列とJSONの props を渡す", () => {
    const html = read("guide/index.html");
    expect(html).toContain(counter("block:3::true"));
    expect(html).toContain(`<p>Inline ${counter("inline:0:2:false")} text.</p>`);
    expect(html).toContain(`<li>item ${counter("list:0::false")}</li>`);
  });

  it("コンポーネントだけの段落を <p> で包まない", () => {
    expect(read("guide/index.html")).not.toContain(`<p>${counter("multi:5::false")}`);
    expect(read("guide/index.html")).toContain(counter("multi:5::false"));
  });

  it("スロット内のMarkdownを変換する", () => {
    expect(read("guide/index.html")).toMatch(
      /<aside class="tip">.*<p><strong>bold<\/strong> and <a href="\/index.html">home<\/a><\/p>.*<\/aside>/s,
    );
  });

  it("{{ }} とコード内のタグをそのまま表示する", () => {
    const html = read("guide/index.html");
    expect(html).toContain("<h1>Price {{ 1 + 1 }}</h1>");
    expect(html).toContain("<code>&lt;Counter /&gt;</code>");
    expect(html).toContain("@click=&quot;x&quot; /&gt; {{ y }}");
  });

  it("画像と独自要素を出力する", () => {
    const html = read("guide/index.html");
    const src = /<img src="\/([^"]*)" alt="pic">/.exec(html)![1];
    expect(existsSync(resolve(fixture("components"), "dist", src))).toBe(true);
    expect(html).toContain("<my-element>custom</my-element>");
  });

  it("ページだけで使うコンポーネントのCSSを、どのページからも読み込む", () => {
    for (const page of ["index.html", "guide/index.html"]) {
      const hrefs = [...read(page).matchAll(/<link rel="stylesheet"[^>]*href="\/([^"]*)"/g)];
      expect(hrefs.map(([, href]) => read(href)).join()).toContain(".counter{");
    }
  });

  it("宣言していないコンポーネントがあると、ビルドを失敗させる", () => {
    const result = buildSite("undeclared");
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("index.md");
    expect(result.stderr).toContain("<Nope>");
  }, 60_000);
});
