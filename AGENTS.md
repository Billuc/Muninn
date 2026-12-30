# AGENTS.md

## Project overview

Muninn is a noxt project that I want to use to better organize my day-to-day life.
It should help me take simple notes, make lists including todos, remember important events,
create wiki-like pages to remember stuff and allow me to jot some code that I will use later.
It is thought to be a local app, but I may add data sync with a server later.

It is centered around 2 simple concepts: boards and blocks. Boards are a page about a topic that
contains blocks. Blocks are of different types and represent data linked to the board's topic.
For instance, I could create a "Trip to Paris" board with event blocks for the trip in itself as well
as the flights' dates and times, then a todo list with things to visit and a media block for the
photos we took there.

I want this project to be simple enough that it can serve multiple purposes like a blog, a wiki, a trip
planner, a weekly planner, a project management helper.

## Build and test commands

Prerequisites:

- Node + npm or Bun
- Dependencies installed using `npm install`

Commands:

- Build the project: `npm run build`
- Start the dev server: `npm run dev`
- Run all tests: `npm test`
- Typecheck the project: `npm run typecheck`
- Lint the project: `npm run lint`
- Format the project: `npm run fmt`

## Code style guidelines

The project follows noxt's project organization. noxt is a Preact-based fullstack
framework that aims to ship only small payloads to the browser by prerendering as much as
possible and incorporating islands of interactivity only where needed. In that sense, this project
is not your standard React app that renders the whole page from a React root. Rather it is advised to
make islands small and have them share data using signals.

The organization of the project is the following:

```
src
-> assets : static assets like images and stylesheets
-> components : component that are shared between islands or pages or components used in islands that aren't islands
-> data : data-related sources
-> islands : Preact-components to be rendered on the client-side
-> media : media-related sources
-> pages : Preact-components defining the pages of the application
tests : node:test tests
build.ts : the build script that prerenders the pages and bundles the islands
serve.ts : the script that starts the dev server
```

## Icons

- Button icons should use SVG files downloaded from [Lucide](https://lucide.dev/) and vendored in `src/assets/icons/`. Download only the icons needed; do not install `lucide`, `lucide-react`, or another icon package.
- Replace Unicode/emoji button glyphs with these local SVGs, and keep the Lucide license notice with the vendored files.

## Board data access

- Writes go through the service hook `src/components/useBoardService.ts` only: it owns the domain use cases (`addBlock`, `reorderBlock`, `updateBoardMeta`, `setFavorite`, ...) and binds them to a board id. Islands and components must not import the repository or `src/data/database.ts` directly, and no `useBoardRepository`-style hooks.
- Reads go through `src/data/storage.ts`. Islands re-read when matching board change events arrive (see the `useBoardChanges` hook in `src/components/useBoardChanges.ts`).
- The repository in `src/data/boardRepository.ts` is limited to generic CRUD and patch infrastructure: serialized writes, patch critical sections, patch scheduling, flushing, and error reporting. Use cases must perform read-modify-write operations through its patch/delete critical sections so serialization, commit-order publishing, and error handling remain intact.
- The repository singleton is constructed lazily in the browser (`getBoardRepository`) and shared per window through a `sharedSignal` slot (`noxt/runtime`), so all island bundles share one write queue and patch schedule. Never construct independent repository singletons in islands, components, or hooks.
- Cross-island sync works through repository change subscriptions: the repository emits a change event (`{ boardId, kind, blockId?, blockType?, updatedAt? }`) after every committed write (`subscribe` in `src/data/boardRepository.ts`, wrapped by `useBoardChanges`) and islands re-read via `src/data/storage.ts` when matching events arrive. Subscribers can also update state incrementally from the event payload (e.g. re-sort by `updatedAt`) instead of re-reading; UI that opens dialogs or confirms on possibly stale state should read fresh on open. Debounced patches (`schedule`) are flushed on component unmount and when the page is hidden or closed.
- Keep repository fields TypeScript `private`, not JavaScript `#private`, so an instance created by one bundle remains usable by another bundle sharing the same signal.

## Platform services

- Native-only capabilities (HTTP without CORS, credential storage) go through `src/services/platform/` only. Features like CalDAV sync or the assistant must import `httpClient`/`secureStorage` from there rather than calling `fetch` or handling secrets directly.
- On native, secrets live in the OS credential store via the Rust commands in `src-tauri/` and never reach client-side JS: pass an `auth: { secretKey, header, scheme }` reference to `httpRequest` and the backend injects the header itself.
- On web, `secureStorage` keeps secrets in memory only; never persist secrets to `localStorage`. The web build intentionally ships with limited features.

Here are coding guidelines to follow:

- Make sure every file is formatted by running `npm run fmt`.
- Make sure to keep functions clean and simple. No function should be longer than 60 lines after formatting. The rule doesn't apply to components.
- Components should always follow the same pattern: context, state, signals, effects, action functions, render.
- Props should have their dedicated type if there are more than 3 elements.
- Define only one component per file.
- Keep effects short and easy to understand. Use helper functions if needed.
- Keep action functions short too. Extract the pure part into a separate function if it takes more than 10 lines.
- Use JSX to write the render part of components. Each component should be in a .tsx file. The JSX factory is the "h" function from the preact library.
- If the render part of a component has more than 15 elements, extract a coherent section of it into a new component.
- The tsconfig is kept very strict to catch as many bugs as early as possible. Make sure to type your functions well.
- Type imports must use the "import type" syntax.
- Don't edit .cache, dist, dev-dist or their contents. These folders and their contents are generated during build time and used for serving the project.
- Test files should test only one feature and be named \*.test.ts .
- Commits use conventional names. They are prefixed with a type ("feat:", "chore:", "fix:", ...) and followed by a short description of the commit content. Add more details in the commit description.
- A commit should be about one thing only. A second feature deserves a second commit. Same goes for a second fix.
