---
name: tackle-issue
description: Load this skill when the user wants to work on a GitHub issue end to end — fetch the issue by number, implement a fix on a new branch, and file a pull request (with screenshots in a PR comment when the interface changes).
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
   - Capture screenshots of the changed interface (before/after when useful).
   - Save them in `docs/screenshots/` with descriptive kebab-case names,
     e.g. `docs/screenshots/board-card-hover-state.png`.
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

6. **Comment with screenshots when applicable.** If screenshots were added
   in step 4, post a PR comment embedding them so reviewers can see the
   interface change without checking out the branch:

   ```bash
   gh pr comment <pr-number> --repo Billuc/Muninn --body "Interface changes:

   ![description](https://github.com/Billuc/Muninn/blob/vibe/implement-issue-<number>/docs/screenshots/<file>.png)"
   ```

   Reference every screenshot file added in `docs/screenshots/`.

## Done criteria

- The branch builds (`npm run build`) and all checks from step 3 pass.
- The PR is open against `main` and references the issue (`Closes #<number>`).
- If the UI changed, screenshots are committed in `docs/screenshots/` and
  embedded in a PR comment.
