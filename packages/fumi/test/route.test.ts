import { describe, expect, it } from "vitest";
import { cleanUrl, fileToUrl, rewritePath } from "../src/route";

describe("cleanUrl", () => {
  it("クエリ文字列を除去する", () => {
    expect(cleanUrl("/guide/a.html?v=2")).toBe("/guide/a.html");
  });

  it("ハッシュを除去する", () => {
    expect(cleanUrl("/guide/a.html#section")).toBe("/guide/a.html");
  });

  it("クエリもハッシュもなければそのまま返す", () => {
    expect(cleanUrl("/guide/a.html")).toBe("/guide/a.html");
  });
});

describe("fileToUrl", () => {
  it("相対 .md パスを先頭スラッシュ付きの .html URL にする", () => {
    expect(fileToUrl("guide/a.md")).toBe("/guide/a.html");
  });

  it("root を取り除く", () => {
    expect(fileToUrl("/project/guide/a.md", "/project")).toBe("/guide/a.html");
  });

  it("バックスラッシュを / に正規化する", () => {
    expect(fileToUrl("guide\\a.md")).toBe("/guide/a.html");
  });
});

describe("rewritePath", () => {
  it("rewrite 関数が値を返せばそれを使う", () => {
    const rewrite = (p: string) => p.replace(/\/\d+\./, "/");
    expect(rewritePath(rewrite, "/guide/0.a.html")).toBe("/guide/a.html");
  });

  it("rewrite が undefined を返せば元のパスを使う", () => {
    expect(rewritePath(() => undefined, "/guide/a.html")).toBe("/guide/a.html");
  });

  it("rewrite 未指定なら元のパスを返す", () => {
    expect(rewritePath(undefined, "/guide/a.html")).toBe("/guide/a.html");
  });
});
