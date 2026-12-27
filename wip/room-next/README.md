# Room, next version

> **State of 27 December 2026.** Five rounds finished on 22 December, not approved, nothing of it in the atlas. On 23 and 24 December the owner found it too noisy, so the work went on with one part only: the drawer of a pen, now in [`../pen-drawer/`](../pen-drawer/README.md). **Start there.** This folder is the ground it stands on: research, the owner's rulings, the model and the checks.
>
> - Open `out/dev.html` in a browser to see the newest version. `#s1` at the end of the address picks a room.
> - `walk-drawer/`: the drawer from 24 to 25 December. `1-information.md`, `2-model.md` and `3-structure.md` settle what it says; `top3/` and `sunk/` are the versions that led to the gray one.
> - Left out, because it is large or was refused: `shots/`, `sow-drawer/` (a look with lamps, refused as too much like a game), older builds and pictures. They are only on the computer that made them. `../.gitignore` lists them.
> - `scratch/…` in the tables stands for pictures of test runs that were not kept. `claude/room-walk:…` is a file on that branch.
> - The questions the owner has not answered are in `rounds/round-5.md`.
> - Known fault: on phones 320 wide, `gates.cjs` reports one cut label in the feed change ("From 2.4 to 2.6 kg"). It was there before this folder was gathered.
> - It is built with the typeface of the first redesign, `../room-flow/out/build/see.html`; that is why that one built page is kept.

Started 22 December 2026. Round 13 (`../room-flow/old/round13.html`) and the first redesign (`../room-flow/`) stay as they are, for comparison.

- `research/`: what was read and measured before anything was drawn.
- `foundation/`: the anchor. What went wrong, how the work flows, what each view says and the space it has, the parts, the decisions after the challenge, and three tables (rulings, situations, states over time).
- `src/`: `model.js` (what is true, no drawing), `rooms.js` (nine farm rooms, two hard rooms), `app.js` (the views), `act.js` (the keys), `parts.css`.
- `build.mjs [name]`: makes `out/<name>.html`, one file. It stops when a sign has no drawing.
- `check.sh [name]`: builds and runs all checks side by side in about a minute. It prints only what is wrong.
  - `states.mjs`: 112 written situations over time, checked in the model without any screen.
  - `gates.cjs`: 76 states on three phones (390 x 844, 360 x 740, 320 x 640). Nothing is cut off, the map stays big enough, every key changes something.
  - `spec.cjs`: 27 claims about time and state from `spec/what-the-specs-need.md`, held against the running page.
  - `taps.cjs`: 122 promises, kept with real taps. `node taps.cjs out/dev.html P9` runs one.
  - `jobs.cjs`: the 14 usual jobs of a day from Home, with the number of taps and how many are out of the thumb's reach.
  - `rules.cjs`: the owner's rulings, read from the finished screens. `foundation/rules-proof.tsv` says how each one is proven.
- `foundation/rulings-all.tsv`: all 314 rulings of the owner that were found in the notes, with their state after round 5. `foundation/decided.tsv` is the short list that the checks use.
- `compare.html`: this version beside the old unit map, round 9, round 13 and the first redesign.
- `looks.html`: the open looks side by side, to choose from.
- `tools/shot.cjs`: pictures side by side. `tools/gap.cjs`: empty ground and pens that move. `tools/reach.cjs`: how high each key stands, how big it is, and how near the next one is.
- `rounds/`: one page per round. What changed, what the full walk showed, what went wrong and what that does to the work. `out/round-N.html` is the prototype at the start of that round's walk, `out/dev.html` the newest one.

The owner's order (22 December): "when its done i want you to go and do 5 rounds of UIUX improvements. seeing what went wrong each time and how it effecs the workflow before doing another round". Targeted checks inside a round, one full walk at its end.
