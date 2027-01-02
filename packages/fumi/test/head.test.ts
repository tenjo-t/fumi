// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";
import { nextTick, reactive } from "vue";
import { useHead } from "../src/client/head";
import type { Route } from "../src/client/router";

const description = () =>
  document.querySelector("meta[name=description]")?.getAttribute("content") ?? null;

function pageData(description?: string) {
  return { path: "/index.html", isNotFound: false, description };
}

function startOn(data: Route["data"]) {
  const route = reactive<Route>({ path: "/", component: null, data });
  useHead(route);
  return route;
}

beforeEach(() => {
  document.head.innerHTML = "";
});

it("description のないページからあるページへ遷移すると meta を追加する", async () => {
  const route = startOn(pageData());
  expect(description()).toBeNull();

  route.data = pageData("next page");
  await nextTick();

  expect(description()).toBe("next page");
});

it("description のないページへ遷移すると meta を取り除く", async () => {
  document.head.innerHTML = '<meta name="description" content="first page">';
  const route = startOn(pageData("first page"));
  expect(description()).toBe("first page");

  route.data = pageData();
  await nextTick();

  expect(description()).toBeNull();
});
