import { describe, expect, it } from "vitest";
import { pathToPageComponentPath } from "../src/client/router";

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
