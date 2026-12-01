# Emberkeeper

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jawaddevisser-coder/makefun-arcade-game-1des/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jawaddevisser-coder/makefun-arcade-game-1des/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Emberkeeper — keep the flame alive.** An original arcade arena defender
for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

In a dark night garden stands a lantern of living ember. Gloom-moths crawl
in from the edges, hungry for its light. You are the keeper: move with
**WASD**, aim with the **mouse**, hold **click** (or Space) to fire sparks,
and keep all three flames burning.

## How it plays

- **One rule, ten seconds:** shoot the moths before they reach the lantern.
- **Waves escalate readably:** plain moths first, then fast zig-zag wisps
  (wave 3+), armoured beetles that take two hits (wave 5+), and splitter
  moths that burst into two motes (wave 7+).
- **Risk pays:** chained kills inside two seconds raise a combo multiplier
  up to x8; a golden sun-moth worth **50 points** dashes across the field
  once per wave — chasing it leaves the lantern unguarded.
- **Clear a wave** for a bonus of 25 × the wave number. Lose all three
  flames and the game is over, with your final score, best score, wave
  reached, moths defeated and accuracy on screen.
- **Instant restart** with R (or a click) from anywhere; P pauses, M mutes.

## Tech

Pure HTML5 canvas 2D, no libraries, no downloaded assets, no network —
every sprite is drawn procedurally and every sound is synthesised with
WebAudio. Runs offline from static files in `game/`.

```
node serve.ts            # play at http://localhost:8080
```

Screenshots are real renders of the game's own code, staged with
`?shot=title|play|combo|over&seed=<n>` and captured in headless Chromium.

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` — the page; `game/src/` holds one module per job:
  `config`, `random`, `input`, `world`, `enemies`, `audio`, `render`,
  `shots`, `main`.
- `screenshots/` — four JPEG renders of the game (title, play, combo,
  game over).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
