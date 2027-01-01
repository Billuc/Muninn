# Muninn

Muninn is a personal organization app built with **Preact**, **TypeScript**, and the
[**noxt**](https://github.com/Billuc/noxt) framework. It is centered around two concepts:
**boards** (pages about a topic) and **blocks** (typed pieces of content on a board —
notes, todos, events, media, and more).

Noxt prerenders pages on the server and ships small "islands" of interactivity to the
browser, so pages stay lightweight. Shared client-side state uses
[@preact/signals](https://github.com/preactjs/signals).

Muninn can be built as a **PWA** (web app) or as a **native mobile app** (Android first,
iOS later) using [Capacitor](https://capacitorjs.com/). The native build bypasses browser
CORS restrictions via the native HTTP layer, enabling CalDAV sync and AI assistant
features that are blocked in the browser.

## Commands

Prerequisites: Node.js + npm (or Bun), then `npm install`.

### Web / PWA

- `npm run dev` — start the dev server (default port 3000)
- `npm run build` — prerender pages and bundle islands for production (outputs to `dist/`)
- `npm test` — run all tests (Node's built-in test runner)
- `npm run typecheck` — type-check with `tsc --noEmit`

### Native (Capacitor)

Prerequisites: [Android Studio](https://developer.android.com/studio) with the Android SDK.

- `npm run build:native` — build the web app and sync to native projects
- `npm run build:android` — build and open the Android project in Android Studio
- `npm run cap:sync` — sync web assets to native projects without rebuilding
- `npm run cap:open:android` — open the Android project in Android Studio

## Platform abstraction

The `src/services/platform/` directory provides abstractions that work on both web and
native platforms:

- **`platform.ts`** — detect the current platform (`web`, `android`, `ios`)
- **`httpClient.ts`** — HTTP requests using `fetch()` on web or the native HTTP plugin
  (no CORS) on native
- **`secureStorage.ts`** — credential storage using `localStorage` on web or encrypted
  native storage (Keystore/Keychain) on native

Use these abstractions instead of calling `fetch()` or `localStorage` directly so the
same code works on both platforms.

## Optional AI assistant

On the native app, enter your Mistral API key in **Settings** to enable the assistant on
the Boards and Board pages. The key is stored in encrypted native storage (Keystore/Keychain)
and sent directly to `api.mistral.ai` via the native HTTP layer — it never touches client-side
JS and bypasses browser CORS restrictions.

The app sends only the request, selected board ID/title, current instant, and time zone to
Mistral. Mistral Custom Structured Outputs return validated actions that are checked again
in the app before being executed through the board service. Board content remains in
IndexedDB. On web (PWA), the assistant is unavailable since `api.mistral.ai` sends no CORS
headers and the API key cannot safely live in client-side JS.

## Project structure

```
src/
  assets/     static assets (images, stylesheets)
  components/ shared Preact components and hooks
  data/       data layer: models, storage, recurrence, todos
  islands/    client-side interactive Preact components
  media/      media handling (object URLs, viewer)
  pages/      page components (file-based routes)
  services/   application services and platform abstractions
    platform/ HTTP client, secure storage, platform detection
tests/        node:test tests, one file per module
android/      Capacitor Android project (generated)
build.ts      production build script
serve.ts      dev server script
capacitor.config.ts  Capacitor configuration
docs/         feature docs and screenshots
```

See [AGENTS.md](AGENTS.md) for coding guidelines and conventions.

## Building the APK

APKs are built in CI via GitHub Actions — no local Android SDK required.
The workflow (`.github/workflows/build-apk.yml`) runs on every push:

1. Sets up Node.js 24 + Java 21 on a Ubuntu runner
2. Accepts Android SDK licenses and installs `platforms;android-36`
3. Runs `npm ci && npm run build && npx cap sync android`
4. Builds with `./gradlew assembleDebug`
5. Uploads the APK as a workflow artifact (7-day retention)

Download the APK from the **Actions** tab → select the workflow run → **Artifacts** →
`app-debug.zip`.

For local builds, you need [Android Studio](https://developer.android.com/studio) with
the Android SDK, then:

```bash
npm run build:native        # build web assets + sync to android/
cd android && ./gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.

The native app uses the same `dist/` output as the web build. The Capacitor configuration
is in `capacitor.config.ts`.

## Recommended IDE setup

- [VS Code](https://code.visualstudio.com/) with the
  [Preact DevTools](https://preactjs.com/guide/v10/debugging/) browser extension for
  debugging islands.
- Type checking works out of the box with `npm run typecheck`. The JSX factory is
  `h`/`Fragment` from Preact (configured in `tsconfig.json`).
- [Android Studio](https://developer.android.com/studio) for native Android development.
