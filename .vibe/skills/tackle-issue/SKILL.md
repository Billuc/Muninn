---
name: tackle-issue
description: Load this skill when the user wants to work on a GitHub issue end to
  end — fetch the issue by number, implement a fix on a new branch, and file a pull
  request (with screenshots embedded in the PR body when the interface changes).
---

# Tackle Issue

Use this skill to take a GitHub issue from triage to merged-ready pull request.

## Workflow

1. **Read the issue.** The user provides an issue number. Fetch it with:

   ```bash
   gh issue view <number> --repo Billuc/Muninn --json title,body,labels,url
   ```

   Read the title, body, and any linked issues or comments carefully before
   writing code. If anything is ambiguous and cannot be resolved from the
   issue text, ask the user one concrete question before implementing.

2. **Create a branch from main.** Name it after the issue, following the
   repo convention:

   ```bash
   git fetch origin main
   git checkout -b vibe/implement-issue-<number> origin/main
   ```

3. **Implement the fix.** Follow the project's `AGENTS.md`:
   - Keep functions under 60 lines, one component per `.tsx` file, and use
     `import type` for type imports.
   - Run `npm run fmt`, `npm run lint`, `npm run typecheck`, and `npm test`
     before committing. All must pass.
   - Add or update a `*.test.ts` file in `tests/` when the change is
     testable.
   - Commits use conventional prefixes (`feat:`, `fix:`, `chore:`, ...) with
     one logical change per commit.

4. **Screenshots when the interface changes.** If the fix changes anything
   visible in the UI (new/changed components, pages, layouts, styles):

   - Start the dev server in the background:

     ```bash
     npm run dev   # serves http://localhost:3000 (override with PORT)
     ```

   - Capture screenshots with `agent-browser` (install once with
     `npm i -g agent-browser && agent-browser install`). It drives a real
     browser over CDP and does not conflict with running browser instances.
     Get a session name first, then pass `--session <name>` on every command:

     ```bash
     agent-browser session id --scope worktree --prefix <issue-number>
     agent-browser open "http://localhost:3000/<route>" --session <name>
     agent-browser set viewport 1440 900 --session <name>   # desktop
     agent-browser set viewport 390 844 --session <name>    # mobile
     agent-browser screenshot docs/screenshots/<name>.png --session <name>
     agent-browser close --session <name>                    # when done
     ```

     The browser stays running between commands, so batch multiple
     screenshots in one shell invocation: open a URL, screenshot, open the
     next URL, screenshot, and so on. Switch viewport with
     `set viewport <width> <height>` between desktop and mobile captures.
     Use `agent-browser snapshot -i --session <name>` to inspect the page
     and verify content loaded before screenshotting.

     **Never use `--full` for responsive verification.** Viewport-only
     screenshots are the point: they reveal horizontal overflow (content
     cut on the right) and vertical cutoff (content hidden below the
     fold). `--full` captures the entire scrollable page and masks these
     issues. If a mobile screenshot shows content cut on the right, the
     app has a responsiveness bug — fix the CSS, don't hide it with
     `--full`.

     Use the in-app Browser tab (`desktop.open_tab` / `browser.open` plus
     `browser.navigate` / `browser.click` / `browser.snapshot`) to explore
     the changed UI and find the routes/states to capture.

   - Save screenshots in `docs/screenshots/` with descriptive kebab-case
     names, e.g. `docs/screenshots/board-card-hover-state.png`. Capture
     before/after when useful (check out `main`, screenshot, return to the
     branch, screenshot again). Cover every changed page, not just one,
     on both desktop (1440x900) and mobile (390x844) viewports.

   - Commit them together with the code change.

5. **Push and file the PR.**

   ```bash
   git push -u origin vibe/implement-issue-<number>
   gh pr create --repo Billuc/Muninn \
     --base main \
     --head vibe/implement-issue-<number> \
     --title "<conventional prefix>: <short description>" \
     --body "Closes #<number>\n\n<summary of the change>"
   ```

6. **Embed screenshots in the PR body.** If screenshots were added in step 4,
   update the PR body to embed them as inline images so reviewers see the
   interface change without checking out the branch.

   Use `raw.githubusercontent.com` URLs — NOT `github.com/.../blob/...` URLs,
   which render as HTML pages instead of images:

   ```markdown
   ![description](https://raw.githubusercontent.com/Billuc/Muninn/vibe/implement-issue-<number>/docs/screenshots/<file>.png)
   ```

   Organize screenshots by page or feature with `###` headings. Use markdown
   tables to show variants (desktop/mobile, before/after, theme options)
   side-by-side:

   ```markdown
   ### Home page

   | Desktop                                                                                                                     | Mobile                                                                                                                    |
   | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
   | ![desktop](https://raw.githubusercontent.com/Billuc/Muninn/vibe/implement-issue-<number>/docs/screenshots/home-desktop.png) | ![mobile](https://raw.githubusercontent.com/Billuc/Muninn/vibe/implement-issue-<number>/docs/screenshots/home-mobile.png) |
   ```

   Reference every screenshot file added in `docs/screenshots/`. Write the
   full PR body to a temporary file, then update and clean up:

   ```bash
   gh pr edit <pr-number> --repo Billuc/Muninn --body-file docs/pr-body.md
   rm docs/pr-body.md
   ```

## Done criteria

- The branch builds (`npm run build`) and all checks from step 3 pass.
- The PR is open against `main` and references the issue (`Closes #<number>`).
- If the UI changed, screenshots are committed in `docs/screenshots/` and
  embedded as inline images in the PR body using `raw.githubusercontent.com`
  URLs.
