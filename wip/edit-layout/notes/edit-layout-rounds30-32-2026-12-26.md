# Edit layout, rounds 30 to 32 (26 Dec 2026): whole jobs, from opening to leaving

The owner asked for three hours of work on the design of the user flow. Up to round 29 first-time users were given one thing to build. This time each got a whole job, as it comes up on a farm, and had to get from the first page to the last alone.

## What the three rounds changed

| Where people got stuck | Before | Now |
|---|---|---|
| The same change in every farrowing room | made again in each room | one question after the first: "Give Farrowing Room 3 and 4 the same pens?" |
| One more room at the end of a row | an empty "Room 1" to be furnished | "Same as Weaner 5": pens and the next name in one click |
| Another kind of pen | delete the lane, start again | "Change" on the pens |
| An office, a store, a wash place | three levels down in the list of pens | "Add store" in the room's bar |
| A room changed by mistake some steps ago | Undo through everything since | "Put it back as it was" |
| Two rooms in the wrong order | move one away, move both | drop one on the other |
| Stalls that should run the other way | delete and rebuild | "Turn only the rows" |
| What else has moved | nothing said so | named: "Weaner 1 to 6 moved over" |
| What Done has saved | "Layout saved, 5 rooms" | "Layout saved · Weaner 6 added · Farrowing 2 changed" |

By round, with the reasons, in `flow/next/BUILD_LOG.md`.

## How it was tested

Six agents who had never seen the editor got one job each. They saw only pictures of the screen, and `flow/tools/cold.cjs` played their mouse and keys:

- **daily**: a month of small changes on the sample farm
- **rebuild**: a summer's rebuilding: a nursery becomes a farrowing room, stalls become group pens
- **plan**: a hand-drawn plan of a new sow barn, from nothing
- **handover**: somebody else's half-finished farm and a list of what it should be
- **devices**: an electrician's note: cameras, sensors, water lines
- **grow**: a new wing with six finishing rooms

Each group was new and got the build of its time. The testers are agents, not farmers, with one tester per job and build, so read the numbers as a direction.

| Job | Before round 30 | Round 30 | Round 31 |
|---|---|---|---|
| daily | 97% | 97% | 97% |
| rebuild | 85% | 93% | 88% |
| plan | 45% | 65% | 80% |
| handover | 97% | 97% | 97% |
| devices | 60% | 95% | 98% |
| grow | 40% | 100% | 100% |
| **Average** | **71%** | **91%** | **93%** |

How easy it felt, from 1 to 7: 4.4, then 5.3, then 5.2. The share went up and the ease did not, because the later testers got further and met more.

**Round 32 answers what the third group wrote down. No new group has seen it yet**, so there is no number for it. Each change was looked at on the farm where the tester had stumbled.

Three pairs of pictures, round 29 beside round 32: [rounds30-32-before-after.jpg](sheets/rounds30-32-before-after.jpg).

## Last check

| What | Result |
|---|---|
| Unit tests | 342 of 342 |
| Walks, one per behaviour | 42 of 42 (8 of them new) |
| Real rooms, every sixth of the plans | 26 of 27, two builds before the last. The 27th failed because "Add pens" had been taken off a row that holds only a store; it was put back |
| Real rooms with a store | 18 of 18 on the build before the last, the failed one among them |
| Random clicking, 18 runs | no errors, Undo exact in all |

The last build differs from the one before in one line, `flBare`. The unit tests, the walks and the random clicking ran on the last build.

**One fault is also in the published round 29.** An empty room dragged on the farm so that it stands with its back to a corridor stops the page (`flBare` measured the room that was open, and on the farm none is). Random clicking found it at the very end; it is repaired here, and the walk `e8` covers it.

Redo ended differently in one run of an earlier build with as many steps as before, and not again in three repeats of the same run. The same was seen once in round 29. When the last random action is an Undo, the test redoes one step more than it compares with; that explains the other differences it reports, not this one.

## Not covered

- The whole farms of rounds 15 to 17 were not measured again. Their tool still expects the way things worked before round 29.
- The 157 real rooms and 156 real pens were not all built again either; the walks and unit tests cover the parts that changed.
- Farm edits live only as long as the page is open.
- An offer that was answered with No does not come back. The way to it later is "Make other rooms like this" in the room's card.
- A lane is duplicated one at a time. Five rows of stalls are four clicks.
- Nothing on the map gives the distance between two rooms that already stand; it shows while a room is placed or dragged.
- Rooms side by side do not share a wall, so five rooms of 8 m measure 41.8 m. On hand-drawn plans they are 40 m.

## For the owner

1. **Back from a room, and a click on the room next door.** Both go up one level, to the zone, as decided in round 9. At least five testers across the three groups came from the whole farm and expected Back to return there, or clicked the pale room next door and expected it to open. Should Back lead to where one came from, and should a click on a neighbour open it? Nothing was changed.
2. **Pigs in a room that gets smaller.** A nursery with 470 weaners can be changed to hold 240, and nothing says so. Should the editor say it? It never enforces space, so this would only be a line.
3. **The section of a room that changes its kind.** A nursery that is made into a farrowing room still stands under the heading Nursery. Should the editor offer to move it?
