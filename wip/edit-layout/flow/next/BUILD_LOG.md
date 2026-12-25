# BUILD LOG (part A of the joined flow)
Folder: this one (FLOW/next). Backups of the start: layout.engine.start.bak, ActLayout3JS.start.bak (+ ../layout.engine.rows.bak).
Run tests: `node --test tests/layout-flow.test.mjs` (Node 24: `node --test tests/` as a bare directory does not work, give the file or `node --test`).
After any engine change: `node ../tools/inline.cjs .`

## Done
1. ENGINE (layout.engine.js, inlined): run `gap` (cm before a run; >=40 = walkway = new segment, default 30 as before) and `pattern`; lane `inline {of, gap}` (a lane in the same column straight on after another), `cont {gap}` (a lane told to carry on: next run starts a segment), empty lanes/rows (runs: []), `room.base {w,l}` (first length an auto room keeps).
   New ops: place_lane (beside/inline/continue/end), add_run (end or at a join), set_run (n/gap/pattern/type; n 0 removes), remove_run, move_lane, fit_room. applyOps result has `info`. add_pen_type keeps preset/mine/hidden/spec. add_room/set_room take base.
   Tests: tests/layout-flow.test.mjs (18 pass, incl. old farms give identical pens).
2. UI (all in `flow.ui.js`, pasted after `class Component` in ActLayout3JS by `node ../tools/flowui.cjs .`; edit flow.ui.js, then re-run that tool). Everything is behind `flowOn(u)` = a `lay*` start, edit mode, inside a room. Old starts untouched (rows, rowsfeed, typepicker, addpens, newtypeinline, doneask, device*, view: byte-identical renders to before).
   - `PEN_KIT` (PenKit + 16 PRESETS + mkSpec ported from PenTypes3D_ref) sits before the class; tray thumbnails are drawn with the board's own renderer (flThumbs).
   - Overlay `div[data-flow]` inside the board's overlay: top bar (Back, name, Undo, Redo, Done), right tray (Add lane, Pen types by stage, + New pen type), drop targets, spots, popovers, toolbars, gap pills. Rebuilt in `flowTick` (called from frame()) when state, doc or camera change.
   - Patches in ActLayout3JS (small, listed in tools/p3..p16.js): geom() keeps voff/inline/empty; frame() calls flowTick; pointer up calls flowClick; goUp/esc/goRoom/pickLane/presetFor/insets/paintRoom/placeLabels/edTopBar hooks; eff() maps lay* to the lane start; applyStart sets FLOWMODE and calls flowSetup; Inside list guard for empty lanes.
   - Starts (wrappers W_lay_*.dc.html): layempty, laydrag (held drag over lane A), laycount (popover), layspots (Add lane spots), laychoice (continue or new), laygap (gap pills), layrun (run close-up + toolbar), laylane (lane toolbar), layshort (D12 bar), layfarm (farm, edit mode: click a room), laymirror, layinline.
   - Scenario scripts with real mouse: tools/play.cjs (s1 s2 s3 s4 s5 s9 s9b s10 s10b), shots in flow/shots/play. tools/dbg*.cjs for poking the page (`window.__flow` is the component).
## Left / not built
- Part B: Edit pen and + New pen type show "Coming next".
- Fittings up close for a picked run (models of buildPen in the scene): not built; run close-up is a camera framing and a darker tint.
- Hatched red for pens past the wall: flat red tint now.
- Drag of a lane's letter to move it sideways is wired (move_lane, cm label) but only checked in the engine test, not played with the mouse.
- Turn (set_lane flip) is wired, not played. Rename is wired, not played.
- Lane toolbar for in-line lanes, gap handle for the in-line walkway (set_lane inline gap) not built.
- D14 (start from a drawing, storeys) not built.

## Round 2
flow.ui.js rewritten (about 600 lines, backup flow.ui.js.before_fix). Engine: remove_lane, set_cont (+3 tests, 21 pass). Board patched through tools/p17.cjs. Wrappers added: lay_cont, lay_gapedit, lay_move, lay_deleted, lay_wide. Replayed S1-S5, S9, S10 with real mouse drags (tools/t_s1, t_s2, t_s2b, t_s3, t_s45, t_s9, t_s9b, t_s10, t_lane); shots in review/fixA/play.

## Part B (pen editor, copies, ruling 9)
Files: flow.ui.js (part A, plus tray/picker hooks), flow.deco.js (flat tile decals), flow.ed.js (editor). `node ../tools/flowui.cjs .` pastes all three after `class Component` in the board; run it after every edit. `node ../tools/inline.cjs .` after every engine change. Tests: `node --test tests/layout-flow.test.mjs` (28, B1-B7 are part B).
Part A faults fixed first: add-lane spots no longer overlap (candidates accepted against taken rects, dots 58 px apart); run close-up frames the whole run up to 8 pens, else a 7-pen window; mirror wrapper sets mirrored pairs; Move label sits on free floor.
Engine: part data on types, `copy_pen_type`, `split_run` (+ `phase` so a split mirrored run keeps its pairs). See layout.schema.md.
Kit (PEN_KIT in the board): crate pieces tagged for picking; stall banks (`banks`: left/right/back/front/mid) and gates; preset "Group pen with stalls" (`gstalls`); `partsOfSpec`, `specFromParts`, `specForType`, `baseOf`.
Editor (flow.ed.js): `FL.ed` is the editor state (parts, w, l, uses, per, sel, hist/fut, drag, ask). `flEdOpen` fades in (veil), `flEdEnter` hides every scene child but lights, builds one pen with the board's kit at the room's position, hides labels and the 3D/Plan control, sets the camera (`flEdCam`, used by `presetFor`). `flEdBuild` rebuilds the pen from the provisional parts while a part is dragged. Pointer: `h.down` in the board calls `flEdPick` (placed part: drag it or select it) else left-drag orbits; `h.up` with no move clears the pick. Tray tiles are `[data-edpart]`; drag is `flEdDragStart/Move/End` with window listeners, snap by `flEdSnap`, rules in `flEdPlace`. Part bar: Turn, Remove (Remove lamp/mat/box for the heat spot), and for stalls - n +. Save: new type -> `add_pen_type`; edit pen -> question if the run has other pens, then `[copy_pen_type, set_run | split_run]` as one undo step.
Held states open themselves in `flEdHold` (called from `flowTick`) from `FL.hold = {kind:'ed', at}`; starts `lay<ed...>` are set up in `flowSetup`.
Flat tile (ruling 9): `flDecoBuild` (called from the room builder in Edit layout only) swaps the trough bar of crate pens and stall-bank pens for pieces: crate frame with slab, piglet floor, warm creep patch with lamp dot; banks of small stalls. Pieces are one InstancedMesh with `userData.codes` so detail mode can hide them. The Farm view outside Edit layout is untouched.
Scripts: tools/t_s6.cjs, t_s7.cjs, t_s8.cjs (real mouse drags), t_s1/t_s2 re-run, t_spotB.cjs, shotw.cjs (screenshot a wrapper), snap.cjs (2x clip).
Known gaps: see Open in the hand-back.

