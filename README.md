# Muninn

Muninn is a personal organization app built with **Preact**, **TypeScript**, and the
[**noxt**](https://github.com/Billuc/noxt) framework. It is centered around two concepts:
**boards** (pages about a topic) and **blocks** (typed pieces of content on a board —
notes, todos, events, media, and more).

Noxt prerenders pages on the server and ships small "islands" of interactivity to the
browser, so pages stay lightweight. Shared client-side state uses
[@preact/signals](https://github.com/preactjs/signals).

## Commands

Prerequisites: Node.js + npm (or Bun), then `npm install`.

- `npm run dev` — start the dev server (default port 3000)
- `npm run build` — prerender pages and bundle islands for production
- `npm test` — run all tests (Node's built-in test runner)
- `npm run typecheck` — type-check with `tsc --noEmit`

## Project structure

```
src/
  assets/     static assets (images, stylesheets)
  data/       data layer: models, storage, recurrence, todos
  islands/    client-side interactive Preact components
  media/      media handling (object URLs, viewer)
  pages/      page components (file-based routes)
tests/        node:test tests, one file per module
build.ts      production build script
serve.ts      dev server script
docs/         feature docs and screenshots
```

See [AGENTS.md](AGENTS.md) for coding guidelines and conventions.

## Recommended IDE setup

- [VS Code](https://code.visualstudio.com/) with the
  [Preact DevTools](https://preactjs.com/guide/v10/debugging/) browser extension for
  debugging islands.
- Type checking works out of the box with `npm run typecheck`. The JSX factory is
  `h`/`Fragment` from Preact (configured in `tsconfig.json`).
