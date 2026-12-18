# Room: carry on from any machine

This is unfinished work: the inside of a room of stalls on the phone (the free room map, the stepper, the pen card for every case, the room bar, finishing). It stays on branch `claude/room-walk`, with no PR, until the owner agrees on the canvas. Then it moves to its feature folder and this `wip/` folder goes away.

## Where it lives

- **Canvas:** https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28 (artifact "Sentri phone: My day and the agent", slug `dda7f485-cddf-4523-86c1-a96751b4a101`, public). It was at version `1797610413-de15` when this was pushed (the room's last change is `1797608319-6871`, which made the live boards playable).
- **Page "Overview"** holds `RoomLive.dc.html` (x 0, y 3330) under the milestone board: the two live rooms, the quickest way in. It is a copy of `RoomTry6.dc.html`.
- **Page "Room: components"** (page id `room`):
  - Round 6, the current one, is the top row at y −10100 (note `room-title-6`). The row starts with `RoomTry6` (live), then `RoomFlowService16` and `RoomFlowService26` (the two flows end to end), then one sheet per component (`Room*6.dc.html`).
  - Round 4 is the row below (`RoomTry.dc.html` …). Rounds 1–3 and 5 were never landed.
- **Live boards need `"is_interactive": true`** in `project/canvas.json`, or the canvas gives them no Play button and nothing can be tapped. `RoomLive`, `RoomTry6` and `RoomTry` have it. `land6.py` now sets it on any `RoomTry*` board it lands.
- **This folder** is the scratch build folder it came from, so every tool runs unchanged from here:
  - `room.js` is the engine: constants `C`, one fixture `ROOMS`, pure logic, one state object with named events (`reduce(st, type, a)`), one render function per part. `room.css` is its look, on house tokens only.
  - `specs.py` lists every specimen: each sheet, each state, its caption and what its frame must and must not show.
  - `tests.mjs` holds the logic tests (no DOM). `smoke.cjs` renders every moment without a DOM. `words.mjs` lists every status and stage line.
  - `gen.py`, `check.mjs`, `render.mjs`, `house.mjs` and `click.mjs` build and check a round. `boards.py`, `size.mjs`, `dcboards.mjs` and `land6.py` make the canvas boards and place them.
  - `shot.mjs`, `shots.mjs`, `sheet.mjs`, `zoom.mjs` and `measure6.mjs` are quick-look helpers.
  - `boards/` holds the round 6 boards exactly as published, with `boards.json`, `sizes.json` and the canvas runtime `support.js` (needed only to test the boards locally).
  - `review/` holds the blind-review workflow script, `dump.py`, round 6's 99 findings (`defects.txt`) and `_ref.png`, the approved Farrowing screens the reviewers compare against.
  - `notes/OPEN.md` lists the questions waiting on the owner. `notes/rulings/` holds the owner's rulings this work follows, copied from the notes of the session that built it.

## Setup

The browser scripts use the repo's Playwright through `scripts/playwright-path.mjs` and its fonts through `scripts/font-route.mjs`. Point `SENTRI_ROOT` at a checkout of this repo that has `node_modules` (`npm i`, then `npx playwright install chromium`). Never link `node_modules` into a worktree.

```
export SENTRI_ROOT=<path to the Sentri-UI checkout>
cd wip/room
```

Python needs only the standard library. Run it with `-I`.

## Build and check a round

Each round writes to its own `out/rN` (ignored by git).

```
node tests.mjs                          # 58 pass at round 6
python -I gen.py out/r7                 # all.html, solo/, live.html, manifest.json
node check.mjs out/r7                   # cut, wrap, spill, overlap, small, target, contrast, frame, errors: all 0 at round 6
node render.mjs out/r7 both             # review images and single specimens; page errors none
node house.mjs out/r7                   # the repo's own audits; small, contrast, tap, stray, role all 0 at round 6
node click.mjs out/r7/live.html out/r7/click   # 70 of 70 steps at round 6
```

Look at the images, not only the counts.

## Make the boards

```
ROOM_SUFFIX=7 python -I boards.py out/r7                            # plain pages to measure
node size.mjs out/r7                                                # boards/sizes.json
ROOM_SUFFIX=7 python -I boards.py out/r7 out/r7/boards/sizes.json   # the .dc.html boards and boards.json
cp boards/support.js out/r7/boards/
node dcboards.mjs out/r7/boards                                     # every board mounts in the canvas runtime
node click.mjs out/r7/boards/RoomTry7.dc.html out/r7/click-board    # the live board takes real clicks
```

## Publish

The canvas is public, and others publish to it too.

1. Call `get_artifact`, then `read_file` with `project/canvas.json` (save it as `canvas.in.json`), then `list_files`.
2. Copy `land6.py` to `land7.py`. Change the lead board names, the note id and the note text. Run it: `python -I land7.py canvas.in.json out/r7/boards/boards.json out/r7/land/project/canvas.json`. It places the new row above the current one and asserts that nothing else moved. Earlier rows and notes stay: add, never remove.
3. Copy the new `.dc.html` files into `out/r7/land/project/`. Never publish `support.js`, because the canvas type supplies it.
4. Search the files for personal details and local paths before you publish.
5. Call `publish_files` with `mode "patch"`, `base_version` set to the live version, `shared_live "public"`, `artifact_title "Sentri phone: My day and the agent"`, and each file `as: project/<file>`. If the version moved, read again and redo step 2.
6. Read the served `canvas.json` and one board back, and check that they match what you sent.

If the owner wants the newest live board on Overview too, copy it over `RoomLive.dc.html`.

## Blind review (only when the owner asks for one)

`review/room-review.workflow.js` runs three fresh reviewers over the review images against a six-point rubric. Pass it `args` `{dir: <absolute path of out/rN/review>, ref: <absolute path of review/_ref.png>, halves: [[first half of the PNG names], [second half]]}`. Then `python -I review/dump.py <journal.jsonl> out/rN/defects.txt` groups the findings by sheet.

The last two rounds plateaued: about half the findings stay "serious", and the same points flip back and forth because they are product calls (see `notes/OPEN.md`). When a review fix would undo an earlier round's fix, take the question to the owner instead of drawing a third variant.

## How the owner works (keep these)

- What the owner says is one to-do list. Build all of it as one round, run the checks once at the end, and land within about an hour. No separate review and fix stages. The owner is the reviewer.
- Show only the final, interactive version on the canvas, never the iterations. New rounds go above, and earlier rows stay.
- The room is one free map of every alley that pans both ways. It has no alley tabs. Pens keep reading size, and the stepper pans the map.
- The room bar at rest shows one job, a few named keys that never move, and one main key. When a pen is open, the bottom row goes away.
- Production shows what is to do on each pen, or when the next to-do is. The walk shows each pen's production status, with non-production jobs as icons.
- Text that is acted on is at least 13 px, and quiet text at least 11 px. Touch targets are at least 44 px. Use one hue per status. Say a thing once.
- Ask only genuine questions about product, data or scope. Make the design calls yourself.
- Never push to `main`.
