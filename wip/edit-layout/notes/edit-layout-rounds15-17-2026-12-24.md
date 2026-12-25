# Edit layout, rounds 15 to 17 (22 to 24 Dec 2026): pens, then whole farms

The owner asked two things: first a catalogue of the pen layouts there are, each rebuilt in the pen editor, to 95%; then whole farms, such as 400 sows in two wings, with the corridors and paths right.

## How it was tested

**Pens.** 156 real pens from 43 sites (research stations, equipment makers, building guides, papers), at least 19 countries: farrowing crates and free farrowing, stalls, free stalls in rows round a group pen, feeding stations, deep straw, weaners, finishers, boars, sick pens. Each has its drawing, sizes and a list of what must be true of it, written before anybody built it (`flow/cases/pens/`).
- Each was built in the page with a real mouse and keyboard, from a plan that says what a farmer would click.
- Reviewers who had not built them held picture and numbers against the source, one statement at a time, with the order to refute.
- **Result: 840 of 865 statements hold, 97.1%.** All 156 were recognised. The last 20 were chosen because the catalogue lacked them, and nothing was changed for them before they were scored: 122 of 127, 96.1%.

**Farms.** 71 real farms with 2,014 rooms, drawn from published plans (`flow/cases/farms/`). They came in five batches. From the second batch on, nobody had looked at the farms before they were built, so each batch's first try is a true measure. Between batches the faults it showed were repaired.
- Our own first score for the farms said 97%. Five fresh reviewers gave 73.4%. It had not looked at doors, at ways nobody needs, or at names. The score now does, and the number that counts is the reviewers'.

| Batch, first try | Farms | Rooms | Statements that hold |
|---|---|---|---|
| 2nd | 10 | 199 | 176 of 226, 77.9% |
| 3rd | 12 | 454 | 240 of 274, 87.6% |
| 4th | 12 | 407 | 225 of 261, 86.2% |
| 5th | 9 | 258 | 191 of 210, **91.0%** |

All nine farms of the last batch were recognised on first try. After the faults it showed were repaired, the same nine farms scored 207 of 210, 98.6%. That second number is not a forecast for the next farm: the repairs were made with these farms on the table. **A farm nobody has seen comes out at about 91% on first try, so whole farms are not at 95% yet. Pens are.**

Four of the nine were rebuilt on the last build, five on the two builds before it. What changed in between touches only slanting roads, races from door to door and widened paths.

On the last builds: 243 unit tests, 157 of 157 room plans and 33 of 33 walks pass, and 41 of the pens were built again without a stop. The room plans ran one change earlier than the walks; that change is in `flow.net.js` only, which rooms do not use.

Pictures: `sheets/pens.jpg` (16 of the pens), `sheets/example-farms.jpg` (three farms of 400 sows) and `sheets/unseen-farms.jpg` (the last batch).

The testers, builders and reviewers are agents, not farmers.

## What changed

**In a pen.** A place typed for every part; swap left and right; crates that turn; rows of stalls beside each other and back to back; feeding stations; areas with a floor of their own; raised floors, steps and slopes; covers; gates that hinge at either end; slanted walls and gates; mirrored pairs in the lane.

**On the farm.**
- Suggest paths looks for corridors first. The gap between two rows of rooms is one corridor, as wide as the gap; a row has one way along its fronts, not a stub to every room.
- Wings that stand within 8 m share one network. A building further off, such as quarantine, has its own way to the road.
- Duplicate room puts copies on both sides of a corridor, doors facing, numbered along one side and then the other, or to and fro.
- A door has a width. It goes close to a corner, and into the short end of a loading ramp.
- A path drawn by hand is put straight when it was meant to be straight, meets the door or the wall it was pointed at, and keeps its slant when it has one. A slanting road is joined where a door looks straight at it, not only at its ends.
- Paths can be seen at night (the look from 19:00 to 6:00).
- Paths can be drawn, picked, bent and typed up to 20 m wide. Suggested ones fit themselves round what the farmer drew.

The full list is in `flow/next/BUILD_LOG.md`.

## Not covered

Pens:
- Floors that slope or are sunk show as steps. Gates are drawn shut, and a pen is drawn in one state.
- Eight pens closing a ring, pens that lock into each other, walls that lean, true curves (they are built of short straight pieces).
- Nothing hangs from the ceiling or from a rail. Creep lids and areas are rectangles.
- One pen of a run cannot differ in what is in it. That is a ruling, not a gap.
- Outdoor runs stand inside the building.

Farms:
- Walls or doors across a corridor, a closed corridor end, and the fence between the clean and the dirty side.
- One path has one width; a corridor that widens halfway is two paths.
- Walls between copied rooms are 50 cm together. In a row of ten rooms that adds up to 1 to 1.8 m against plans with thinner walls.
- Names. Zoomed out on a big farm, a label covers a small room, is cut short, or is left out. This is what the reviewers named most often. Corridors and roads have no names at all.
- Two drawn roads that were pointed at each other can still stop up to 1 m apart after one of them is put straight.
- A roofed corridor looks much like an open path.
- A room less than about 3 m deep behind a higher wall cannot be clicked in 3D. It can in Plan.

## For the owner to decide

1. **A suggested corridor is as wide as the gap between the rooms** (up to 3.2 m). The ruling was 1.2 m by default. Paths outside still are.
2. **Suggested paths stay when the farmer draws one of their own**, unless both join the same two places. Deleted ones do not come back by themselves.
3. **A room's door that nobody placed slides along its wall** to where the path comes. One the farmer placed never moves.
4. **"Add a walkway across"** in the lane card, against "no corridor tool". Open since round 14.
5. **A path that leaned less than about two degrees is laid level**; one that leans more keeps its slant.
6. Also open since round 14: may the view shift when something is added under the card; may a store move to another lane; may two rooms have one name; does a stall number become a place where an animal is recorded.
