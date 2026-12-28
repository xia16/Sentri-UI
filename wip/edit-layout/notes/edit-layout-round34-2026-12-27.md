# Edit layout and Farm view, round 34 (27 Dec 2026): what two developers found

Two developers used the published version (round 29) and sent 9 bugs and 17 suggestions. Each point was tried first and judged ([dev-feedback-2026-12-27.md](dev-feedback-2026-12-27.md)): 19 valid, 6 partly, 1 a matter of taste. The owner: fix them, and leave style and taste alone. So points 15 (device colours) and 20 (the look of the models) are not done. The table "What was done" in that note says what each of the others is like now.

## How it went

1. **Repair.** Six repairs side by side, each in a copy of its own and by area: map, view, rooms, lanes, cards, walls. Then merged into one.
2. **Try to break it.** Eight testers who had built nothing: three went through the developers' steps again, one built two real farms from nothing, one undid everything in random order, one used small windows, touch, Plan and turned rooms, one did the daily work in Farm view, and one compared every control with the version before. All developer points held or were nearly there, and 62 more faults came up, 49 of them older than this round.
3. **Second repair.** Seven repairs side by side: keyboard and Undo, things held in the hand, lanes, rooms and doors, the farm with its zones and paths, names and marks on the map, Farm view. All 62 were repaired; two are repaired in part (see the end). At the same time three first-time users did a whole job each on the build before it, and what stopped them was repaired as well: rooms that had moved over come back when the room gets smaller again; the floor a deleted lane leaves is used by the pens beside it before the room grows; a feed line, camera or lamp that served only the deleted lane goes with it; the note after Done no longer counts rooms that were only pushed; a copy of a room keeps the distance the rooms of its section have; the list of pens starts with the room's own kind.
4. **Fresh eyes.** Four new testers went through the repaired faults once more on the merged build: of 64 (two are named twice) 58 were gone, 6 mostly gone, none back. They found 31 new ones, at least 26 of them older than this round. Six people who had never seen the editor did the same six whole jobs as in rounds 30 to 32, on their own, from opening to leaving, in 22 minutes each:

   | Job | Done, last of rounds 30 to 32 | Done now |
   | --- | --- | --- |
   | Correct a farm somebody else set up | 97% | 100% |
   | Changes of one day, one of them put back later | 97% | 95% |
   | Rebuild rooms for other pigs | 88% | 93% |
   | A farm that gets a new wing | 100% | 95% |
   | Devices in several rooms | 98% | 85% |
   | A whole barn from a drawing | 80% | 55%, out of time |

   On the first build of this round the same three jobs had given 93% (rebuild), 48% (drawing) and 94% (new wing). The drawing, a barn of 40 m with twelve rooms and corridors of 2.4 m, is the one job nobody finishes in the time.
5. **Third repair.** Seven repairs side by side for the 31 faults and for what held those six people up, and a few more while the seven were put together. Devices stand in the bar of Farm view on every level now, by kind and with the rooms they are in ("Which rooms have a temperature sensor?" had no answer). "Put it back as it was" is offered after Done as well. A room can be moved by 10 cm and says what is in the way. Duplicate lane leaves the first lane where it is. A lane behind another one can be dragged. What is typed is saved before the next tap does something. A zone takes its drawn paths along, and two zones no longer lie over each other. Nearly every repair has a walk or a unit test that fails on the build before. **The six jobs were not done again after that, so the table shows the build before the third repair.**

## The faults worth knowing about

- **A size pulled in a turned room ran away.** The ring for the depth of the pens followed the wrong direction: 45 pixels made pens 60 m deep and pushed the neighbours aside.
- **A new lane swallowed the walkways.** Put into free floor, it kept its usual depth and usual walkway, and all other walkways went to nothing; or it was refused although there was room.
- **Paths went through buildings** when a room grew or was moved onto them, and a zone that grew slid over the zone beside it. Paths now go round, and the next zone moves over.
- **Work was lost by Undo and Esc.** Cmd+Z in a field took the device away and not the letters; Esc while something was held left it where the hand was; one Undo in Reshape walls stopped the screen.
- **The farm map hid rooms with urgent pigs.** Two gestation rooms lost their red mark when names did not fit. The mark now stays, and what gives way is a name without one.
- **In Farm view, Select did nothing.** Move, Treatment, Vaccination and the rest gave no answer. They now end Select and say what was asked for and for how many ("Move for 3 sows (preview: nothing is sent)").
- **Pigs changed with names.** Renaming a room changed the age and weight of its sows, renaming a lane emptied it, and deleting a pen in the middle made the last pig vanish. Pigs now stay with their pen.

## Last check

All of it on the last build:

| Check | Result |
| --- | --- |
| Unit tests | 512 of 512 |
| Walks through the page, one per behaviour | 151 of 151, each at the first try |
| Random clicking, typing and dragging, 12 runs of about 35 steps | no errors; Undo back to the start and Redo to the end gave the same farm every time |
| Size of the built page | 228 KB under the 2 MiB limit of the canvas |

The 159 real rooms, 156 real pens and the whole farms of the earlier rounds were not all built again.

## Partly done, or open

- **A growing room pushes its neighbours over whatever is there** (point 16). A road or the edge of a zone does not stop them. Whether it should is a question for the owner.
- **A new room full of pigs.** The example herd fills any room, also one that was added a minute ago. Two people took the numbers for places.
- **Fewer places than pigs.** When pens are deleted or made bigger, the pigs that no longer fit are simply gone from Farm view, and nothing says so.
- **From far off a room still jumps** to 1, 2 or 3 m from its neighbour. Seen from nearer (12 px to a metre) it goes in steps of 10 cm.
- **A room dropped onto other rooms** can land far away, up to 27 m. It says how far, with Undo.
- **A path between two sections** can get needless bends when one of them moves by a few metres. It was so before this round.
- **A lane that is dragged to the opposite wall** keeps the side it looked to, so its gates face the wall. "Turn the pens around" is on its card.
- **Mouse or trackpad** (point 21) was tested with simulated events only. Try it once with a real mouse and a real trackpad.
- **With the chat open on a small screen**, in Plan, the line at the bottom lies over the lower edge of the open zone, where one of its four dots is. The dot shows above the line and can be dragged.
- Safari and a real touch screen were not tried.

## For the owner

1. Where should Back from a room lead: one level up, as now, or to the whole farm? People expected the farm again.
2. When a room has fewer places than pigs, should it say so before Done?
3. Should a room that was just added be empty in Farm view?
4. When a room changes its kind, should it offer to move to the section of that kind?
5. Should a road or the edge of a zone stop the neighbours that a growing room pushes over?
6. Should the lights of a room be a kind of device in Edit layout? Farm view had a page for them that showed made-up lights; it is gone, because the layout knows no lights.
7. Two suggestions of the developers would change a card that was already agreed on: the actions of a lane behind one entry (point 10), and the list of parts in place of the details of the pen in the pen editor (point 19). Do them?
