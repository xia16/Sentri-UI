# Edit layout, round 35 (28 Dec 2026): each step shows only the marks it needs

The owner sent a picture of a room in which a device was being added, and wrote: "this is looking quite overwhelming". While it was being repaired they sent a second picture, of the + marks of Add lane: "these are really weird". Before and now: [sheets/round35-before-after.jpg](sheets/round35-before-after.jpg).

## What was wrong

Every kind of mark (pen numbers, letters of the lanes, doors, devices, places to click) had its own good reasons to be there. Nobody had looked at the sum. Counted in Gestation 1, 206 pens and 12 devices, on a screen of 1440 x 900; first the marks on the map, then how many pairs of them lay on each other (measured on the 44 px that can be pressed, not on the smaller circle that is drawn):

| Step | Before | Now |
| --- | --- | --- |
| Room just opened | 46, 1 | 32, 2 |
| Add lane | 68, 6 | 5, 0 |
| Add door | 56, 0 | 1, 0 |
| Add device, the list | 45, 3 | 6, 0 |
| A camera chosen (the owner's picture) | 55, 6 | 22, 0 |
| A sensor chosen | 45, 3 | 6, 0 |
| A fan chosen | 45, 3 | 2, 0 |
| Add space (was "Add store") | 58, 0 | 19, 0 |
| A lane picked | 45, 6 | 14, 0 |
| A door picked | 45, 3 | 6, 0 |
| A device picked | 49, 6 | 24, 1 (8 of them greyed) |
| Room details | 47, 5 | 10, 0 |

The farm, the pen editor and Farm view were counted too. They were calm and are left as they are.

## What it does now

One rule: **a step shows what one needs to do it, everything else stays away.** One table holds it (`focusOf` in `flow/next/flow.focus.js`), so the next kind of mark or step has one place to be decided in.

- **Pen numbers** only where one chooses a pen, and far apart: 1, 25, 50 in a row of stalls. In a lane that is picked closer together. The pen under the pointer and the pen that is picked always say their number.
- **Devices** when the room is at rest, and while one is added only those of the same kind (for a fan or a controller: what hangs on the walls, because it needs a free place there). At rest they are drawn smaller, 24 px instead of 30, and grow under the pointer; the place to press is 44 px as before. While the card of one is open the others are greyed and can still be clicked, because one goes from one to the next to type their codes.
- **Where something can go looks the same everywhere**: a quiet green field, stronger under the pointer. The dashed boxes are gone.
- **Add lane**: a strip as long as the lane would be, with a + in its middle, for each place where one fits. The four walkways between two lanes had a + each, crowded in the middle of the room and lying on the pens. Now a walkway is lit, with its +, while the pointer is over it, and a click there puts the lane there. The line says so: "Click a +, or between two lanes". The strip itself can be clicked too, also outside the wall. In a room where nothing else fits, the walkways show at once. On a touch screen, where nothing hovers, a tap in the walkway does it.
- **The list of devices closes** once a kind is chosen. The line at the bottom names it ("Drag along the pens the camera watches, or click a lane"). Esc, or Add device again, opens the list.
- **A +** stands only on lanes that do not have such a device on every pen yet. A click or a drag on any lane works as before.
- **The dots that say "drag me"** are only on what this step drags.
- The green fields used to lie over the bars and over the open menu; they lie under them now. When the menu needs the place of the line at the bottom, the line waits until it is closed.

## How it was tested

- **Two people who had never seen it** (played by fresh agents, each with eight jobs in rooms of the demo farm: devices, and lanes, doors and stores in a window of 1280 x 720) finished every job. Both called the steps quiet. What was still too full for them was the room at rest, with its round device icons; that is why these are smaller now. They had the first version of this round, before that change and before the new Add lane.
- **A judge who did not know which picture was new** compared 13 pairs: calmer 13 of 13, clearer 9, the same 3. In one the old one was clearer: Add lane had lost its outlines. The strips came from that.
- **A reader of the code** found four faults, all repaired: the numbers beside a walkway across changed places under the pointer; the names on the farm stayed faint after Add door and Back (older than this round); numbers disappeared from large pens when their lane was picked; two steps the table did not know.
- **A tester who looked only for what had been lost** compared both versions step by step and found seven things, all repaired: the number of the pen under the pointer did not come up on up to 4 of 10 pens (a device or another number was in the way); a picked pen had no number, and a picked lane of six large pens only its first and last; Undo of a device could not be seen while a lane was open (the card closes now); choosing another kind of device took three clicks (Add device again is the list now); a finger saw no outlines for Add lane; a + moved away from the pointer; zoomed in, the large pens lost their numbers. The walk `r35b` guards these.
- **On the last build**: 524 unit tests, all 153 browser walks (two of them new: `r35` for what stays away, `r35b` for what must not get lost), and four rounds of random clicking with every step undone and done again, all without a fault. Add lane and a camera were also placed with touch events.
- **Not tested**: a real tablet, and new first-time users on the last build. The two above had the first version of this round.

Faults the testers met that are older than this round, repaired in passing: a sensor jumped 27 px away from where it was clicked; the line said "Drag it to other pens" just after a camera was clicked, where the dots are what one needs; after "This lane" the editor still asked whether the other lanes should follow; a click on free floor behind a short lane put the lane somewhere else.

Known and left:

- The big pen of the Sick room is drawn with a heat lamp although no heat lamps serve it.
- In the list of devices in Farm view a camera on part of a lane is called "Door end" like the one that watches half the room.
- The chat that was open before Edit layout comes back after Done only when nothing was changed.

## "Add store" is now "Add space"

The owner asked what "Add store" was, and then: "It's like add a space. that is not a pen". The button, the direction line, the list of pens, the pen's card and the name of a new space all say space now. One types the real name over it: Wash area, Office, Storeroom.

## For the owner

- **A space in the place of a pen with pigs in it**: their number disappears from the farm (Gestation 1 goes from 152 to 151) and nothing says so. This belongs to the open question of rounds 30 to 32: should the editor say it when a room has fewer places than pigs? Also, the pens behind the space get the next lower number (C13 becomes C12), without a word.
- The other open questions of rounds 30 to 34 stay open.
