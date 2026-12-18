# Emberfall Duels

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/rayarvan77/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/rayarvan77/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card duel built for the [make.fun](https://make.fun) "best card game" bounty:
out-read **Vex the fox** at the ember table. Static files, no network, no downloads —
open `game/index.html` in desktop Chrome (or serve `game/` with any static server) and play.

## How to play

- Each round you and Vex each play **one card**, revealed together. Higher effective
  power wins the clash and deals the difference as damage. First to burn the other's
  **24 life** wins the duel.
- Four suits in a cycle: **▲ EMBER burns ◆ THORN, ◆ THORN drinks ● TIDE, ● TIDE douses
  ▲ EMBER**; **★ STAR** is wild. Winning the cycle adds **+4 power** — a Tide 8 douses
  an Ember 9.
- Every round Vex shows a **tell**: the suit she is leaning toward. Usually honest,
  sometimes a bluff (more often on Ruthless). Counter it, or hold your giants back?
- Winning streaks build **momentum** (+1 power per pip, up to 3). Dead-even clashes
  burn both duelists for 2 and break both streaks.
- Traits by value: 2–3 **Drain** (heal 3 on a win), 5–6 **Guard** (take 3 less when
  beaten), 8 **Surge** (+3 power on a streak), 9–10 **Pierce** (ignores Guard).
- Both duelists draw from one shared 36-card deck, so counting played cards pays.
- Controls: **mouse** click, keys **1–5**, or **← → + Enter**; **M** mutes the synth
  sound, **R** restarts, **T** returns to title after a duel. Three difficulties.

## Design notes

- `game/src/deck.js` — suits, named cards, traits, seeded shuffle.
- `game/src/rules.js` — clash maths: suit bonus, momentum, Guard/Pierce/Drain.
- `game/src/ai.js` — Vex: tells, bluff rates and card choice per difficulty.
- `game/src/render.js` — every screen (title, table, victory, defeat) as CSS cards.
- `game/src/sound.js` — WebAudio synth, no audio files.
- `game/src/shots.js` — screenshot staging: `?shot=table|title|win|loss&seed=N`
  deals a real game state through the real rules, so screenshots are true renders.
  `?seed=N` alone replays the same duel deterministically.
- `main.ts` — hand-in: copies `game/` + `screenshots/` out and writes `dossier.json`
  via the vendored `vendor/makefun-game.ts` (kit copy, unchanged).

All art is CSS shapes/gradients and all sound is synthesized — the game loads nothing
from the network and every file it uses lives under `game/`.
