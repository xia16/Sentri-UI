# The developers' second report, on round 34, checked on 28 December 2026

Two files, 8 bugs and 13 suggestions, 21 points in all. Each point was tried on the build of round 35 (and mostly on round 34) by one tester, then a second tester tried to overturn the verdict. The numbers are the ones in the reports; they are not the numbers of [the first report](dev-feedback-2026-12-27.md).

**Result: 10 valid, 9 partly valid, 1 taste, 1 a question for the owner. The 19 valid and partly valid points are repaired in rounds 36 and 37; see [What was done](#what-was-done).** The browser the walks run in hides scrollbars, which is why 14 was never seen here.

| No. | Point | Verdict | What happens now | Smallest repair | Not taken from the proposal |
| --- | --- | --- | --- | --- | --- |
| 01 | Zone icon looks broken, labels look alike | Partly | One click on Pigs or Devices makes the name "Nursery" vanish, and its rooms 1 and 2 read as Farrowing (`ActLayout3JS.dc.html:8021`). The icon is look | A zone or section name steps aside along its own edge before it is hidden | New icons and fills |
| 02 | No search | Valid | There is none; the chat field is a placeholder | One search icon in the Farm view bar, one card that closes after the pick | Sow numbers in Edit layout |
| 03 | Right click and Enter have no rule | Valid | Right click does not close a picked pen. In a path it takes away all points, and Undo does not bring them back. Enter does not press "Add the walkway" (`flow.ui.js:1048`, `:1179`) | Right click does what Esc does but never leaves the room; in a path both take off one point; Enter presses the card's black button | Right drag to move the map: it turns the view |
| 04 | Too many pigs in a pen go through one another | Partly | From somewhere between 47 and 56 sows in a pen of 20 stalls, under 1 m² each | Draw only what fits, flagged pigs first, and say "47 of 56 shown" in the pen's card | Never more than the number of places: that hides pigs that fit |
| 05 | A path is cut at the edge of a zone or section | Valid | Pieces at three heights with nothing between them, and green bars across a picked path (`flow.paths.js:1056`, `:1065`) | A short sloping piece at each cut | Taking the heights of the ground away |
| 06 | Path and road look different, the path is too loud | Taste | True, and nothing works wrongly because of it | None; look again after 05 | |
| 07 | Automatic bends forget other rooms | Partly | Rooms are gone round. But with doors at right angles 16% of the pairs are refused although there is a way (`flow.net.js:451`, a real corner is thrown away). The gap marked red is no fault | Lower the limit to 1e-6: refusals went to 0 in a trial copy | |
| 08 | A drawn path can be dragged away whole | Valid | Both ends leave their doors without a word, and the path is caught from 14 px beside it (`flow.paths.js:751`, `:378`) | Ends stay on their doors, only the part between moves | No dragging of paths at all |
| 09 | Drawing is easier in Plan | Partly | Changing between 3D and Plan always goes back to the whole farm (`ActLayout3JS.dc.html:14290`) | Keep the middle of the view and the zoom | Changing to Plan by itself |
| 10 | What are paths for | Owner | Read for where a door leads, the path's name and corridor widths; nothing else uses them | None until the owner says | Fences in place of paths |
| 11 | A zone does not catch on another zone | Valid | Whole metres only, no line; rooms have both (`flow.yard.js:36`) | The short pull and the thin line that rooms have | A switch for it |
| 12 | Bottom bar and message do not line up | Valid | 12 px apart (`flow.guide.js:60`, `ActLayout3JS.dc.html:14314`) | One bottom edge and one height | |
| 13 | Devices that come along with a copied room | Valid | **Duplicate room copies the codes.** A copy of Gestation 2 brings a second alarm for the same stopped feed line, in a new, empty room (`layout.engine.js` `copy_room`). "Make this like another room" does it right | The copies get no code and a new id, and the line after copying says so once | A form before copying, lists of things to do |
| 14 | Uneven right edge, sideways scrollbar | Valid | On every computer that always shows scrollbars: content of 340 px in 337 (`flow.ui.js:2109`) | One style rule for the scroll area | |
| 15 | Cards for pens are too long | Partly | "Delete lane" is below the edge in most rooms. A 2K screen shows no more, because the page is enlarged | One closed row for sizes; the title is the name field | Icons alone for Edit and Delete |
| 16 | A line for several lanes seems to start in lane A | Partly | The line between the lanes is there, the mark stands on one branch of it | In Farm view the mark goes on the joining line | Edit layout stays as it is |
| 17 | A space cannot be resized on the map, leaves the room, only at the end | Partly | No dots to resize it. "Or free floor" is promised, but a click on most free floor does nothing and ends the step. It does not leave the room, and it can replace any pen (`flow.ui.js:1551`, `:1106`) | Dots as for pens; a click on free floor puts it there | The question whether the room may grow |
| 18 | "Store, office" in the list of a new lane | Partly | Called Space now, but there are two ways in that do different things: only the list can fill an empty or a full lane | Add space offers a + on those lanes too, then the entry in the list can go | |
| 19 | Custom pen opens on an empty screen | Valid | The line "Click the pen to start from" exists but does not show when one comes from Add pens (`flow.guide.js:89`) | Look at the pen editor before the picked place | A second text in the middle |
| 20 | One stall becomes two | Partly | On open floor it does, and the pen grows from 3 to 5.56 m. Right click and Esc cancel, but nothing says so (`flow.ed.js:461`) | Always one stall; the line with Cancel; Rows from two stalls on | Taking Rows away |
| 21 | One more click while choosing pens for a camera opens the lane | Valid | In all six rooms tried, and the device disappears from the screen (`flow.ui.js:1115`) | While a device's card is open, a click on a pen is about the device | A "Done" that one has to press |

## What was done

The owner's answer of 28 December: "yes fix the 19 points, and then do another round of improvements", and, to the question what drawn paths are for: "I think we should assume that paths will be used for walking order etc. later". So a path is data from now on: its ends stay joined to doors and to other paths, and all paths together are one net a program can walk on (`flow/next/layout.schema.md`, "Paths as a net to walk on").

| No. | Now |
| --- | --- |
| 01 | The name of a zone or section steps aside along its own edge before it goes. A red mark always has the number or name of its room with it. The icon is left as it is (taste). |
| 02 | One magnifier in the bar of Farm view, at every level. It finds zones, sections, rooms, lanes, pens, pigs, boars by their ID, and devices; at most eight rows. |
| 03 | Right click does what Esc does, everywhere. In a path both take back the last click, and Undo and Redo know the points. Enter presses the dark button of the open card. |
| 04 | A pen draws as many pigs as fit side by side, the ones that need a look first, and its card says once "46 of 55 shown". |
| 05 | A path is one surface that slopes over the edge of a zone or section, also while it is picked and in the preview. |
| 07 | Ways go round every room; doors at right angles are no longer refused. |
| 08 | The ends of a dragged path stay at their doors and on the paths they join; only the part between moves. |
| 09 | Changing between 3D and Plan keeps the middle of the view and the zoom. |
| 11 | Zones have the short pull and the thin line that rooms have. |
| 12 | Lines and messages share one bottom edge and one height with the bar. |
| 13 | A copied room gets devices of its own without codes, and the line says how many. A code can be on one device only. |
| 14 | Nothing in a card is wider than the card, with scrollbars that are always shown too. The tests show them now. |
| 15 | The name of a lane is the field in the head of its card, sizes are one closed row, Duplicate and Delete share the last row. |
| 16 | In Farm view the mark of a line stands on the piece that joins its lanes. |
| 17 | A space has the two rings of a group of pens, can be dragged in its lane, and a click on free floor puts one there. |
| 18 | "Space" is out of the list of pens. The bar offers a + in empty and full lanes too. |
| 19 | The pen editor always opens with its line: "Click the pen to start from". |
| 20 | One stall stays one stall, and the pen keeps its size while something is held. |
| 21 | While the card of a device is open, a click on a lane or pen is about that device. |

06 (colour of the path) is taste and was left alone. What came after these points, the passes of fifty testers and what they found, is in [rounds 36 to 42](edit-layout-rounds36-45-2026-12-29.md).

## Questions for the owner

1. ~~What are drawn paths for (10)?~~ Answered: assume walking order.
2. ~~Search (02)~~: built as a magnifier in Farm view with point 02.
3. Path colour (06) and zone icon (01): left as they are, as a matter of taste.
