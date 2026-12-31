# Round 47: whole jobs, walked like a real tester (31 December 2026)

The owner asked for walkthroughs as a real tester would do them, for one consistent design, and for a tree that remembers what was walked, so that a design change marks only the walks it touches.

Seven testers each did two whole jobs on round 46. They saw pictures of the screen and had a mouse, a keyboard or fingers, nothing else. They are agents, not farmers: read what they found as faults to look into, not as a measure. Two others then repeated each of the 38 findings and looked for its cause.

After the repairs three jobs nobody had done were walked as well: the evening round in the dark, the first day on an empty farm, and a morning round on a farm of two wings and eighteen rooms. They gave the last five lines of the table.

Every step of the 17 walks, and how it went, is in [the tree](walk-tree.md).

## What was repaired

| What the walkers met | How it is now |
| --- | --- |
| A red dot beside the farm's name was clicked, and nothing opened | It is a number and opens the list: urgent first, then watch. The farm moves out from under the list |
| Rooms with coughing or off-feed animals looked clean on the farm | They have their number in brown; red stays for urgent |
| "To do 5" did not show which five | Only the picked pens keep their name and sign |
| A sow in a group pen had another card than a sow in a stall: no log, no performance, a "Due" that did nothing | One card for every sow. What is due can be clicked |
| "No task running" on a sow under treatment | Her treatment stands on top, with its day |
| Search did not find "lame" | It finds animals by what is the matter with them |
| A tip lay over the sow's number | It opens under the chip, and only after the mouse was moved |
| A red sign in the middle of a large pen, far from the sow | It stands over her |
| A new camera stood in another place in Farm view, watching other pens | The same place and the same pens in both modes |
| "Right wall", with the room turned on the screen | "Right wall as you enter" |
| Cards had different heads, closers and pressed buttons | One head, one ✕ at the right, one pressed look, one set of greys |
| "Front wall" for a feeder that stands in the pen | "Near the front wall" |
| "Heads to the wall" under "Turn the pens around": is it now, or after? | "Now heads to the wall" |
| A door somebody had placed moved along when deeper pens came, without a word | The message says so |
| "Without an ID: 2" in one pen, "With an ID: 4" in the next | "With an ID: 7 of 9" everywhere |
| "Empty" for a washed room and for one that is drying | "Empty, washed" and "Empty, drying", also where there is little space |
| "Click …" for somebody with fingers | "Tap …" |
| "50 of 52 on" for the heat lamps, and not which two are off | "Off: A26, B26" below it, up to eight pens |
| The entry "Night" in the menu, also when it was night | "Day" when it is night |
| A farm without a room was a green field in Farm view: a search that finds nothing, a Select with nothing to select | "Add the first room", where Edit layout has it. It opens Edit layout and puts the room down. The entries that lead nowhere are gone |
| On a farm of eighteen rooms some rooms with a brown sign had no name on the map, while rooms without one had | A room with a sign keeps its name, red before brown |
| A row of the list named one pig, 458718, and opened her pen | It opens that pig, as Search does |
| The pens in the card of a lane: five rows built in five ways, three left edges (the owner: "isn't it really messy?") | One column of labels, one of values, two buttons. "Put a space here" is one of the kinds behind Change |
| One pen picked out of a group could be edited and deleted, but not changed to another kind | Change, as for a group: a boar pen in the place of stall B13, the others stay |
| Fields stood 6 px further out than the arrows and buttons above them, in every card | One right edge |

Tried and taken back: a room that keeps its direction when a list opens beside it. It came out a quarter smaller, and round 46 wants it to fit.

## For the owner to decide

These met several walkers. The numbers are those of the [list of rounds 36 to 45](edit-layout-rounds36-45-2026-12-29.md).

1. **Question 3, a new room is full of invented pigs.** Three of the seven met it; the number of pigs of the farm goes up with it. On an empty farm the first room has eleven sows with piglets as soon as it is saved. Proposal: a new room is empty.
2. **Question 2, pens with pigs in them are deleted without a word.** Twelve sows and three boars were gone from Farm view. Proposal: the message that is there says how many lived there.
3. **Question 12, Select with one sow open picks her whole pen,** 20 sows. Proposal: it picks her alone.
4. **Can a check be ticked off in the console?** Nothing on the map records one. If it can: on the sow's card, where the task stands.
5. **What is due today in a room** shows only after a sow's task was opened. Proposal: search finds batches, and opens the page that exists.
6. **Free places** are only in Edit layout. Proposal: "4 of 6 gilts" on the pen's card in place of "4 gilts".
7. **The copy of a room** goes to the end of the row, behind the nurseries, and not beside the room it was made from. A drag puts it there.

## Not part of this folder's work

The first page and the map tell different stories. Health counts 22 animals, the map shows 19 with other causes. Batch 32 is weaned on the first page and suckling on the map. The first page says 9 November, the map 3 November, the batches 30 October. And on the first page, *Batches*, *Task schedule*, *Day plan*, *Initiatives*, *Open Health* and *Treatment* look like buttons and open nothing, although some of their pages exist.
