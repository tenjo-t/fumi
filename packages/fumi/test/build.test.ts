import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const fixture = (name: string) => resolve(packageRoot, "test/fixtures", name);

function buildSite(name: string) {
  return spawnSync(
    process.execPath,
    [resolve(packageRoot, "node_modules/vite/bin/vite.js"), "build", "--app"],
    {
      cwd: fixture(name),
      encoding: "utf-8",
      env: { ...process.env, NODE_ENV: "production" },
    },
  );
}

const readPage = (path: string) => readFileSync(resolve(fixture("site"), "dist", path), "utf-8");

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
});

it("コンポーネントの setup が失敗したら、ページ名を示してビルドを失敗させる", () => {
  const result = buildSite("broken-site");
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("error /index.md: setup failed");
}, 60_000);
