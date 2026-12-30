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
- `npm run dev:native` — start the app in a Tauri webview (desktop)
- `npm run build:native` — build the native desktop bundle
- `npm test` — run all tests (Node's built-in test runner)
- `npm run typecheck` — type-check with `tsc --noEmit`

## Native builds (Tauri)

The same `dist/` web build runs inside a native shell powered by
[Tauri](https://tauri.app): the UI lives in the OS webview (WebView2 on
Windows, WKWebView on macOS, WebKitGTK on Linux) and a small Rust backend in
`src-tauri/` provides native capabilities. This keeps installers small (no
bundled browser) and lets the web build ship with limited features.

Prerequisites: a [Rust toolchain](https://rustup.rs) plus the OS webview
dependencies. On Debian/Ubuntu:

```sh
sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev libdbus-1-dev librsvg2-dev patchelf
```

### Platform abstraction (`src/services/platform/`)

Native-only capabilities go through this module so feature code never calls
`fetch` or touches credentials directly:

- **`httpClient.ts`** — on web, plain `fetch`; on native, the Rust
  `http_request` command performs the request, bypassing browser CORS rules
  (this unblocks CalDAV sync and the Mistral assistant, whose servers send no
  CORS headers).
- **`secureStorage.ts`** — on native, secrets live in the OS credential store
  via the Rust `save_secret`/`has_secret`/`remove_secret` commands, backed by
  the [keyring-core](https://crates.io/crates/keyring-core) ecosystem stores:
  Android Keystore, iOS Protected Data, macOS Keychain, Windows Credential
  Manager, and Linux Secret Service. On web, secrets are kept **in memory
  only** — never persisted to `localStorage`.
- **`platform.ts`** — runtime platform detection (`web` / `native`).

Secrets never reach client-side JS on native: `httpRequest` accepts an
`auth: { secretKey, header, scheme }` reference, and the Rust backend reads
the secret from the OS store and injects the header itself. The frontend only
ever sees a `hasSecret` boolean.

### Mobile builds

Credential storage on mobile uses the Android Keystore
(`android-native-keyring-store`) and iOS Protected Data
(`apple-native-keyring-store`, `protected` feature), selected per platform in
`src-tauri/src/secrets.rs`. Tauri initializes the Android JNI context itself,
so no extra Kotlin/Java code is needed. Building for mobile additionally
requires:

- **Android**: `npx tauri android init`, the Android SDK/NDK, and the Rust
  Android targets (`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`).
- **iOS**: Xcode and a provisioning profile (the Protected Data store requires
  code-signing), plus `npx tauri ios init`.

Mobile credential storage is implemented but pending on-device verification.

## Project structure

```
src/
  assets/     static assets (images, stylesheets)
  data/       data layer: models, storage, recurrence, todos
  islands/    client-side interactive Preact components
  media/      media handling (object URLs, viewer)
  pages/      page components (file-based routes)
  services/   platform abstraction (HTTP, secure storage) for web + native
tests/        node:test tests, one file per module
src-tauri/    Tauri Rust backend: native HTTP and OS credential store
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