## Round 3
Fixes from the farmer, skeptic and regression walks: layout.engine.js (roomClash, set_room_size clear, fit_room revert, remove_lane keeps gaps; two new tests, 30 pass), flow.ui.js (size chip, count prefill, tray picker, spots, pills, toolbar, toast, held states), flow.ed.js (snapping, banks, crate turn, ask card, part bar), flow.deco.js (selected lane tint), board (flEd() for edit-only rules, afterVm rebuild, labels). Re-run after each: flowui.cjs, inline.cjs. Scripts: tools/c_s2, c_s3, c_s45 (real drags), dk.cjs (drag to a target key), run.sh.

## After the 18 Dec call (rounds 1-3, done by hand, no workflow)
- Round 1 (tools/r1_frame.cjs, r1_panel.cjs): top bar full width in every state, the side panel under it (top 84 px); a picked run or lane shows its settings in the panel (flSelPanel, Back = `selback`); the bottom-left bar holds view controls only (the run/lane docks are gone); no centimetres on drags (gap grip is a 44 px round handle, no number box, no move labels). Click-through: tools/r1_play.cjs.
- Round 2 (tools/r2_ctx.cjs): Edit pen opens inside the room. `flEdContext(true)` shows the room again (only it), moves its group so the edited pen lies on the editor's pen, hides that pen's marks, greys the rest (`flEdGreyM` ignores per-pen colour through onBeforeCompile; never null `instanceColor`, a later repaint recreates it as zeros and the pens draw black). `flEdContext(false)` restores materials, visibility, matrices and the group's pose. Click-through: tools/r2_play.cjs.
- Round 3: `flEdContextShift(W)` slides the lane's other pens aside by half the width change on each side (tools/r3_shift.cjs, r3_play.cjs). A run's first and last number step aside from the walkway grip instead of hiding (tools/r3_lbl.cjs: D11 after a walkway). Rechecked the verify:1 faults on the current board: S3 grip in the gap and following the mouse, S4 D10/E1 shown, S5 a drop at a join counts only the pens added, S7 piglet bowl clear of the moved feeder, full room offers no spots past the walls.

## 22 Dec, rounds 10 and 11 (Edit layout, tested against real barns)

Round 10, less repeated work:
- A row across the room is a lane like any other: picked, counted, named, given pens and deleted in the same card (`flRow`, `flRows`, `flLn`, `flBand`). A row by the door is offered too. A new row stands a 1 m walkway from the lanes (`ends[].gap`; rows from before keep 15 cm).
- "Same as lane A" in the card of an empty lane (`fill_lane`). A new group starts as long as the longest lane beside it. Up to 300 pens in a group.
- Add room at the farm and in a zone. The room belongs to the section or zone it is put down on, or to neither. Duplicate room in Room details, as far apart as the rooms beside it (`flDupGap`).
- The first lane of an empty room is placed at once. No error toast when a new lane keeps its letter.

Round 11, real sizes:
- "Move the lane" shows the walkway to what stands on each side (wall, lane, door wall, back wall) as numbers beside the drag; 0 is against it (`set_walkway`, `aisle.left/right/front/back`, `lane.start`). A lane can now be dragged to a wall.
- Pen size (across × deep) in the picked group's row (`set_pen_size`: one hidden copy per size, used again). Nothing in a pen refuses a size; a pen with stalls takes as many as its new length holds. "In this room" comes first in Add pens.
- "Walkway before" between two groups of a lane, as a number.
- Rooms turn: "Main door faces, on the farm" in Room details, four arrows (`turn_room`, `flFacing`). Inside a room the view always looks in from the main door, so the choice has to say it.
- Group pens (nursery, finishing, gilts, sick) stand against the walls from the first pens put in a new room; stalls and crates keep a walkway along the wall. A new room closes round its lanes once it has two (`flWallOps`). A finishing barn of 2 x 10 pens went from 19 clicks to 13 and comes out at its real size.
- Add lane also offers the walkway between two lanes; the lanes past it move over.
- A room with a set size that is full says so and offers "Make the room wider"; rooms next to it move over as they do when a room grows.
- A new room is named after most rooms in its section, not after the last one made.

Round 12, the levels above a room, and the start:
- The name of the farm, a zone or a section opens a card like a room's details: name (and a section's short code), Delete at the bottom; what is typed counts at once (`plc*` in flow.paths.js). The older Save and Cancel form is no longer used in Edit layout, and "More" is gone from the bar: "Suggest paths" is offered when Add path is pressed.
- A new zone or section stands where it was put down at once, with its name ready to type. An empty farm, zone or section shows "Add the first room", which puts the room in the middle.
- The view makes space for the card at every level. Esc closes the card before it goes up a level. Starting something new takes the last message away.
- Rooms outside a section are coded by their own name (FAR-1, not NEW-1), and rooms of a zone count on (Z1-1, Z1-2).
- Everything pressed is at least 44 px (bar, Undo, Redo, view controls; lane letters keep their look and get a larger press area).

Round 13, from the first run of 111 real rooms (`tools/plans.cjs` turns the rooms into build plans, `tools/case.cjs` builds them with real clicks):
- A space in a lane that is no pen (store, wash area, feed room, office): Add pens › Not a pen. It has a name and a size, takes its place, gets no number and holds no pigs (`type.space`, `derive().room[].spaces`, `flAddSpace`, `vwSpaces`). 1 real room in 10 has one.
- A pen can be up to 60 m each way (was 15): one pen that fills the barn.
- Adding the same pens again starts a second group past a walkway (as wide as one in another lane, else 1 m). To make a group longer, change its number.
- "Same as lane ..." offers every lane that is different, not only the nearest.
- A walkway is picked by a click on the floor: its card has its width, ready to type. Lanes that start or end at one line share the walkway along that wall, and it moves them all (`flWalkList`, `flWalkAt`, `flWalkSet`). The round handles on cross alleys show only for the lane or walkway you are in.
- A row across the back runs from wall to wall when it is long, and tucks in between longer lanes when it is short. A row by the door has a spot also when the lanes start at the door wall.
- A one-lane room closes round its lane when a row across is added, and keeps a walkway beside the lane.
- Cards are only as tall as what they hold.
- `tools/build.sh` checks that the page's script parses.
- A room's size can be typed at any time and holds. The walkways then give way: those nobody gave a width shrink or grow together, a typed one only when there is no other way, and nothing moves when the pens alone do not fit (`fit_walkways`; a width nobody typed is remembered as such in `lane.gapAuto`, `ends[].gapAuto`, `aisle.auto`). When the walkway along the far wall has a width of its own, the alleys take the rest.
- Room details has "Door wall to the pens", the walkway all lanes share at the door. "Leads to" shows only when there is something to choose. Delete room is in view without scrolling.
- A door goes on the wall in front of any lane: lane letters let the click through while a door or device is being placed.
- Several rows across the back, one behind the other. A row that fits beside a longer lane, behind the shorter ones, stands there (`roomGeom`, `regions`).
- Parts tray, group pens only: Area. A piece of the pen's floor with a name, a size, a fence (none, one side open, all round) and a number of bays: lying bays, a feeding area behind sorting gates, a small pen in the corner, a concrete strip. It snaps to walls and to other areas, is drawn in the room, and is no pen (`parts[].kind = 'area'`).
- A row of up to 80 stalls in a pen (was 40), up to 3,000 pigs per pen (was 200), and both can be typed.

