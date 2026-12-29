# Edit layout, rounds 19 to 29 (night of 24 to 25 Dec 2026): first-time users, dragging, directions

The owner asked for ten hours of work on experience and flow, and sent three remarks during the night:

1. The walls are too high. They only stand for a wall and even block the view.
2. The part of the lane card with the pens is messy.
3. A wall should be dragged on the map instead of moved with arrows. Where exactly something is and how big a door is does not matter much now, but it must be possible to say it. Every form is to be checked, and everything has to feel like one thing: no drag for one component and a form for another. Short directions such as "Drag …" should be everywhere.

## The one way of working (round 29)

| | Before | Now |
|---|---|---|
| Place of a door, a device, a part | arrows, "From the corner" fields | drag it |
| Room size | two fields | pull a wall; only that wall moves |
| Walkway, corridor, path width | a field | pull its edge or its dot |
| Number and depth of pens | plus and minus, a field | also: the dot at the end and the dot at the side |
| Lane, group of pens, single room | drag, after picking it | drag at once |
| Exact numbers | open in every card, each with its own look | one closed row, "Exact sizes", the same in every card |
| What to do | said in some places | one line at the bottom, always starting with "Drag" or "Click" |

Pictures of four cards before and after: [round29-before-after.jpg](sheets/round29-before-after.jpg).

## How it was tested

- **Agents who had never seen the editor** set up and changed farms. They saw only pictures of the screen, and `flow/tools/cold.cjs` played their mouse and keys. They were asked to write down every hesitation, every wrong result, and every place where one thing worked differently from another.
- **All forms were reviewed** by a set of agents, one per form, and one more that looked across all of them for things that work differently. Their list was the plan for round 29.
- 292 unit tests. The builds of the 157 real rooms and the 34 walks: see "Last check".

The testers and reviewers are agents, not farmers.

### First-time users, share of their jobs finished

| Group | Build | Result |
|---|---|---|
| 1st, six farms from nothing | round 23 | 25 to 93% |
| 2nd, the same six farms | round 25 | 93 to 97% |
| 3rd, six farms, dragging | rounds 27 to 28 | 85 to 97% |
| 4th, changing a farm by dragging | early round 29 | 90, 90, 93, 97% |
| 5th, three of the same jobs | late round 29 | 92, 93, 95% |

A second number says more about dragging: how often the first pull or click did what the tester expected. In the 4th group that was 36 of 59 (61%). On the three jobs that both groups did, it went from 27 of 45 (60%) to 36 of 40 (90%). One tester per job and per build, so take it as a direction and not as an exact number.

## Last check

| What | Result |
|---|---|
| Unit tests | 292 of 292 |
| Real rooms, built with real clicks | 156 of 157. In the last one (`small-other-24`) the room is as planned; the checker compares the back of lane B with a distance the plan does not give |
| Walks, one per behaviour | 34 of 34 |
| Real pens, a sample of 26 of the 156 | 26 of 26 |
| Random clicking, 20 runs on the last build | no errors, Undo exact in all; in one run Redo ended differently, and it did not happen again in two repeats |

The rooms and pens were built on the build just before the last fix (a click on a wall's dot). After that fix the unit tests, the walks and the random clicking ran again, and 79 of the rooms, all built right. **The whole farms were not measured again after round 29.** A sample of six was started, but the tool that builds them still expects the old way (that turning an empty room swaps its width and length, and that the width of a path stands in an open field), so its numbers say nothing about the editor. The tool has to be brought up to date first. The numbers of rounds 15 to 17 are the last ones.

## What changed

By round in `flow/next/BUILD_LOG.md`. Rounds 19 to 23 make the farm level faster to use, rounds 24 to 27 repair what first-time users ran into, round 28 answers the first two remarks above and round 29 the third.

## Not covered

- On the farm: walls or doors across a corridor, closed corridor ends, the fence between the clean and the dirty side, names on corridors and roads. A roofed corridor looks like an open path. One path has one width.
- Zoomed out, a name can cover the pens of a small room, and pen numbers are not shown on the farm.
- A new area in a pen comes in the middle, also when a trough stands there.
- There is no way to mark a tree, a tank or another thing a path has to go round.
- Back from a room goes to its zone, also when the room was opened from the whole farm (the rule for levels). Two testers were surprised by it.
- The drawing says nothing when a lying area is put over a trough.
- A round dot shows no number while it is pulled. That is a ruling.
- Farm edits are kept only while the console is open.

## For the owner to decide

1. ~~Publish rounds 10 to 29 to the canvas?~~ Yes, on 25 December, and the branch is shared with the developers.
2. **A corridor pulled wider moves the rooms on that side.** The other choice is that it stops at the rooms.
3. **Drawn paths follow a room or a door that is moved.** The earlier rule was that a drawn path stays.
4. **A room taken over its corridor turns round by itself**, with a line that says so and Undo.
5. **The lane card opens only the group that is picked.** The rule from round 9 was: no collapse or expand. It was the way to make the card tidy.
6. **The pen editor has Back and Done instead of Cancel and Save** on the card of the pen; Back keeps the changes. A single part still has Cancel and Save.
7. Still open from before: "Add a walkway across" against "no corridor tool"; whether a store can move to another lane; whether two rooms may have one name; whether a stall number becomes a place where an animal is recorded; corridors as wide as the gap against 1.2 m.
