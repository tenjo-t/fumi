import { describe, expect, it } from "vitest";
import { createRouter, pathToPageComponentPath } from "../src/client/router";

describe("pathToPageComponentPath", () => {
  it("ルートを /__app/index.js にする", () => {
    expect(pathToPageComponentPath("/")).toBe("/__app/index.js");
  });

  it("空文字を /__app/index.js にする", () => {
    expect(pathToPageComponentPath("")).toBe("/__app/index.js");
  });

  it(".html を取り除いて .js にする", () => {
    expect(pathToPageComponentPath("/guide/a.html")).toBe("/__app/guide/a.js");
  });

  it("末尾スラッシュは index にする", () => {
    expect(pathToPageComponentPath("/guide/")).toBe("/__app/guide/index.js");
  });

  it("拡張子なしパスをそのまま .js にする", () => {
    expect(pathToPageComponentPath("/guide/a")).toBe("/__app/guide/a.js");
  });
});

describe("route.path", () => {
  it.each([
    ["/", "/"],
    ["/index.html", "/"],
    ["/guide/index.html", "/guide/"],
    ["/guide/a.html", "/guide/a.html"],
    ["/guide/my-index.html", "/guide/my-index.html"],
  ])("%s を %s にする", (path, expected) => {
    expect(createRouter({ path }).route.path).toBe(expected);
  });
});
