# Fumi

A static site generator for Vue + remark, built on Vite.

- Each Markdown file becomes an HTML page.
- Markdown is processed by remark and rehype, so you can use unified plugins.
- Your layout is a Vue component in `.fumi/App.vue`.
- Page navigation uses the browser's [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API). Plain `<a>` links work without a router component.

Fumi is at an early stage. Minor versions may contain breaking changes.

## Install

```sh
npm install @tenjot/fumi vite vue
```

Fumi requires Vite 8.1.7 or later and Vue 3.5.42 or later.

## Get started

Create `vite.config.ts`:

```ts
import { defineConfig } from "@tenjot/fumi";

export default defineConfig({
  title: "My Site",
});
```

Then add `.fumi/index.html`, `.fumi/App.vue`, and `index.md`. The [getting started guide](https://github.com/tenjo-t/fumi/blob/main/docs/guide/0.getting-started.md) (Japanese) shows the contents of each file.

```sh
npx vite              # start the dev server
npx vite build --app  # write the site to dist/
```

## Documentation

The [documentation](https://github.com/tenjo-t/fumi/tree/main/docs) is in Japanese. See the [changelog](https://github.com/tenjo-t/fumi/blob/main/packages/fumi/CHANGELOG.md) for changes between versions.

## License

MIT
