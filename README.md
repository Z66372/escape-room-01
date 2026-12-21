# The Clockmaker's Last Hour — an escape room

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Z66372/escape-room-01/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Z66372/escape-room-01/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

Maestra Vell, clockmaker, has locked her moonlit workshop — and you,
her apprentice, inside it. Three locks guard the door: a chain
padlock, a crescent-moon deadbolt, and a gear bolt missing its gear.
The wall clock has stopped, the safe is humming, the cat is no help
at all, and dawn is one hour away.

Everything you need is in this one room, in a single frame: the
arched window with its four stained panes, the stopped clock, the
dial-locked drawer, the keypad safe, the vent grate — and an
inventory bar along the bottom for what you find. Every clue is
hidden in plain sight, and everything in the room is telling the
truth.

Built for the make.fun best-escape-room-game bounty:
https://make.fun/bounty/best-escape-room-game-20261221-1600

## Escaping

Plain static files — no build step, no network, no account:

- Open `game/index.html` in a desktop browser, straight off disk.
- Or serve the folder: `node serve.ts`, then open the printed address.

## Controls

| Input | What it does |
| --- | --- |
| Click / tap | Look at things, open zooms, turn dials, press the keypad |
| Inventory bar | Click an item to select it, then click where it belongs |
| `1`–`5` | Select an inventory item by number |
| `Tab` + `Enter` | Cycle the room's hotspots and activate one |
| `←` `→` `↑` `↓` | Choose and turn the drawer dials |
| `0`–`9`, `Enter` | Type the safe keypad code |
| `H` / `M` / `R` | Help / mute / restart the hour |
| `Esc` | Step back from a zoom |

## The three locks

1. **The chain** answers to brass — a plain key, hidden somewhere low.
2. **The moon** answers to the moon — an ornate key, kept somewhere safe.
3. **The gear** answers to a patient hand — seat it, then crank three turns.

Stuck? The in-game Hint button always knows the next step; it only
costs score. Your escape is graded on time, hints and wrong codes,
with a best result kept between visits. Petting Moth the cat is
free, and worth it.

## What's in the repo

- `game/` — the game: `index.html` plus `src/` modules (the puzzle
  chain, the procedurally painted room, synthesised WebAudio sound,
  input and state). Offline, zero network requests, no libraries,
  no image or audio files — every pixel and sound is generated.
- `screenshots/` — four stills: the room in one frame, the safe
  keypad, the drawer dials, and dawn.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` beside them
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` to try it locally).
- `serve.ts` — the tiny local server above.
- `vendor/` — the bounty's dossier builder, used by `main.ts`.
- `shots.json` — which in-game views the screenshots were taken from.
- `LICENSE` — MIT.

Out by dawn, apprentice.
