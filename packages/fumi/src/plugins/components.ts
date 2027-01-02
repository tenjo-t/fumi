import type { Element, Root, RootContent } from "hast";
import type { Plugin } from "unified";
import { compileTemplate, type CompilerOptions } from "vue/compiler-sfc";

type NodeTransform = NonNullable<CompilerOptions["nodeTransforms"]>[number];
type TemplateNode = Parameters<NodeTransform>[0];

// @vue/compiler-core の NodeTypes / ElementTypes のうち使うもの
const ROOT = 0;
const ELEMENT = 1;
const DIRECTIVE = 7;
const COMPONENT = 1;

const componentNameRe = /^[A-Z]\w*$/;
// 引用符の中の `>` をタグの終わりと間違えないよう、属性も読む
const componentTagRe = /<(\/?)([A-Z]\w*)(?=[\s/>])(?:"[^"]*"|'[^']*'|[^"'>])*?(\/?)>/g;
// `<DIV>`のような大文字のHTMLは、未宣言のコンポーネントとみなさない
const undeclaredRe = /^[A-Z]\w*[a-z]/;
const commentRe = /<!--.*?-->/gs;

/** frontmatterの`components`（コンポーネント名とimport元の対応）を読む */
export function readComponents(frontmatter: Record<string, unknown>): Record<string, string> {
  const components = frontmatter.components ?? {};
  if (typeof components !== "object" || Array.isArray(components)) {
    throw new Error("components には「名前: パス」の形でコンポーネントを書いてください");
  }
  for (const [name, path] of Object.entries(components)) {
    if (!componentNameRe.test(name)) {
      throw new Error(`components の名前は大文字で始めてください: ${name}`);
    }
    if (typeof path !== "string") {
      throw new Error(`components の ${name} にはパスを文字列で書いてください`);
    }
  }
  return components as Record<string, string>;
}

function componentTags(html: string) {
  return [...html.replace(commentRe, "").matchAll(componentTagRe)].map(
    ([, close, name, selfClose]) => ({ name, depth: close ? -1 : selfClose ? 0 : 1 }),
  );
}

/** 空白を除いて、コンポーネントとその中身だけでできた段落か */
function hasOnlyComponents(paragraph: Element) {
  let depth = 0;
  let found = false;
  for (const child of paragraph.children as RootContent[]) {
    const tags = child.type === "raw" ? componentTags(child.value) : [];
    const isBlank = child.type === "text" && !child.value.trim();
    if (!tags.length && !isBlank && depth === 0) return false;
    for (const tag of tags) {
      found = true;
      depth += tag.depth;
    }
  }
  return found && depth === 0;
}

/**
 * 宣言のないコンポーネントをエラーにし、コンポーネントだけの段落から`<p>`を外す。
 * `<p>`の中にブロック要素があると、ブラウザが`<p>`を閉じてhydrationがずれるため。
 */
export const rehypeComponents: Plugin<[], Root> = function () {
  return (tree, file) => {
    const names = file.data.components as string[];

    const visit = (node: Root | Element) => {
      const children = (node.children as RootContent[]).flatMap<RootContent>((child) => {
        if (child.type === "raw") {
          const unknown = componentTags(child.value).find(
            ({ name }) => !names.includes(name) && undeclaredRe.test(name),
          );
          if (unknown) {
            throw new Error(`<${unknown.name}> がfrontmatterの components に宣言されていません`);
          }
        }
        if (child.type !== "element") return [child];
        visit(child);
        return child.tagName === "p" && hasOnlyComponents(child) ? child.children : [child];
      });
      node.children = children as typeof node.children;
    };
    visit(tree);
  };
};

function isJson(source: string | undefined) {
  try {
    JSON.parse(source ?? "");
    return true;
  } catch {
    return false;
  }
}

/** コンポーネントと、JSONの値を渡す`:prop`だけを許可する */
function assertSupported(node: TemplateNode, names: string[]) {
  if (node.type === ELEMENT) {
    const isComponent = node.tagType === COMPONENT;
    if (isComponent && !names.includes(node.tag)) {
      throw new Error(`<${node.tag}> がfrontmatterの components に宣言されていません`);
    }
    for (const prop of node.props) {
      if (prop.type !== DIRECTIVE) continue;
      const source = prop.loc.source;
      if (!isComponent || prop.name !== "bind" || !prop.arg) {
        throw new Error(`Markdownでは使えない構文です: <${node.tag} ${source}>`);
      }
      if (!isJson(prop.exp?.loc.source)) {
        throw new Error(`props にはJSONの値だけを書けます: <${node.tag} ${source}>`);
      }
    }
  }
  if (node.type === ROOT || node.type === ELEMENT) {
    for (const child of node.children) assertSupported(child, names);
  }
}

/** コンポーネントを含むHTMLを、`render`をexportするコードに変換する */
export function compileComponents(html: string, id: string, names: string[]): string {
  const { code, errors } = compileTemplate({
    source: html,
    filename: id,
    id,
    transformAssetUrls: false,
    compilerOptions: {
      // `{{ }}`を文字として扱う。NULはMarkdownの出力に現れない。
      delimiters: ["\0", "\0"],
      isCustomElement: (tag) => !names.includes(tag) && !undeclaredRe.test(tag),
      nodeTransforms: [
        // `v-if`などは変換の途中で消えるため、子を変換する前に木全体を検査する
        (node) => {
          if (node.type === ROOT) assertSupported(node, names);
        },
      ],
    },
  });
  if (errors.length) {
    const messages = errors.map((e) => {
      if (typeof e === "string") return e;
      const offset = "loc" in e ? e.loc?.start.offset : undefined;
      // 位置は変換後のHTMLのものなので、行番号の代わりに該当箇所を示す
      return offset == null
        ? e.message
        : `${e.message}: ${html.slice(offset, offset + 60).split("\n")[0]}`;
    });
    throw new Error(messages.join("\n"));
  }
  return code;
}
