import { describe, expect, it } from "vitest";
import { setHtmlLang } from "../src/utils";

describe("setHtmlLang", () => {
  it("既存の lang 属性を置き換える", () => {
    expect(setHtmlLang('<html lang="ja">', "en")).toBe('<html lang="en">');
  });

  it("lang 属性がなければ追加する", () => {
    expect(setHtmlLang("<html>", "en")).toBe('<html lang="en">');
  });

  it("他の属性を保持したまま lang を追加する", () => {
    expect(setHtmlLang('<html data-theme="dark">', "en")).toBe(
      '<html data-theme="dark" lang="en">',
    );
  });

  it("lang が未指定ならそのまま返す", () => {
    const html = '<html lang="ja">';
    expect(setHtmlLang(html, undefined)).toBe(html);
  });
});
