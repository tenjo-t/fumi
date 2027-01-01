import { describe, expect, it } from "vitest";
import { configToHeadConfig, resolveTitle } from "../src/client/config";
import type { ResolvedFumiConfig } from "../src/config";

describe("resolveTitle", () => {
  it("title をテンプレートに差し込む", () => {
    expect(resolveTitle({ title: "はじめに", titleTemplate: ":title | Fumi" })).toBe(
      "はじめに | Fumi",
    );
  });

  it("テンプレートがなければ title をそのまま返す", () => {
    expect(resolveTitle({ title: "はじめに" })).toBe("はじめに");
  });

  it("title がなければテンプレートを返す", () => {
    expect(resolveTitle({ titleTemplate: "Fumi" })).toBe("Fumi");
  });
});

describe("configToHeadConfig", () => {
  it("title と description を head に追加する", () => {
    const head = configToHeadConfig({ title: "A", description: "desc" });
    expect(head).toContainEqual(["title", {}, "A"]);
    expect(head).toContainEqual(["meta", { name: "description", content: "desc" }]);
  });

  it("config.head を破壊的に変更しない", () => {
    const config: ResolvedFumiConfig = {
      title: "A",
      head: [["link", { rel: "icon", href: "/favicon.ico" }]],
    };
    configToHeadConfig(config);
    configToHeadConfig(config);
    // 複数回呼んでも元の head は増えない
    expect(config.head).toHaveLength(1);
  });
});