Round 14, polish:
- Pen size and Area size are in metres like every other size; small parts (feeder, lamp, gate) stay in cm. A number that cannot be metres is read as cm: 240 is 2.4 m, 65 for a stall is 0.65 m (`flCm`).
- "Built as a pair" is shown only where it can be set or is on.
- A part can be dropped anywhere between the tray and the card (the far corner of a long pen refused it).
- Duplicate lane in the lane's card: the same lane again after the last lane, picked, one step to undo. It carries a pattern of pairs on: when the lane before it is the same, the new lane takes that lane's walkway and facing. 71% of the real rooms repeat a lane; it cost three clicks each time, now one (`flDupLane`).
- A room can have more than 26 lanes: AA follows Z. A room with very many shows every second, third ... lane letter, as many as have space (`vwDeclutter`).
- A walkway lights up under the pointer, so it is seen that it can be picked (`flHovWalk`).
- Out of Add lane with nothing added, the view goes back to where it was (`flAddOff`).
- A typed walkway holds to the centimetre (it was rounded to 5).
- A button that is being pressed stays where it is until the press is over (`flHeld`, `edHeld`, `pathHeld`). The cards and the top bar are redrawn while the view moves and when a typed number is taken over; a press of a normal length (about 0.2 s) spanned such a redraw and was lost. After typing a number, the next button did nothing. Only slow presses show this, so walks should hold the button (`walks/c9`, `c10`).
- Add zone, Add section and Add room stay in 3D with the top bar in place and a short prompt at the bottom, like Add lane (`edFarmPlace`). They switched to the plan and replaced the bar.
- Add a walkway across, in the lane's card: after which pen, how wide, this lane or all lanes, with a line on the floor that shows where (`split_lane`). 15% of the real rooms have one; it was four clicks and seven keys in each lane.
- Rows never turn around by themselves (`facings`, held in `flRaw`). Changing a width, duplicating or moving the main door turned some.
- A room narrower than its lanes and walkways: the walkways along the side walls give way first, then the lanes stand against the walls and the alleys share the rest. No strips of 30 cm.
- The main door can be dragged round a corner to another wall. Nothing in the room moves when it does; only the numbers are counted from the new door.
- Tab goes from number to number and keeps what was typed. A number that is not a whole count puts the box back.
- Stalls set the size of a pen only when they fill it. A big pen with ten stalls keeps its size, and keeps its ten stalls when its size changes.
- An area with bays: the size is that of each bay, and more bays make the row longer. An area whose size is typed stays against the wall it stands on.
- A part in the tray can also be clicked and put down with a second click. Save in a part's card saves the pen.
- A number with a decimal below 60 is always metres (a store of 31.9 m was read as 31.9 cm).
- Add lane shows the free floor behind a short lane, and a spot between two lanes also when their tags are close.
- Straw is yellow from far away too. Fence, hedge, trees and silos never stand in a building. Rooms in no section show their whole name. Fit shows the whole room. The names on the map come back when a card closes.
- Copies of Yard are Yard 2, Yard 3 (the copy was Yard 1).

