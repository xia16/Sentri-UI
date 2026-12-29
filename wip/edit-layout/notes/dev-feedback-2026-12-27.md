# Dev feedback on round 29, checked on 27 December 2026

Two developers sent two reports on the published version (round 29, 25 December): 9 bugs and 17 suggestions. Every point was tried with mouse and keyboard on round 29 and on the local build (rounds 30 to 33), then tried a second time by another tester whose task was to overturn the first verdict. The repairs are round 34, made on the same day; [What was done](#what-was-done) says what each point is like now.

**Result: 19 valid, 6 partly valid, 1 a matter of taste, none without ground. Rounds 30 to 33 fixed two halves (the wrong device icons in 15, unreachable devices in 02) and made four points come up more often or worse (11, 12, 13, 16).**

The numbers are the ones in the reports. X1 to X3 are the unnumbered extra points at the end of each report. Line numbers are those of the local build in `flow/next/`.

## Bugs

| No. | Point | Verdict | What happens | Cause | Fix |
|---|---|---|---|---|---|
| 01 | No clear way to confirm a device's code | Valid | A click on the empty map saves the code and closes the card without a word. Enter saves too, but nothing says so | `flow.ui.js:1964`, `:1068` | A small tick in the field while the text is not saved; "Code saved" with Undo in the bottom line |
| 04 | At the farm only names can be clicked | Partly | Floor, walls and pens of a room do open it. The ground of a section or zone lights up with a click hand and does nothing. In Edit layout a press of 0.3 s does nothing, and a slip of 5 px moves the room by 0.5 m | `ActLayout3JS.dc.html:10690`, `:10740`, `:10752` | Lit ground opens its section or zone. A held press that did not move counts as a click. A room starts to move after about 8 px |
| 05 | Two cards on top of each other | Valid | In Farm view click a lane's letter, then Edit layout, then another letter. The old card stays behind the new one, also behind Add device and a pen's card | `ActLayout3JS.dc.html:10091` does not clear what was picked in View; `:12780` draws the old card inside a room | Clear the pick when Edit layout starts, and never draw the old card inside a room |
| 06 | A new section cuts through a room that was there first | Valid | Only a room exactly under the pointer is taken in. A click beside it, or a box over less than half of it, gives a section with 0 rooms and a border through the room | `flow.paths.js:203-212` | Take in every room without an owner that the box touches, and show it in the preview |
| 08 | The map flickers while a lane is dragged | Valid | Pen numbers and the pens themselves flash, also in lanes that do not move: about 50 times in one drag of 90 small moves | Each step rebuilds the room: `flow.ui.js:1542`, `:409`, `view.r9.js:85` | No fade and no growing for what was there before; no rebuild when the lane did not move |
| 12 | The offered place for a lane is in front of the door, the next one on the far side | Valid | First lane 70 cm in front of the opening. In a room with a set size the only + for the second lane can be at the far wall, so the letters run A, C, B | `layout.engine.js:568` looks at the door's middle, not its opening; `flow.ui.js:1704` | Look at the whole opening. Offer both places, beside the last lane and at the far wall |
| 13 | A lane with one pen can hardly be resized | Valid | Only the dot that adds pens shows. The dot for the depth is left out, and the pen cannot be made longer on the map | `flow.ui.js:1831`, `:1406` | With one pen: one dot for each side, and a + past the end for more pens |
| 17 | "Remove them" leaves an empty lane | Valid | The pens go, an empty strip and a loose letter stay, also after Done | `flow.ui.js:610` | Take the lane out when none of its pens is left |
| X1 | A path goes through walls and stays green | Valid | A path through two nurseries was accepted, 8.9 m inside each | `flow.paths.js:373` checks nothing between two free points | Go round the rooms, as dragging a point already does; red when there is no way |

## Suggestions

| No. | Point | Verdict | What happens | Fix |
|---|---|---|---|---|
| 02 | A water or feed line can be put on one lane only, then the panel takes over | Valid | All + marks go after the first lane; a click where the second stood opens that lane's card | Keep a + on the other lanes while the device's card is open |
| 03 | Delete for zone, section and room is hard to find | Partly | It exists, three clicks from the farm, with Undo. Nothing on the way says so, and the Delete key does nothing there | The pencil says what is behind it; the Delete key works |
| 07 | The card for choosing pens has no order | Valid | The name field has the focus. Only the farm's two own types are in sight; six groups are closed | Pen types first, starting with the three or four this farm uses most; the name below |
| 09 | A walkway across: one cannot see between which pens | Valid | Only every fifth number shows, and the bottom line does not say either | Show the numbers of the two pens beside the line |
| 10 | Lane card: what changes a part, what the whole lane | Partly | The actions say "lane", but "Exact sizes" mixes the pens' width and depth with the lane's distances. Locally "Turn the pens around" turns all of them while only one group is open | Pen sizes go into the group; a small arrow on closed groups; "Turn all 50 pens around" |
| 11 | A room snaps from too far away | Valid | Meant 2 or 3 m from a neighbour, a new room lands wall to wall. Locally this happens on both sides, in round 29 on one | A short pull, and the distance in the label |
| 14 | A door should catch on the middle of a wall and opposite another door | Valid | There is no such catch and no mark, on any wall | Two more stops and one thin line |
| 15 | Add device is all grey | Partly | The wrong icons (a drop for the temperature sensor) are fixed locally. The rest is taste | Show how many the room has already |
| 16 | A duplicated lane does not fit when a room stands beside it | Valid | "Make the room 10 m wide" answers "The room next to it is in the way". The neighbours can move over; the button compares with the wrong box | `layout.engine.js:1654`: compare with the walls, as `:1644` does. Tried in a copy: the rooms move over |
| 18 | Custom pen type looks like the same page | Valid | Same place, size and rows. The map says "Drag a pen type here", and doing that does nothing | Open the pen editor's screen at once, with this list as its first card |
| 19 | Pen editor: where to add a part | Partly | The button is in the top bar, its list 600 px away. A right click places the part one is carrying | "+ Add part" at the end of the list "In the pen"; a right click cancels |
| 20 | The models look realistic and a little old | Taste | From the second step of zoom all 200 stalls show every rail and turn into a grey mesh | Keep the plain pens until only a few fill the view |
| 21 | The wheel does not always zoom | Valid | A slow turn slides the map, and a quick two-finger swipe changes from sliding to zooming half way. The place under the pointer drifts off. Simulated steps, no real mouse yet | `ActLayout3JS.dc.html:10798`: decide mouse or trackpad once per movement, keep the place under the pointer |
| 22 | No view of one lane's water and feed | Valid | There is no lane card in Farm view, and "lane B, 2,840 l" is one fixed text in every room | A small lane card; "No reading for this lane" when lanes share a meter |
| 23 | No L-shaped room | Valid | The older version on `main` has "Reshape walls"; the new editor has no way to it. 5 of the 159 real barns in `flow/cases/` need it | Bring it back into the room's card |
| X2 | A path turns right at the door | Partly | It leaves at 23 to 32 degrees and touches the wall. The joint with another path can be read well | First 0.85 m straight out of the door |
| X3 | One cannot see what a thing lines up with | Valid | A dragged room is held in line with its neighbour and nothing says so. Lanes and walls do not catch at all | One thin line while it is held |

## Parts of the proposals that are not taken

These go against a rule of the owner, or cost more than they give:

- 01: holding a click back with a warning. Nothing is lost, and Undo is there.
- 02: a compulsory "Done" for each device.
- 03: a "Manage" menu in place of the pencil. The card behind the pencil already has all of it.
- 10: Delete and the other actions inside a "More" menu.
- 11 and X3: Alt to switch the snapping off. Nobody finds it, and a touch screen has no such key. With a short pull it is not needed.
- 18: a window in the middle of the screen.
- 19: a strip of parts that always stands at the bottom.

## Also found on the way

- **Zooming in too far at farm level makes the map blank** (published and local): seven to nine clicks on + do it, and only "Fit to the screen" or zooming out brings the map back. The camera ends up under the ground. Same place in the code as 21.
- When two lane letters touch, all letters of the room vanish and stay away, so no lane can be dragged (`view.r9.js:50`).
- Devices added in Edit layout do not appear in Farm view, which shows fixed sample devices.
- Dragging a lane can make the main door jump to another walkway without saying so.
- The preview line of a walkway through all lanes is wrong in a lane with other pen sizes.

## What was done

Round 34, on this branch. Each point has a walk in `flow/cases/walks/` (`f01.cjs` to `f23.cjs`, `fx1.cjs` to `fx3.cjs`, `fblank.cjs`) that fails on the build the points were checked on and passes now. Afterwards three testers who had not built anything went through all the points again, and what they and first-time users found besides was repaired too (see [the note of round 34](edit-layout-round34-2026-12-27.md)).

| No. | Now |
|---|---|
| 01 | While a code or a name is not saved, a tick stands in the field. The tick, Enter and leaving the field save it, and the bottom line says "Code saved" with Undo |
| 02 | While the card of a water or feed line is open, every lane it does not serve has a + and every lane it serves a tick. No "Done" for each device. One click also takes a lane off that is served only in part |
| 03 | The pencil says what is behind it ("Room details: name, size, copies, delete"), and the Delete key works with that card open |
| 04 | The ground of a section or zone opens it. A press that did not move is a click, however long. A room moves only after 8 px |
| 05 | Edit layout starts with nothing picked; two cards never lie on each other |
| 06 | A new section or zone takes in every free room it touches and shows that before the click |
| 07 | The card of an empty lane starts with the pen types, the four most used on this farm first. The name stands below |
| 08 | Pens, numbers and letters no longer flash, and letters no longer vanish. The marks of the devices stay where they are |
| 09 | The numbers of the two pens beside the line show, and the bottom line says "Click to put it between C17 and C18" |
| 10 | Width and depth of a pen are in the picked group, distances in the lane's "Exact sizes", and the action says "Turn all 50 pens around" |
| 11 | The pull to a neighbour is about 12 px, and the distance is in the label before the click. Seen from near, a dragged room goes in steps of 10 cm, so every width of a corridor can be left |
| 12 | The main door nobody has placed steps aside for a lane and says so. Add lane offers a place beside the last lane and one at the far wall |
| 13 | A ring changes a size, a + adds pens, on every lane, also with one pen |
| 14 | A door catches on the middle of a wall and opposite another door, with one thin line |
| 15 | Not done: look |
| 16 | The room grows and its neighbours move over, with one Undo for all of it. A road or the edge of a zone does not stop them: partly done |
| 17 | A lane that loses its last pen goes with it |
| 18 | "Custom pen" opens the pen editor's screen at once |
| 19 | "Add part" also stands at the end of the list "In the pen". A right click puts back what is carried, everywhere |
| 20 | Not done: look |
| 21 | Mouse or trackpad is decided once per movement, and the place under the pointer stays. Tested with simulated events only: try it once with a real mouse and a real trackpad. A Magic Mouse sends the same events as a trackpad, so it slides the map |
| 22 | A click on a lane's letter in Farm view opens a card with its pigs and today's water, feed and climate. Devices come from the layout; the readings are sample numbers from one function (`vdRead`). Devices also stand in the bar of the farm, a zone and a section: by kind, with the rooms they are in |
| 23 | "Reshape walls" in the card behind the pencil: drag a corner in for an L, a + on a wall for a notch |
| X1, X2, X3 | A path goes round rooms and leaves a door straight; one thin line shows what a dragged room is in line with |
| Blank map | The camera stays above the ground; the map no longer goes blank when zoomed in far |

## What the owner said

On 27 December: fix them, and leave out what is style or taste. So 15 (colours) and 20 (the look of the models) are not done. 22 (a lane card) and 23 (rooms that are not rectangles) are built.
