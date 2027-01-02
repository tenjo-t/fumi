import { describe, expect, it } from "vitest";
import { compileComponents, readComponents } from "../src/plugins/components";

describe("readComponents", () => {
  it("frontmatter の宣言を読む", () => {
    expect(readComponents({ components: { Counter: "./Counter.vue" } })).toEqual({
      Counter: "./Counter.vue",
    });
    expect(readComponents({})).toEqual({});
  });

  it.each([
    ["配列", ["./Counter.vue"]],
    ["大文字で始まらない名前", { counter: "./Counter.vue" }],
    ["文字列でないパス", { Counter: 1 }],
  ])("%s はエラーにする", (_, components) => {
    expect(() => readComponents({ components })).toThrow("components");
  });
});

describe("compileComponents", () => {
  const compile = (html: string) => compileComponents(html, "/index.md", ["Counter"]);

  it.each([
    '<Counter label="a" :initial="3" />',
    `<Counter :items='["a", {"b": null}]' />`,
    "<Counter><b>slot</b></Counter>",
    "<my-element>custom</my-element>",
    "<DIV>html</DIV>",
  ])("%s を変換できる", (html) => {
    expect(() => compile(html)).not.toThrow();
  });

  it.each([
    ['<Counter :initial="1 + 1" />', ":initial"],
    ['<Counter :initial="count" />', ":initial"],
    ["<Counter :initial />", ":initial"],
    ['<Counter @click="x" />', "@click"],
    ['<Counter v-if="x" />', "v-if"],
    ['<Counter v-for="x in 3" />', "v-for"],
    ["<Counter><template #name>x</template></Counter>", "#name"],
    ['<div v-if="x">a</div>', "v-if"],
    ['<p :title="1">a</p>', ":title"],
    ["<Teleport>a</Teleport>", "<Teleport>"],
    ["<Counter>", "Counter"],
  ])("%s はエラーにする", (html, message) => {
    expect(() => compile(html)).toThrow(message);
  });
});
