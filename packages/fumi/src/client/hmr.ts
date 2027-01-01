import { markRaw, type Component } from "vue";
import type { Route } from "./router";
import type { PageData } from "./data";

/**
 * 現在マウント中のルート。ページモジュールのHMR更新を
 * リアクティブなルートへ反映するためのブリッジ。
 */
let activeRoute: Route | null = null;

/** createRouter から現在のルートを登録する（dev専用） */
export function registerHmrRoute(route: Route): void {
  activeRoute = route;
}

/**
 * ページモジュール（.md など）の `import.meta.hot.accept` から呼ばれる。
 * 更新されたモジュールが現在表示中のページなら、コンポーネントと
 * メタデータを差し替えてフルリロードなしで画面を更新する。
 */
export function __hmrUpdatePage(mod: { default?: Component; __pageData?: PageData }): void {
  if (!activeRoute || !mod.__pageData) return;
  // 現在表示中のページと一致する場合のみ反映する
  if (mod.__pageData.path !== activeRoute.data.path) return;

  activeRoute.component = mod.default ? markRaw(mod.default) : null;
  activeRoute.data = mod.__pageData;
}
