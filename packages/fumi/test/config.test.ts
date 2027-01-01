import { describe, expect, it } from "vitest";
import { resolveFumiConfig } from "../src/config";

describe("resolveFumiConfig", () => {
  it("page の title が global より優先される", () => {
    const r = resolveFumiConfig({ title: "Global" }, { title: "Page" });
    expect(r.title).toBe("Page");
  });

  it("page に title がなければ global を使う", () => {
    const r = resolveFumiConfig({ title: "Global" }, {});
    expect(r.title).toBe("Global");
  });

  it("title があり :title を含むテンプレートは保持される", () => {
    const r = resolveFumiConfig({ titleTemplate: ":title | Fumi" }, { title: "A" });
    expect(r.titleTemplate).toBe(":title | Fumi");
  });

  it("title がなく :title を含むテンプレートは無効化される", () => {
    const r = resolveFumiConfig({ titleTemplate: ":title | Fumi" }, {});
    expect(r.titleTemplate).toBeUndefined();
  });

  it(":title を含まないテンプレートは（title があっても）無効化される", () => {
    const r = resolveFumiConfig({ titleTemplate: "Fumi" }, { title: "A" });
    expect(r.titleTemplate).toBeUndefined();
  });

  it("page の titleTemplate: false はテンプレートを無効化する", () => {
    const r = resolveFumiConfig(
      { titleTemplate: ":title | Fumi" },
      { title: "A", titleTemplate: false },
    );
    expect(r.titleTemplate).toBeUndefined();
  });

  it("global と page の head を結合する", () => {
    const r = resolveFumiConfig(
      { head: [["link", { rel: "icon", href: "/a" }]] },
      { head: [["meta", { name: "x", content: "y" }]] },
    );
    expect(r.head).toEqual([
      ["link", { rel: "icon", href: "/a" }],
      ["meta", { name: "x", content: "y" }],
    ]);
  });

  it("head が空なら undefined を返す", () => {
    const r = resolveFumiConfig({}, {});
    expect(r.head).toBeUndefined();
  });

  it("lang は page が global より優先される", () => {
    expect(resolveFumiConfig({ lang: "ja" }, { lang: "en" }).lang).toBe("en");
    expect(resolveFumiConfig({ lang: "ja" }, {}).lang).toBe("ja");
  });
});
