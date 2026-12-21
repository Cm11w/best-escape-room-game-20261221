# REDLIGHT — the clue only exists once you develop it: 1 room · 3 locks · 27 hotspots · 24 negatives · 4 light modes · 740,880,000 lock combinations

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Cm11w/best-escape-room-game-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Cm11w/best-escape-room-game-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

You are locked in a photographic darkroom at 11:58 pm. One room, one frame, three chained
locks — and the keypad code does not exist anywhere in the room until you develop it yourself.

## The chain (each room part answers the next)

1. **Lock 1 — aperture dial cabinet.** The contact sheet on the wall circles three f-stops in
   plain sight. Set them on the cabinet dial, in the order circled, to get a film canister
   and photo paper. The paper drawer refills you only once that cabinet is open.
2. **Develop the clue.** Of the 24 negatives, one thumbnail on the contact sheet shows a
   heavy steel door with a round dial — match it to its frame label, run the baths in the
   torn chart's order with the timer from that frame's edge print, in total dark.
   Developing with the lights on is refused (paper fogs; no sheet is wasted), so LIGHTS OUT
   is a real step. Wrong frame, order or timer ruins the print, and the drawer refills you,
   so there is no soft-lock. The print that surfaces shows the safe keypad — mirrored,
   because the enlarger flips everything. No answer is printed in this README: the code
   exists only on the print you develop.
3. **Lock 2 — safe keypad.** The keypad accepts nothing before that print exists, and the
   raw reading off the print is rejected. Un-flip the mirrored print and enter what the
   safe actually wants, giving a brass door key and a UV torch.
4. **Lock 3 — chain dials.** The symbol order is written in ink that only UV light reveals
   beside the door; in any other light the chain panel shows blank slots. Read it under
   the torch, set the three chain dials, and turn the brass key. Ending grade (S/A/B/C/D)
   weighs time, hints used and prints ruined.

## Light is a mechanic

Four real light modes change what the room shows: **white**, **red safelight**, **UV torch**
(reveals the chain order), and **total dark** (developing). Hints unlock only after 45 seconds
without progress, tiered per lock. 27 named clickable hotspots, 18 named room objects,
inventory bar, hover labels, WebAudio-synth clicks/dials/keypad/chain, keyboard support
(digits, L light, H hint, Esc close). The 740,880,000 lock combinations are the raw lock search space, computed in code
from the dial/keypad/chain data (7³ × 10⁴ × 6³) — the clues prune it to one path;
brute force is not the way out.

## Play / build

- Play: `node serve.ts`, then open http://localhost:8080 (static, offline, no network requests).
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` + `screenshots/` and writes
  `dossier.json` via the vendored make.fun library.
- Tests: `node --test tests/redlight.test.mjs` — full chain, mirrored-code rejection, ruined-print recovery,
  stall hints, honest counts, byte-identical dossier under the cap.

Structure: `game/src/data.js` (hotspots/negatives/clues), `engine.js` (lock chain, hints,
ending), `render.js` (room + light modes), `hud.js` (banner/inventory/panels), `input.js`,
`audio.js`, `shots.js` (screenshot presets reached through the real engine), `main.js` (wiring).

MIT licensed. Original idea, art and sound; no external assets.
