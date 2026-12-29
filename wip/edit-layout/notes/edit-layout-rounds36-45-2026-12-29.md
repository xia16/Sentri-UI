# Edit layout and Farm view, rounds 36 to 45 (28 and 29 December 2026)

The owner stopped the work on 29 December after the fourth pass of testers and its repairs. **No pass has come back empty yet**, so more faults of this kind are to be expected: see "Where to go on" at the end.

The owner asked for three things on 28 December: repair the 19 points of [the developers' second report](dev-feedback-2026-12-28.md), do another round of improvements, and let many testers go through every workflow, so that the developers find no more faults. Drawn paths are to be taken as data, for the walking order of people later.

## How it was done

1. Rounds 36 and 37 repaired the 19 points and what was seen on the way.
2. Then passes of testers. The whole prototype is cut into 50 flows (`e_` Edit layout, `p_` pen editor, `v_` Farm view, `s_` small windows, touch, words and numbers, `j_` whole jobs). Each flow gets one tester with a mouse, a keyboard and pictures of the screen. What they find is done again from a fresh start by a stronger model, which tries to show that it is no fault and looks for the cause. Only what survives is repaired.
3. Every repair has a browser walk that fails on the build before and passes on the new one. After a merge all walks run again.

| Pass | Build | Findings | Confirmed faults | Heavy | Middle | Light | Repaired in |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | round 37 | 115 | 101 | 5 | 49 | 47 | round 38 |
| 2 | round 38 | 82 | 80 | 4 | 42 | 34 | rounds 39 and 40 |
| 3 | rounds 39 and 40 | 74 | 71 | 5 | 37 | 29 | rounds 41 and 42 |
| 4 | rounds 41 to 43 | 68 | 59 | 2 | 24 | 33 | rounds 44 and 45 |

Heavy means that work is lost, the wrong thing is changed, or a job cannot be done. The number goes down slowly, for two reasons: each tester begins where the last one stopped, so every pass looks at other places; and part of what is found comes from the repairs themselves. So since round 42 a fixer goes through a whole class of faults and not only the place that was named: every text field with a Chinese input method, every button that deletes with a double click, every handler of the older editor that can still be reached from Farm view.

## Tools that came out of it

- `flow/tools/audit.cjs` (`AUDIT=1` before a walk) looks at the page after every action: text cut off, things over each other, buttons too small, lines that are not true, Undo that changed nothing.
- `flow/tools/monkey.cjs` presses at random, in Edit layout, in Farm view and in the pen editor (`PEN=<id>`). It finds crashes and dead ends, not things that look wrong.
- `flow/tools/lean.cjs` also makes the names inside functions short (with terser, which comes with `npm i`; without it the page is just longer). That gave back some 130 KB under the 2 MiB the canvas allows.

- `flow/tools/fuzz.mjs` runs the page without a browser (`headless.mjs`) and presses, drags and types at random. After every step it checks the rules in `rules.mjs`: nothing stands on anything else, Undo gives back what was there, what is said is true. `--play` repeats one chain, and `ONLY` and `SHRINK` make a long chain short.
- `flow/tools/names_sheet.cjs` counts letters and numbers on the map that stand on another pen, off their pen, or are missing, over some 800 views.
- `flow/tools/netcache.cjs` keeps what a page loads from the internet, so that a slow line does not fail a walk.

What each repair does is in `flow/next/BUILD_LOG.md`, "## Round 36" to "## Round 45". New fields of the farm document (`meets`, `led`, `join`, `auto`) are in `flow/next/layout.schema.md`.

## Changed on purpose

- Zooming out ends one step after Fit, counted from the size of the farm, so a large farm can go farther out than a small one (the owner, 29 December: the farthest zoom had no purpose).
- "Delete 2 rooms?" is not asked any more in Edit layout: picked rooms go at once, with a line and Undo, as a single room always did.
- "Space, not a pen" is out of the list of pens; Add space in the bar does all of it.

## For the owner to decide

1. Where Back from a room leads: one level up (now), or to the farm.
2. Should it be said when a room has fewer places than pigs live in it.
3. Is a room that was just added empty in Farm view, or full of sample pigs (now).
4. Should a room that changes its kind be offered a move to the section of that kind.
5. Should the road or the edge of a zone stop neighbours that a growing room pushes over.
6. Room lights as a kind of device.
7. The actions of a lane behind one entry instead of on its card.
8. In Farm view, does a click on one sow in a crowd always open her own card.
9. After a room is dragged back, does the zone that moved over for it go back too (now only with Undo).
10. May a section have rooms in two places: its ground is one box round them all, so it lies under the sections between them.
11. Run the lane the other way: keep all pens and let the room grow, or drop the pens that do not fit (now, with a line and Undo).
12. May Select act on one pig of a group pen (now it takes whole pens).
13. Quarantine's 36 places count as Gestation.

Smaller: a device without a code shows readings; the road of the sample farm is drawn but is not in the document, which matters once walking order uses the paths.

From the fourth pass, matters of taste that were left as they are: nothing is asked about the other lanes when a lane that was just made with Duplicate or "Same as" is changed at once; the line after Done does not name a zone that was deleted; Select cannot hold pens of two rooms; "Make this like another room" leaves out devices that have no code; the names of walls on cards are as seen from the main door.

## Where to go on

1. A fifth pass of testers on this state. The passes found 101, 80, 71 and 59 confirmed faults; stop when a whole pass finds nothing new.
2. The faults that are known and not repaired:
   - **Rooms.** A room that is dropped against others, which make way, and dragged back in a second drag does not bring them back, and can come back turned half round. A room dragged away and back can leave its section, or its zone can take in another room on the way. "Barn 1 is the same as Barn 2 now" can be said when it is not true (the main door was moved to another wall first).
   - **Road and paths.** The yard road is drawn under a room that is put on it. A path with a width of its own can get a small bend over the corner of a room. After a room is turned four times a suggested path can lie elsewhere. Rooms in no zone at far ends of the farm count as one ground for the road.
   - **Lanes and doors.** A lane that is dragged (not added) in front of a door does not make that door step aside. A lane across fills the room from wall to wall, so nobody gets past it. A lane across that stands beside a longer lane can jump nearer to the door when it is made smaller. In the pen picking of a moving floor, a click on a pen that the floor does not serve does nothing and says nothing.
   - **Numbers and names on the map.** Where a device's mark lies on a small pen, its number stands 25 to 35 px off. In small pictures the last number of a middle lane can be missing. The name of a space can stand 23 to 50 px from it. In Search the short name of Farrowing Room 4 can stand on Farrowing Room 3. The name of a room that is half under the top bar can stand on the room beside it.
   - **Pen editor.** A quarter turn is refused for some long pens and T-pens that would have room. A drinker whose place is typed and typed back can end 24 cm off. 0 as a distance is taken as the nearest place without a word. "Two-sided" still says "Through the wall" on a side without a wall.
   - **Farm view.** The link to the batch on a sow's card is 20 px high, and the filters of the task page 36 px (the rule is 44).
   - **Duplicate room.** The closed row "Exact sizes" shows only the corridor, not a changed space between the rooms.
   - **Audit tool.** It reports a number on a neighbour's pen for a lane that is lifted in the hand (`L.fcLift`): a false alarm.
