/** `/`から始まるサイト内のパスに`base`を付ける */
export function withBase(base: string, path: string): string {
  return base.slice(0, -1) + path;
}

/** pathnameから`base`を取り除き、`/`から始まるパスを返す。`base`の外なら`undefined`。 */
export function stripBase(base: string, pathname: string): string | undefined {
  return pathname.startsWith(base) ? pathname.slice(base.length - 1) : undefined;
}

/** ページのパスか。`.html`か拡張子なしをページとし、それ以外はファイルとして扱う。 */
export function isPagePath(pathname: string): boolean {
  return !/\.[^./]+$/.test(pathname) || pathname.endsWith(".html");
}
