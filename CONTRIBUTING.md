# Contributing to Buffer Overflow

Thanks for helping out! Bug reports, ideas and playtest notes are all welcome.

## Reporting bugs and ideas

Open an [issue](https://github.com/shmoula/buffer-overflow/issues/new/choose) and
pick the matching template. For a bug, say which room you were in and which browser
and device you used.

## Development setup

Requires Node.js 22.18 or later on the 22 line, 24, or 26 and newer.

```bash
npm ci
npm run dev        # http://localhost:5173
npm run typecheck
npm run lint
npm test
npm run build
```

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep each pull request to one change. Issues labelled `ready-for-agent` are
   built automatically, so please pick another one.
3. Keep game rules in plain functions, apart from drawing and input, and test them
   in a file named after the feature, such as `tests/hints.test.ts`.
4. Make sure the type check, lint, tests and build all pass.
5. Open an issue first if your change needs a new package.
6. Use a [Conventional Commits](https://www.conventionalcommits.org/) title, for
   example `feat(rooms): add a seventh room`.

The game has to work with a mouse and keyboard at 1280×800 and by touch at 390×844.
