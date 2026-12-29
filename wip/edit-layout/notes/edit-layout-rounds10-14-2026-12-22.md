# Edit layout, rounds 10 to 14 (22 Dec 2026)

The owner asked for five rounds of iteration on Edit layout, tested against real farms, with 95% of the cases covered and a simple UI.

## How it was tested

- 159 real pig rooms from 103 published sources (floor plans, equipment layouts, research papers, photos), 20 countries. Each has its rows, counts, sizes, walkways, doors and a source link: `flow/cases/rooms.working.json` (111) and `flow/cases/rooms.heldout.json` (48).
- The 48 were set aside before the first round and opened once, after the last change, so the count says something about farms nobody designed for.
- `flow/tools/plans.cjs` turns a room into what a farmer would click and type; `flow/tools/case.cjs` does it in the page with a real mouse and keyboard, then compares every row, count and size with the source.
- **Result on the final version: all 159 rooms can be built, 153 exactly.** The other six are listed under "Not covered". Weighted by how common each layout is, that is 97.5% (97.5% for the 48 unseen rooms alone). Two unseen rooms needed a second try because the script asked for the wrong clicks; the product was not changed for them.
- A room takes 22 clicks in the middle case, real sizes included (16 with one or two rows, under 50 for nine rooms in ten). The largest, a hall of 56 rows, takes 317.
- The testers and the script are not farmers. What a real farmer makes of the words and the order is still to be seen.
- Four first-time testers (agents) built farms from a story without knowing the screens. A second agent tried to refute each of their findings.
- `flow/cases/walks/` holds 33 short walks, one per behaviour. Run them after a change: `PW=... PWEXE=... FLOW=<flow dir> ROOT=<one dir> OUT=<dir> DAY=1 node flow/cases/walks/c9.cjs`.

## What changed, by round

- **10, less repeated work**: a row across the room is a lane like any other; "Same as lane A"; Add room at the farm level; Duplicate room; counts up to 300.
- **11, real sizes**: walkways and pen sizes typed in metres; pens against the wall; rooms turn; a new lane between two lanes.
- **12, the levels above a room**: one card for farm, zone and section; an empty farm shows its first step; 44 px everywhere.
- **13, what real barns needed**: spaces that are no pen (store, wash area, office); areas inside a big pen; short rows behind short lanes; a room with a set size keeps it; walkways picked by a click on the floor.
- **14, what the testers tripped on**: presses that were lost after typing a number; Add room and Add zone stay in 3D; Duplicate lane; Add a walkway across; rows never turn by themselves; narrow rooms; the main door moves to any wall. The full list is in `flow/next/BUILD_LOG.md`.

## Not covered

- A building that is not a rectangle (L-shaped, a corner missing) is built as the rectangle round it. The rows and sizes inside are right. 5 of the 159 rooms (`china-27`, `nw-eu-3`, `small-other-2`, `na-grow-15`, `na-sow-7`).
- A pen that is itself L-shaped. 1 room (`group-sow-7`).
- Outdoor huts, and pens on two floors.
- Things in a pen are drawn, not recorded: an area in a pen is not a place where a pig can be.

## For the owner to decide

1. **"Add a walkway across"** in the lane card. The rule is "no corridor tool, empty space is a walkway". This one splits a lane's pens in two and leaves the gap; without it a cross alley cost four clicks and seven keys in every lane. Keep it or take it out?
2. **A new lane or pen can end up under the card**, because adding never moves the view. Keep it, or let the view shift just enough to show what was added?
3. **A store cannot be moved to another lane**; it is deleted and added again.
4. **Two rooms may have the same name.** Block it, or leave it?
5. Still open from before: does a stall number ever become a place where an animal is recorded?
