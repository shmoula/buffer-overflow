# buffer-overflow

A small browser game: TypeScript, Vite, Vitest, ESLint, HTML canvas. It has to work with a mouse and keyboard at 1280×800 and by touch at 390×844.

## Checks

`node_modules/.bin/tsc --noEmit`, `node_modules/.bin/eslint .`, `node_modules/.bin/vitest run`, `node_modules/.bin/vite build`. All four must pass.

## Rules

- Keep game rules in plain functions, apart from drawing and input, so they can be tested without a browser.
- One test file per feature, named after it, such as `tests/paddle.test.ts`. Tickets are built side by side, and a shared test file makes them clash.
- Never weaken, skip or delete a test to make it pass.
- No new packages without the owner's agreement.
- This repo is public. No names, email addresses, computer paths, passwords or keys.
- Commit messages follow Conventional Commits.

## Pull request messages

```
<type>(<scope>): <short, imperative summary>

### Changed
- <What changed from the user/developer perspective>

### Fixed
- <What bugs or issues were resolved>

### Why / Context
<A brief paragraph explaining the motivation behind this change.>

BREAKING CHANGE: <Describe any breaking changes here, or omit this line if none>
```

- `<type>` is a Conventional Commits type. `<scope>` is optional but preferred.
- Leave out `### Changed` or `### Fixed` when it has no items, and the `BREAKING CHANGE:` line when there are none.
- Keep the summary line imperative and under 72 characters.

## Agent skills

### Issue tracker

GitHub issues in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
