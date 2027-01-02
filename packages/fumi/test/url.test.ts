import { describe, expect, it } from "vitest";
import { isPagePath, stripBase } from "../src/url";

describe("stripBase", () => {
  it("base を取り除く", () => {
    expect(stripBase("/sub/", "/sub/guide/a.html")).toBe("/guide/a.html");
    expect(stripBase("/", "/guide/a.html")).toBe("/guide/a.html");
  });

  it("base の外なら undefined を返す", () => {
    expect(stripBase("/sub/", "/subway/")).toBeUndefined();
  });
});

describe("isPagePath", () => {
  it.each(["/", "/guide/", "/guide/a", "/guide/a.html", "/v1.2/a"])("%s はページ", (path) => {
    expect(isPagePath(path)).toBe(true);
  });

  it.each(["/a.pdf", "/guide/a.svg"])("%s はファイル", (path) => {
    expect(isPagePath(path)).toBe(false);
  });
});
