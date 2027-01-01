# Buffer Overflow

[![CI](https://github.com/shmoula/buffer-overflow/actions/workflows/ci.yml/badge.svg)](https://github.com/shmoula/buffer-overflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Draw sound. Walk on it. Stay quiet.**

**[Play it in your browser on itch.io](https://shmoula.itch.io/buffer-overflow)**. Free, no install, no signup.

A pixel-art stealth puzzle for the browser. You draw a sound wave, and the wave
becomes the ground your hacker walks on. Every change to the ground makes noise,
and the drones overhead are listening.

<p align="center">
  <img src="docs/images/drawing.png" alt="A demo room: a drawn wave is previewed in front of the hacker, with dashed lines showing how far its noise will reach" width="80%">
</p>
<p align="center">
  <img src="docs/images/heard.png" alt="A demo room: a drone that heard the wave has turned around and lights up the hacker" width="48%">
  <img src="docs/images/seen.png" alt="The failure screen: BUFFER OVERFLOW, SEEN, over columns of hex digits" width="48%">
</p>

## Features

- **Your drawing is the level.** Shape 16 columns of ground with a limited supply
  of ink. Time stands still while you draw.
- **Noise is a tool.** Listeners fly to the sounds they hear, so a careless change
  gives you away and a clever one clears the path.
- **Light and shadow.** What you see lit is exactly where you'd be caught, and any
  ground tall enough makes shade.
- **Six hand-made rooms.** Each teaches one idea, and the hints get clearer if you
  get stuck.
- **Medals for silence.** The less noise you make, the better the medal. Your best
  results are saved in your browser.
- **You hear what you draw.** The wave you draw is also the instrument: every
  drawing has its own tone.

## How to play

Get the hacker to the door without falling into a hole or being seen.

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Walk | <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> | Hold ◀ ▶ |
| Draw the ground | Drag in the editor | Drag in the editor |
| Commit the drawing | <kbd>Enter</kbd>, <kbd>Space</kbd> or COMMIT | COMMIT |
| Cancel the drawing | <kbd>Esc</kbd> or CANCEL | CANCEL |
| Pause | <kbd>P</kbd>, or <kbd>Esc</kbd> when not drawing | Pause button |
| Restart the room | <kbd>R</kbd> | Restart button |
| Sound on or off | <kbd>M</kbd> | Speaker button |

The hacker climbs one step at a time. Anything higher is a wall.

On a phone the game is played upright. It has been played on a computer so far;
testing on real phones comes next. For a phone, use the
[plain version on GitHub Pages](https://shmoula.github.io/buffer-overflow/): it fills the
screen, and you can add it to your home screen.

## Quick start

Requires Node.js 22 (22.18 or later), 24, or 26 and newer. Versions 23 and 25 are not supported.

```bash
npm ci
npm run dev      # play at http://localhost:5173
npm test         # game-rule tests, including a solution for every room
npm run build    # static site in dist/
```

Add `?room=3` to the address to open a room directly, from 1 to 6. This also unlocks
the rooms up to that one in your saved progress.

## How it's built

TypeScript, the HTML canvas and Web Audio, bundled with [Vite](https://vite.dev/)
and tested with [Vitest](https://vitest.dev/). There is no game engine, and every
picture and sound is made in code.

The game rules are plain functions, kept apart from drawing and input, so they are
tested without a browser. Every number worth adjusting, such as walking speed or
how far noise carries, is in [`src/tuning.ts`](src/tuning.ts).

- [Glossary](GLOSSARY.md): the words the game and the code use
- [Spec of the first version](https://github.com/shmoula/buffer-overflow/issues/1)
  and the [changes after the first playtest](https://github.com/shmoula/buffer-overflow/issues/37).
  Both contain the solutions.

## Deployment

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):
checks, build, and publish `dist/` to GitHub Pages. In a fresh fork, first enable
Pages and pick **GitHub Actions** as the source under **Settings → Pages**. The
itch.io version is uploaded by hand.

## Contributing

Bug reports, ideas and playtest notes are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## License

[MIT](LICENSE). The font is
[Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), under the
[SIL Open Font License 1.1](https://openfontlicense.org/).
