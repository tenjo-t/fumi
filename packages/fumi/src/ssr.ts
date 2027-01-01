import type { Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { createApp } from "./client/app";
import type { PageData } from "./client/data";

/** FumiをSSR用にレンダリングする */
export async function render(root: Component, path: string, component: Component, data: PageData) {
  const { app } = createApp(root, { path, component, data });
  // 既定では本番のVueは例外をログに出すだけで、空のページが出力されてしまう
  app.config.throwUnhandledErrorInProduction = true;
  return await renderToString(app);
}