Round 15, every kind of pen (23 Dec). A catalogue of 112 real pens (plan drawings, handbooks, university studies, makers' pages; 77 worked on, 35 kept back; 7 of the 112 are common types with assumed sizes) was rebuilt in the pen editor with real clicks. What the editor could not show before:
- Walls per side (bars, solid, open), gates of four kinds (bars, solid, pop hole, opening), and a gate on an inner wall or an area's fence, which opens it there.
- Walls and things inside the pen, at any slant. A thing is a box, a round, a rail, a rack or a slope with a name: a straw rack, a ramp, a scale, an anti-crush rail.
- Areas with their own floor, raised (a step or a deck on legs), with a lid, with bars, and `out`: a corner that is not part of the pen.
- Stalls in several rows with the walkway between them, free on the floor heads together or as one row, with a flap or a locking gate behind, with one long trough or none.
- Feeders and drinkers out on the floor, several at once, dividers in a trough, round and drop feeders, feeding stations with the way out to a side or ahead.
- Crates at any angle, with hinged or open sides, one side only, hinged at the head or the rear. Creep boxes with a cut or three-cornered plan.
- Mirrored pairs for every pen whose two sides differ. The room is drawn faintly behind the pen in the editor, so it is seen which side the alley is on.
- Copy puts the next part beside the last one. Parts move in 10 cm steps, finer when zoomed in. Copies never stretch the pen.
- Every part has a Place under its Size: from the left and from the back of the pen to its near edge, typed in metres (a drinker and a lamp: to their middle). A part in a wall has the one number along that wall. Dragging went in 10 cm steps and snapped to the middle, so a crate 5 cm off the middle or a gate at exactly 2.20 m could not be set (`flEdPlaceRows`, `flEdPartAt`).
- A new row of stalls out on the floor runs the way the other rows run, else the long way of the pen. It always ran front to back, stood in the other rows and stayed at one stall.
- A gate held over an area's fence goes into it, as it does into a loose wall. A slanted gate can be as long as the slant.
- A dry hopper with a typed length is drawn that long (it was cut at 56 cm). A raised deck has the colour of a floor; it had the blue of a cover.
- Swap left and right turns one pen into its mirror image (`mirrorParts`). It is on the pen's card when its two sides differ. Only pairs could be mirrored.
- A crate keeps a place both ways. It moved on one axis and forgot the other. Its open side swings until its end meets a wall or the creep; beside a creep box it opened 2 degrees. "Which side" is the pen's left and right, whichever way the sow faces.
- A gate has one leaf or two, as chosen, and may take the whole wall. It goes into an inner wall also when a crate is in the pen.
- Sizes that were fixed: the trough at a crate's head, a wet-dry feeder, the depth of a hopper, a trough up to 1 m deep. A feeder shared through the wall is drawn once, a round one too. What stands against a wall over a raised floor stands on it. A drop feeder out on the floor drops where it was put.
- Wire mesh as a floor of a pen or an area; an open basket for straw or hay. A cover is less see-through, so a covered place looks covered. The twin crate's own box can be left out.
- Parts pull less: corners from 1 m at most, each other from 30 cm (it was 60 cm in a big pen). A small part in front of a wall is what a press picks up, not the wall.
- The dark slats under a crate follow the floor once the farmer sets one of their own: none on a solid floor, and only as far as the slats run on a part-slatted one (`sp.floorOwn`). The default crate keeps them along the whole crate.
- A creep box from wall to wall across the end of a crate has its doorway in the wall that faces the pen; it was in the pen's outer side wall.
- The last stall of a row that ends free has its partition on that side too. A row on the right wall and one along the back left it out.
- A gate let go within 15 cm of the pen's own wall goes into that wall, also when an inner wall ends there. A round feeder may be 2 m across.
- Seen from above, a feeding station pen shows its stations; it was an empty rectangle.
- A dry hopper has its number of places (on each side when it is two-sided). A wet-dry feeder has a depth of its own, a liquid trough a width, a feeding station a length and a width. A crate may be 280 cm long, trough included.
- A feeder in the wall between two pens is one feeder in the room as well. It was drawn as two back to back in mirrored pairs, and on one side only in lanes where every pen lies the same way (`buildPen(sp, { wall: 'whole' | 'half' })`).
- A free trough or hopper has its middle on the typed place; it stood up to 8 cm off. A slanted crate has a typed place as well: its middle.
- The open side of a crate swings until it meets the creep box in the shape and place the box really has. A box that ended in front of the crate held it shut.
- A drinker can be a water trough with a length, a width and a height, at a wall or on the floor. Four of the real pens had one, and a bowl stood in for it.
- A feeding station counts its place from its own fence; it was counted from a box 50 cm wider, so a typed place came out 25 cm off. It is never fixed to a wall: near one it stands against it, and a wall feeder that becomes a station keeps its head at that wall.
- Rows of stalls beside each other on one wall need the depth of one row. The pen grew by the depth of every row.
- One lane against a wall, in a room nobody gave a size, keeps a way of one metre along its front when its pens are deeper than the room was. Front gates opened onto the building's wall. A room with a typed size stays as it is.
- The gate that a sow opens herself stands open and a locked one is shut; they looked alike. A small thing off the floor and away from the walls hangs from a cord. A trough has a bottom that hides the slats. The water pipe hangs on a low wall and not above it.
- The greyed room round the pen that is being edited throws no shadow into it.
- No wall is drawn between two cut-outs beside each other. A gate dropped beside the end of an inner wall stands in line with it. A crate may be 100 cm wide. The tint of an area without a floor of its own is grey, not green.
- On a slow connection the page could stop placing its labels for good: when the fonts arrived after the names were drawn, a name's sizes were cleared but not measured again (`variant`). Four of 80 builds on a busy computer showed it. `tools/late.cjs` replays it.
- A gate dropped on a slanted wall goes into it and lies along it.
- A small area laid on a bigger one lies on top of its floor; slats on a solid floor were hidden.
- The name of an area stands at its far edge and not over what is in it. A trough on bedding no longer shows straw through its bottom. A gate in the wall at the crate's head has its Place field.
- Two lanes with no walkway left between them stand back to back: the one whose fronts opened into it turns (`flShutTurn`). Every lane with pens can be turned around, not only stalls and crates.
- The card of a part opens at its top. It kept the scroll of the card before it, so the kinds of feeder could lie out of sight; Back brings the list of parts back where it was (`data-scroll`, `flListTop`).
- A room is clicked where it stands. Every room took clicks up to 4 m in front of its door side, so a narrow room beside a big one could not be opened (`hit`, `hitF`; found on an unseen farm).
- Between the slats and under a raised pen the pit shows. The green of a picked pen came through and read as a lawn.
- A liquid trough holds feed, not blue water. One water trough shared by two pens stands under their fence, half in each. A cover is less see-through, so that it does not read as glass.
- Inner walls and gates on a raised area stand on it. Something small at a wall is fixed to the wall; only things away from the walls hang from a cord.
- In the flat picture of a big pen an area on another area lies above it (the two flickered through each other).
- A typed number of places at a dry hopper is kept, also when it is what the length gives. A size typed a few centimetres over what fits is taken back without a message.
- The tile of a picked pen over 30 m² is a lighter tint.

Round 16, whole farms (23 Dec). 19 real farms (8 to 60 rooms) were built with real clicks, and their ways compared with the real plans; three example farms of 400 sows with all their pens were built the same way (`cases/farms`).
- The path finder (`flow.net.js`) looks for corridors first: a gap up to 3.2 m that two rooms open on, a hall up to 6 m that is lined on both sides. The path fills it. Rooms in a row share one way along their fronts instead of a stub each.
- Wings: zones whose rooms stand within 8 m share one network, so one corridor runs through both. A zone further off (quarantine) has its own way to the road and keeps 3 m clear of buildings that are not its own.
- A door nobody placed, on a room without pens, slides to where the way comes. A boxed-in one opens into the neighbour.
- Duplicate room has "Across a corridor": copies on both sides, doors facing, the corridor's width typed.
- A corridor with doors on one side keeps to that wall when its width is typed (it shrank about its middle, away from the doors).
- Two rows that face each other but do not start at one line share one straight corridor (it had a kink).
- A line that starts or ends on another path slides along it when that makes the line straight. One end that caught a door 3 m further along left a slightly slanted lane of 90 m (`pathSquare`).
- A line drawn straight across a gap runs from wall to wall (both its points went to the middle of the gap, and nothing was drawn).
- Back from a room goes up one level: to its section, else its zone, else the farm (it went to the farm).
- Stall numbers go when the room is left. The ghost of a new room carries the name the room gets. Short names stay apart: Far 4 and Wea 4, not both 4; next to Gilt growing 3, Gilt nursery 3 is Nur 3 (`roomTag`).
- An empty section shows its button only, not "Drop rooms here" as well. A corridor's floor is a shade darker than the ground of a zone.
- A door that stands right against the next room gets no path: a stub was laid into that room. Doors that have to slide or open into a neighbour are worked out one after another, each on the layout the one before it left; two that wanted the same stretch of wall stopped with "No room stands against that door" (`pathFreeDoors`).
- A room name that is cut short to fit keeps its last word, the one that tells it from the next room: Small… a, not Small s…. 8a and 8b count as numbers, so Finishing 8a shortens to Fin 8a (`variant`, `roomTag`).

Round 17, whole farms again (24 Dec). Five fresh reviewers held 27 of the 28 farms against their plans, one yes or no at a time, and gave 73.4%; our own score had said 97%. It had not looked at doors, at ways nobody needs, or at room names.
- Every door counts, not one per room. A room is reached by one of its doors; its other doors get a way when one is within 4.5 m. A door the farmer says leads outside gets none (`farmNet`: `main`, `out`, `links`).
- No way round a building: a single room that is part of a building the ways reach already, with its door on the far side, keeps its own way in. Three rooms in a row still get one. A door in the same building is walked to through the room.
- A door that Suggest paths slid along its wall was moved in the layout, and its opening stayed drawn in the old corner (`pathSuggest` now rebuilds those rooms).
- Ways drawn by hand are used first and not laid a second time, and the suggested ones fit themselves round them after a line is drawn, moved or reshaped (`have`, `pathRefit`). A suggested way that was deleted does not come back by itself; Suggest paths brings it back (`pathsOff`).
- A line drawn by hand is put straight: a slant under 1 m, a step under 0.6 m, a lane that lay partly under the rooms along it (`farmTidy`).
- A way leaves a row of rooms at its end rather than between two doors, as the lanes between barns do. What lies inside a corridor is not laid again as a path on top of it.
- A path may be 20 m wide (it stopped at 6 m, and farm roads and yards are wider). A wide road that ends on a walkway ends square, not in a round blob.
- Duplicate room asks which way the copies go, and, across a corridor, how they are numbered: along one side and then the other (7 of 9 real farms), or to and fro. The arrows and the numbers stand as the rooms will on the screen, however the view is turned.
- Names go on as they were written: N12, N13; 1-9, 1-10; 7a, 7b. One helper gives them everywhere (`nextRoomNames`).
- `tools/farmcase.cjs` now builds every door and types the names that do not follow, and scores doors, names and needless ways too.
- Copies push what they stand on only as far as needed, and leave what stands across more than 4 m of open ground. A copy that overlapped the next barn by 20 cm had moved it on by a whole room (`pushOn` in `layout.engine.js`).
- A suggested way stays when another is drawn beside it. It goes when the drawn one joins the same two things, or when one of its ends is left hanging (`farmKeep`). A lane to the loading platform had vanished once a road was drawn past the platform.
- The walkway along a row of three rooms or more is a way of its own; where it turns off, the next way begins, so a hallway and the link it leads to can have two widths.
- A way made narrower keeps to the side that has the doors also when the other side has one (three times as many counts), and doors it came away from get their few steps to it.
- A drawn line whose two ends are held and that ran a little askew all the way (less than one in six) goes straight on and in at the end. An end at a door may step aside by half the way's width.
- Names that end in a letter go on: Store a, Store b.

The last 20 pens (24 Dec) came from a list of what the catalogue still lacked. Their builders ran into these:
- The picked part is the one a drag moves, also where another part as big or bigger lies on the same spot; the one below was taken (`flEdHeld`). A press without a drag still picks what is on top.
- A part that a turn cut to the pen has its own size again when it is turned on. A slope of 7.5 m stayed 5.9 m.
- Something slanted is held by the floor it really takes, so it goes right into a corner, and its Place counts from its real edge (`slantBox`). It was held by its length as if it stood straight.
- With a creep box in two corners each card shows its own box. The second one showed the first one's size, and typing that size stored nothing.
- A gate with one leaf hinges at the end the farmer chooses (`hinge`).
- A field that opens with its number picked keeps it picked at the first click on it. A click put the caret behind the 2, and typing 1 gave 21.

Doors (24 Dec). Of the 883 doors on the 28 farms, 132 stand within 95 cm of a corner and 9 in a wall shorter than 2.25 m, mostly loading ramps.
- A door has a width, typed in its card (0.6 to 12 m; `set_door`, `door.w`). Nobody has to: it is 1.6 m as before. Both sides of a doorway have the same.
- It goes as near to a corner as its width lets it, with 10 cm to spare; it was held 1.1 m off. In a wall shorter than 1.8 m it is as wide as the wall allows; there was no door in a wall under 2.2 m.
- A room may be 60 cm wide inside (it was 1.2 m typed): loading ramps are about that.
- `tools/farmcase.cjs` types the width of a door close to a corner, opens a room that hides behind a higher wall from Plan, and takes a drawn way up again where it ended early. Whether paths stand apart now counts the way through a room by its two doors.
- A doorway made from next door becomes the door of a room that had none placed and has no pens (`doorUnset`); that room kept the door it came with as well. Deleted again, the first door is back.
- A line that starts at a door steps out in front of it before it turns; it ran straight through a corner of the room. A click close beside the point it has just left is the next point and no longer lost (`pathClick`, `back` in `pathSnap`).
- A suggested path that only followed another one when that one's width changed is still a suggested path (`set_path { keep: true }`). It had become the farmer's own, and the next round of suggestions laid a second one beside it.

Paths once more (24 Dec). Six fresh reviewers held all 28 farms, built on the version before this, against their plans: 635 of 679 statements hold, 93.5% (73.4% before round 17). Most of what was wrong was one fault: suggested paths piled up.
- Drawing a path left the suggested ones as they were and worked out the whole net again beside them, so a second and a third link appeared, and one corridor lay five times on itself. Now the suggested paths that still serve stay exactly where they are, and only what is missing is added (`farmKeep`, then `farmNet` with the ones that stay as `have`). On the 28 farms 490 paths became 258, and the ones lying inside another went from 22 to 3 (two lobbies the plan draws on one spot).
- A suggested path goes when a drawn one joins at least two of the places it joins, and at least half of them. The part of it that lies under a drawn one is cut off. An end left hanging is cut back to the last thing the path comes to.
- Paths that touch are one piece. The net starts from the piece on the road, or else the longest; a door on a piece is reached, and two pieces with doors on them are joined.
- No path twice: one that lies inside another as wide or wider goes when its doors open on that one as well (`farmOnce`).
- The walkway along a row of rooms lies against their wall (it stood 30 cm off, with a strip of grass and a stub to every door) and runs from one end of the row to the other, not from the first door to the last.
- A step aside of less than a metre between two things goes; a door still opens on the straight path, or the path slides along the one it joins (`unkink`).
- A path that ends less than a metre short of another runs on to it, drawn or suggested, but not through a room (`farmReach`).
- `tools/farmcase.cjs` counts a way as there only when it runs the same way; a road that crossed a corridor had counted as the corridor. `PATHS=<dir>` lays only the paths again, on rooms an earlier run built.

First try on farms nobody here had looked at (24 Dec). Ten new farms (199 rooms, 8 countries), built once on the version tuned on the 28 and held against their plans by fresh reviewers: 176 of 226 statements hold, 77.9%. The 28 known farms stood at 92 to 94% by then, so part of that was fitting to the farms at hand. What the ten showed:
- **Doors in short walls.** A door that did not fit beside another one was refused without a word. Now doors nobody gave a width share the wall, down to 60 cm, and get wider again when one goes (`doorFits`, `shareWall`, `lim` on a door). A click on the outer half of a wall two rooms share counted as a click outside and ended Add door; a click near another door picked that door.
- **Copies.** A neighbour that a copy touches by a metre at most steps aside by just that much, across the row and, for the row opposite a corridor, along it. It was sent to the end of the row, or the copy itself was put a metre away. Rooms that are pushed along take the ones they would stand on with them (`stepAside`, `takeAlong`).
- **Space between.** Duplicate in a row left 6 m between copies of a room with a side door, and there was no way to see or change it. The card has a field for it, Space between (`dupg`).
- **The way along a building goes to its last door.** The first door of a row that is reached brings the way along the whole row (`trunk`). A row counts from three rooms or from three doors, so a building of two rooms with two doors each has one too. A room of the same wall without a door between them no longer cuts the row in two, and the way runs on up to the wall, or onto the side door, of a room that stands across its end.
- **Gaps between barns.** A gap that is a corridor by its shape is taken before open ground beside it, and a corridor doors open on is laid also when its rooms are reached another way. A corridor goes on where one of its rows stands a step further out.
- **A drawn way is the way of the row it runs along.** Nothing is laid beside it, and a way drawn from door to door along a wall steps out in front of that wall; it lay half under the rooms (`farmTidy`). Corridors that were only entered through a room are joined to the rest.
- `tools/farmcase.cjs` now does what a farmer does after Suggest paths: a path the farm does not have is picked and deleted, an end that runs on too far is pulled back. It reports how many paths came right by themselves (`self`) apart from the result, and how many were deleted, cut and drawn. It keeps brackets and commas in names and takes the plan picture from Plan.

Second batch nobody here had looked at (24 Dec): twelve farms, 454 rooms, built once on the version above: 240 of 274 statements hold, 87.6% (92.7% with halves), all twelve recognised. What they showed:
- **A gap a few centimetres too narrow.** A room dropped into a gap 6 cm too tight was put down 20 m away, and everything after it stood in the wrong place. Now it stays and the rooms beside it give way by just that much, up to 50 cm on either side (`move_room` with `squeeze`).
- **A new door goes on the wall the pointer is on.** The floor behind the pointer decided, so by a corner the door came on the wall round the corner. A wall stands 2 m high; the first wall the line of sight meets counts now (`flWallUnder`).
- **Space between, also across a corridor.** The field was only there for copies in a row; across a corridor the distance was used without being shown.
- **Suggested ways round drawn ones.** Once a corridor was drawn along one row, every door of the row across went straight over its own corridor to the drawn one. A door now goes no further than the first way in front of it, and the first of three doors or more on a corridor brings the whole corridor.
- **Drawing.** A way that starts at the end of another one was pulled level with that end; now its start slides along the other way (`pathOnWay`). A line drawn from one gap into another moved its first point into the second gap; the wall-to-wall rule holds only inside one gap now.
- **A line that is meant to slant.** Within ten degrees of level a line was laid level, however far apart the two points were. Now it is only levelled when the difference is hardly there on the screen too (24 px): zoomed in, one can draw a lane that leans.
- **In a gap wider than a corridor (3.2 m) a line may lie at the side.** It always went to the middle, a metre or more from where it was pointed. In a corridor it still runs down the middle.
- **A short gap.** Both of its ends pulled at the point, the far one last, so the second click fell on the first and did nothing. The nearer end counts now.
- **A dragged room goes to its row.** Between a wall it was nearest to and the room it is as long as and level with, the second one wins; five farrowing rooms stood half a metre out of line because of a wash place beside them.
- `tools/farmcase.cjs` clicks the part of a wall it can see and slides the door along, zooms in for a small move, puts the plan's ways between the rooms as they stand, and takes away a path that lies beside its place before it draws. Before it draws it puts the way in the middle of the view and goes as near as its points allow, as one does; drawn from far off, a bent lane came out straight. `tools/farmer.cjs` goes on only when three new pictures have come after a click: on a busy machine the fixed pause ended before the list was open, and 63 of 146 room plans failed for no reason (each passes alone). Its own score asks for the path on its line and no longer near it: the old score was kinder than the reviewers (98.7% against 87.6%).

Third batch nobody here had looked at (24 Dec): twelve farms, 407 rooms, built once on the version above: 225 of 261 statements hold, 86.2% (89.7% with halves). Eleven were recognised; the twelfth, 490 m long, could not be finished because one could not go far enough out, and it alone costs five points. What they showed:
- **A typed width moved a corridor against a wall.** With doors along one side only, a way kept to that wall when its width changed. That is right along the front of a row, and wrong in a corridor with rooms on both sides: there it stays in the middle, unless it is made so much narrower (more than 45 cm free on either side) that its doors would no longer open on it (`pathWidthKeep`).
- **A lane made as wide as a road ran into the barns.** Its ends were held, so it could not step aside. An end in the open now goes along, one on another way may slide on that way, and only an end at a door stays (`pathSetW`).
- **Zoom out stopped at 700 m.** Fit goes as far as a farm needs, so on a farm of 450 m Zoom out jumped nearer, and there was no way to see the ground the next shed was to stand on. The limit grows with the farm now (`maxDist`).
- **Fit did not show the roads.** It framed the buildings only, so a road that runs on past the last one ended off the screen, and its far end could not be clicked. Fit, the furthest view and how far the view can be moved now count the drawn ways and the one being drawn (`siteAll`).
- **A second click close to the first one was not a point.** Within 14 px of where a door had caught the first click it counted as the same click again; from far off that is four metres, and the way lost its first corner. It is 9 px now (`pathClick`).
- **By night the paths were gone.** From 19:00 the page goes over to its night look, and there a path had the colour of the grass (contrast 1.1 to 1). The ways glow a little now, about 1.9 to 1, and "No pens yet" is light on dark. Every test before this had been run by day.
- **Steps from a door to a lane that did not come.** A deleted path stays away; every new path that lay on or crossed where it had been was refused as well. After deleting a long suggested way and drawing one's own lane, barns 2 m from that lane had no steps to it. Now only a way that runs the same way counts as the deleted one, the few steps from a door to a drawn way come back when what was deleted ran on much further, and a suggestion that crosses a drawn way is looked at in its parts (`pathNotOff`).
- **A line that is clearly off level over a short run stays off level.** 24 px counted as nearly level, also over 180 px. Above 12 px the angle has to be under six degrees as well.
- `tools/farmcase.cjs` keeps the steps a door needs, gives a row the size most of its rooms have, and lays two ways in one line with two widths as two.

Fourth batch nobody here had looked at (24 Dec): nine farms, 258 rooms, built once: 191 of 210 statements hold, 91.0% (93.8% with halves), all nine recognised. What they showed:
- **A long road that slants a little was laid level.** A road 175 m long that runs 8.6 m aside is 22 px off with the whole farm in view, and that counted as nearly level. Above 12 px a line has to be under two degrees now; measured from the last point or from where was clicked (`pathNearLevel`). The same rule holds for a free end that would step into line with a door.
- **A start beside the end of a corridor was pulled a metre into it.** A line that goes off across the corridor starts where it was pointed (`pathSquare`).
- **A way over a passage stopped in the middle of it.** A point in a passage lies in its middle, which is right for a bend. The end of a way that was pointed at the far wall goes to that wall now (`pathToWall`).
- **Deleted ways came back along another line.** After every way drawn by hand the long links were worked out again, a few metres beside the ones that had been deleted, so they did not count as those. On a farm where ways have been deleted a long way only comes now when it leads to a door that no way reaches and whose way nobody deleted, or takes over from one that did not stay (`pathNotOff`). It holds while rooms are moved as well.
- **Deleting a suggested lane left pieces 85 cm short of a door.** A piece that hung on that lane in front of a door runs on to the door (`pathToDoors`).
- **A race pointed aslant from door to door was laid straight with a step along the wall.** That is for a line that was meant to be level and was pulled aside by the door it caught; one that is clearly aslant on the screen stays so (`pathSquare`).
- **A way made wider stood 90 cm before a door it had been beside.** It runs on to that door. The same goes for a line over a passage to a door on its far side.
- **A slanting road could only be joined at its ends.** A door 6 m from one got a detour of 30 m along it, or no way at all. A slanting way is met where a door looks straight at it now, and where another way crosses it (`farmNet`).
- A name was given to two methods, and the later one quietly took the place of the first; the unit tests did not see it, the page did. There is a test for it now.
- `tools/farmcase.cjs` takes back a door that came on another wall, and no longer throws a way away for being off its line by less than one can see (12 px).

After these repairs the same nine farms: 207 of 210, 98.6%. They are no longer unseen, so 91.0% stays the number for a new farm. Checked at the end: 243 unit tests, 157 of 157 room plans (one change earlier; that change is in `flow.net.js` only), 33 of 33 walks, 41 pens built again without a stop and the same as before. Still seen by the reviewers: labels that cover small rooms or are cut short, two drawn roads that stop up to 1 m from each other after one was put straight, and one lane drawn twice by the test hand.

## Night of 24 to 25 Dec: the flow itself (rounds 19 to 27)

Six people who had never seen the editor (agents, each with a role and a farm to build, no help) set up or changed a farm by eye and wrote down every place they hesitated. Their notes are the list these rounds worked through. The build they used is the one before round 19.

Round 19, reading the farm.
- **Room names on the map** (`flow.names.js`). A name goes in its room, on two lines, shortened, or beside a small room with a pointer line; the ones that matter most are placed first and nothing is cut off. On 71 farms with 2,014 rooms the share of rooms with a name went from 65% to 93% in 3D and from 65% to 92% in Plan, and labels that hide their own room from 6.3% to 1.5% and from 15.8% to 4.1%.
- **A room opens the way it lies on the farm.** It was turned so that its door was at the bottom, and people lost their bearings. A long room is about a fifth smaller on the screen for it.
- **The view stays still** while lanes and pens are added, and follows only when the room no longer fits in it.

Round 20, fewer clicks for rooms and pens.
- The pen list is folded by stage, with the stage of the room open. "Pigs per pen" stands in the lane's card with the floor per pig. "All the same" and "In pairs" have pictures. The pen editor always shows the pen from the front, and its numbers are boxes one can type in.
- The first press on a pen type puts in as many as the room holds with the walkway behind them; it was one too many, and the room grew by itself.
- "N pens don't fit" with "Remove them" instead of silence.
- **A room can be drawn.** After Add room one clicks where it goes, or drags its outline. Held over a gap that is too small for the usual 9 by 24 m, the outline takes the gap; it used to jump to other ground. A room drawn small stays small when a lane is put in it. Its main door is on the side its neighbour in the row has it, or on the side of the walkway it stands along (`rmHover`, `rmLay`).
- A room called office, feed room, store, shower or ramp is not asked for pens.

Round 21, corridors, doors and roads.
- A path from door to door goes round the houses. A click on the road ends a path. The path's card names what is at its two ends. The road is chosen once and stays; the way to it does not jump from one side of the farm to the other when something else changes (`siteRoad`, `farmNet` with `prev`).
- A corridor is darker, so it can be seen on the ground of a zone in Plan.
- Moving a door says when the pens are numbered from it, with Undo. The suggested path follows the door while it is dragged.
- **Zones take in rooms.** Add zone is dragged round rooms that are there, or clicked on one. The zone's card has "Choose its rooms". A room dragged or put down on the ground of another zone belongs to that one.

Round 22, nothing changes behind your back.
- Farm edits survive leaving Farm view while the console is open. Undo survives Done.
- A room is dragged at once; it was press and hold, and a quick pull moved the farm.
- A room that gets smaller lets the rooms it moved over come back (`room.aside`). A lane whose pens are taken out keeps its place (`lane.kept`).
- **A room holds on to a wall** (`heldSides`). When its width changes, the wall it shares with another room, or that is in line with one, stays; before, a finished row lost its straight edge or its neighbours were moved. Typed sizes also keep the door wall on its walkway.
- A room whose size changes by itself lights up its size in the bar.
- A width typed for the walkway to the wall holds, also when the lane has no ground of its own to give; before, nothing happened and nothing was said.
- The bar and the card are no longer drawn again on every frame while the view moves (`flPatch`): 1 time instead of 36 after a size change.

Round 23, pens and what follows from them.
- **Pigs per pen could not be typed unless the pen's size was changed too.** The number went back without a word (`set_pen_size` looked at the size and the name only). It is a change of its own now, for that group of pens.
- **Turn the pen a quarter.** A pen whose stalls lie along the lane could only be laid across it by building it again. The button takes everything along: stalls, lying area, slats, drinkers, gates, and its width and length change places. Four turns give the pen back as it was (`flEdTurnPen`, `flEdTurned`). A row of stalls no longer turns when it is only pulled at.
- **Ready-made group pens have a gate to the walkway**, and the ones with rows of stalls have a slatted alley and a solid lying area. Without them nobody could see where one goes in and what was the front.
- **A copied lane mirrors one that was turned by hand.** Sow rows go in pairs, facing the walls or facing each other; the copy used to face the same way.
- **A lane that filled itself fills again** when the width of its pens changes, in a room that grows as well as in one with a set size, and for rows across the room.
- "Add pens" is the dark button in every empty lane, always in the same place; "Same as lane A" stands below it. The whole room stays in view when a lane is put in. "Edit pen" has words.
- **A typed walkway holds.** Two walkways of a lane could not both be given in a room of a set size: the second one moved the lane and ate the first. The one that nobody typed gives way now, on the other side of the row as well (`flWalk`). Four of the 157 real rooms had failed on it.
- "Make the room bigger" moves the neighbours over, as every other change of size does.
- **Suggested paths follow a room that is added, copied or deleted**, in the same undo step (`pathFollow`). They followed a change of size or place only, so one new building got its path by itself and the next one did not. A corridor runs on along the copy of a room at once.
- **The main door's name went away beside a lane's letter.** The rule that no name lies on another measured the invisible edge one can touch, not the name one sees.
- **View uses the same names as Edit layout** where a farm has no pigs in it yet: with the chat open, a farm of 18 rooms showed "Far 2" and "Nur 5" and seven rooms had no name.
- Enter in "How many" of Duplicate room sets the number and goes on to the button; a second Enter adds the rooms. It made the copies at once, before one had seen where they would stand.

Rounds 24 and 25, first-time users. Six agents who had never seen the editor and saw only pictures of it set up a farm each (`tools/cold.cjs` plays their mouse and keys). What stopped them:
- **A copy of a room goes to the end of its row** and nothing else moves. It went right behind the one it was made from and pushed the rest along.
- **"Copy a room" under Add room.** The people looked for it there; it was only in the details of a room.
- **A drawn room keeps the size it was drawn with.** It shrank to its pens as soon as it had some.
- **A new room's door faces the corridor, the road or the free side by itself** (`rmLay`). An empty room's door changes side without the walls moving (`face_room`); a room with pens still turns as a whole.
- **What is typed at once is not lost.** The name field of a new room takes every letter from the moment it is blue.
- **The first lane shows the list of pens at once**, open at the group that fits the room's name. The ghost of a lane shows where the lane will really stand.
- **Door, "From the corner".** The place of a door along its wall can be typed.
- **Stalls are numbered with their first, last and every fifth number**; pens on the farm by a fixed step. They were left out wherever they did not fit, which gave rows like A1, A4, A6.
- **Pen editor.** Rows of stalls show what they are as a row; a gate can be picked and steps aside when stalls are put where it is, and back; a new area has no fence; a new part appears in the middle and is picked; Tab goes from field to field; the far pen floor has the colour of concrete.
- **Back in the bar leaves the room in one press**, whatever is open in it. The bar names the room; a card has a Back of its own.
- **Undo and redo leave the view where it is**, unless what changed is out of sight.
- The corridor and the paths are seen, pale, from inside a room.
- Moving a room or a lane never takes away pens: with four pens or fewer in a lane their number stays when they are made wider.

Round 26, the same people a second time (they finished 93 to 97% of their jobs; the first group 25 to 93%).
- **The finished map shows what was built.** After Done crates, stalls and troughs turned into plain boxes. They stay, in quiet greys, so that a pen's colour can still say how it is doing (`flDecoQuiet`).
- **No made-up road, fences or trees on a farm somebody draws.** Only the sample farm has them. Without a road, buildings up to 40 m apart are joined by a way of their own; quarantine is not.
- **A corridor no longer disappears under the ground of a zone** that is drawn round it later (`pathUnder` in the signature of the paths).
- **Every walkway number changes only itself** in a room that grows with its pens; the wall follows. In a room of a set size the other walkway gives way.
- **Copies choose the free side.** The box says so when other rooms move over for them.
- **Pigs per pen follow the size of the pen** until a number is typed (`flPigsFor`).
- **Ready-made group pens leave a walkway** in a small room of a set size: they are made less deep before they are put down, never under 60% of their depth (`flWalkDepth`).
- "Move the lane" says where it goes, "To the wall", "To lane A", "To the door wall", with an arrow as it lies on the screen.
- "Fill the lane: 7.7 m wide" makes the pens of a lane fill it exactly.
- A trough stops at the gate. A path end that is dragged behind a building drops the bends it no longer needs. Pressing a point of a path twice takes it out.
- The view's "..." menu closes with Escape or a press beside it. The name of the farm or zone and its pencil are one button.

Round 27, seen with their eyes.
- **Feeders are seen from afar** as a dark block in the wall between two pens, and the slatted part of a pen as well (`flDeco`). A barn of 60 m showed a line along the passage instead, as if every pen had a trough there.
- **Names of rooms stand on free floor**, not on the pens, where there is room for them (`nmFree`). In a row of rooms all but the first name are said short, or none.
- **The farm no longer moves after a room is dropped.** It was fitted to the screen after every drop. It is now only when the room lies out of sight (`flSees`).
- The line that says what to do while a room is placed steps back when the pointer comes near it, and only its buttons catch a click (`flHintDim`).
- The pen's card: "Swap left and right" stands with the size, then what is in the pen, and "Lives here" last (first for a new type). A sow's feeder and drinker are "In the crate".
- Two methods with one name were found by the test for that (`pathGround`): drawing a path would have failed.

Round 28, the owner's two remarks and names on the farm.
- **Room walls are low.** They only mark the edge of a room: 0.55 m on the farm, 0.4 m in the open room (`Y.WH`, `Y.WC`). They hid the pens behind them.
- **The pens of a lane are one tidy list.** One row per group of pens; only the picked group is open, with its label on the left and its value on the right. Edit and delete stand below it. Everything used to be open at once, each part with a look of its own.
- **Names on the farm are said short row by row** (`flow.names.js`): the first room of a row keeps its whole name, the others show their number. No name covers another.
- Shallower pens in a lane stand against the wall, with a wider walkway in front. Pen numbers go up in one step per room.
- The first letters typed for a new room are kept. Tab from a number, then a click on plus or minus, keeps the number selected.
- "Add room" proposes a spot. "Fit to the pens" says the size the room will get. Copies across a corridor lay the floor of that corridor.

Round 29, one way of working for every component. The owner: walls should be dragged on the map, not moved with arrows; exact sizes matter less, but have to be possible; it must not be a drag for one component and a form for another; and short directions such as "Drag …" belong everywhere.
- **Everything is placed and sized by dragging it on the map.** Rooms, walls, doors, lanes, groups of pens, walkways, devices, paths, corridors, and every part in a pen. A wall is pulled by its top. A round dot changes a size: the walkway's width, the depth of the pens, how many pens, the length of a trough, the width of a corridor.
- **Numbers are one closed row, "Exact sizes", the same in every card** (`flExact`). It shows the size there is now. The arrow buttons of the door and the fields for places are gone from sight.
- **One line says what to drag or click** (`flow.guide.js`): always at the bottom, always one, always starting with "Drag" or "Click". It changes with what is picked or pointed at. The pen editor has it as well.
- **Pulling one wall moves only that wall.** `set_room_size` takes a `side`. A wall pulled off the screen brings the whole room back into sight.
- **The pen editor has the same top bar as a room**: Back, name, Add part, Undo, Redo, Done. A click on the floor or a wall opens its card. Pulling one side of the pen moves only that side.
- **Pens nobody has picked yet can be dragged at once.** Picking first was a step more than for a door.
- Cameras and feed lines are dragged to another lane. A walkway across is put between two pens with a click. A copy of a room is dragged to its place.
- **Drawn paths follow a door or a room that is moved** (`pathsMoved`), in the same undo step.
- **A corridor pulled wider moves the rooms on that side** (`pathHall`); it was drawn over them. A smaller number that is typed narrows only the path.
- **A room taken over its corridor turns round**, so its door is on the corridor (`flTurnToHall`). A path used to be drawn all around it.
- A pulled walkway stops where a room of a set size is full, and offers the bigger room.
- An inner wall along a lying area goes along when the area is pulled bigger.
- **Pens that stand along the wall stay there when deeper pens join their lane** (in a room with a set size). They jumped to the front of the lane and left a strip nobody can use.
- **A pen's number steps aside only along its own pen.** It moved onto the next crate to make room for a dot.
- **Pens put in a room whose wall can not move are picked, as always.** The number typed next was lost.
- A drinker's far half stays behind the near one when the trough opposite is made longer. The card keeps its height while a part is dragged. The green square for "in the middle" shows for a gate only where the pen has an inner wall or area.
- **"Fit to the pens" fits.** It moves the walls to the pens and nothing else, in one undo step (`flFitOps`), and stands among the actions of Room details, also for a new room that is larger than its pens.
- **"Change them too" says which rooms it means** ("48 pens of this kind in Barn 1 and Barn 3") and has "Leave them" beside it. The same black button came back in the same place and meant other barns.
- Dragging a group of pens past another says "Pens in lane A are numbered anew", with Undo.
- The lane's card stays open after "Make the room … long". It closed, and the next click went through to the grass and out of the barn.
- **Seen from the farm, an edited pen keeps its slatted part.** A pen with an area, an inner wall or a free feeder was drawn without it and looked empty next to the others.
- An Undo of a number typed wrong (9999 pens) brings the room back into sight; it stayed a dot on the screen.
- Back pressed once too often no longer opens the farm's card: the farm's name stands where Back was. A path's card closes when a room is moved.
- One question at a time after pens were edited: the offer to change the same pens elsewhere waits until these pens fit in the room, and is there again after that.
- A walkway across that makes the room longer says so ("The room is now 18.2 m long", with Undo). Three or more rooms that move are counted ("4 rooms moved over"); "Farrowing 2 and 3 more rooms" was read as Farrowing 2 and 3.
- The list of what is in a pen always has the order of Add part. It changed with whatever was moved last. "Swap left and right" says when every second pen is mirrored. "Area" and "Creep box" say in a few words what they are for.
- One word for one thing: "Duplicate a room" on the farm as well, it was "Copy a room" there. The door of a room without pens no longer speaks of pen numbers.
- **A dot that is only clicked changes nothing** (`flHoldBase`). A click on a wall's dot quietly gave the room a set size, and Undo did not know about it. Walk `c16` keeps an eye on it.
- The button that makes the room longer rounds like the bar does (77.3 m, not 77.28 m).
- The walks in `cases/walks` follow the new way: no "Move the lane", no Cancel on the pen's own card, "Add the walkway" as a step of its own.

First-time users on the same three jobs, before and after the second half of this round: the first pull or click did what they expected in 27 of 45 cases (60%), then in 36 of 40 (90%).

### Published (25 Dec)

- The canvas showed the page blank: it leaves a file over 2 MiB out, and the page had grown to 2,110,963 bytes. `flowui.cjs` leaves the comment lines of the `flow.*.js` files out of the built page, which makes it 2,018,763 bytes, and `build.sh` stops above the limit.
- Captions of seven boards named buttons that round 29 removed; they now say what to drag or click.
- A new lane says "Drag a pen type onto the lane" (it said "Drag the lane to move it"): found by an agent that followed the README on a fresh clone.
- `layout.schema.md` says how to use the engine on its own and what `derive` returns.
- `README.md`: how a developer runs this branch, what to try and where things are.
