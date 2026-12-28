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
## 26 Dec: whole jobs, from opening to leaving (rounds 30 to 32)

Up to round 29 people who had never seen the editor were given one thing to build. Now each of them gets a whole job, from the first page to the last: a month of small changes, a summer's rebuilding, a hand-drawn plan, somebody else's half-finished farm, an electrician's note, a new wing. What broke was no longer a single button but the way from one to the next: the same change made four times over, nothing that says what else moved, a step back that lands somewhere else.

### Round 30: one change, many rooms

- **Rooms that are alike change together** (`flow.twins.js`, op `like_room`). After a room of a numbered row is changed ("Farrowing Room 2"), one line asks about the others, names them, and leaves one out when it is clicked. The room's card has the same thing the other way round. The devices of a kind the other room does not have stay where they hang.
- **A room is dropped, not fitted.** Dropped on another room, the two change places; dropped between two, it goes into the row and faces the way they do (`seat_room`). On a free spot at a corridor it turns its door to it.
- **"Turn only the rows"** (`turn_rows`): the pens run the other way, the walls stay.
- A zone that is dragged takes its rooms along, and the ones on it are named. A zone has a size of its own (`size`, `set_zone_edge`) and its edges are dragged like walls.
- Devices serve pens by the row: when the row gets longer, a camera that saw all of it still does (`keepServing`). A new device stands where nothing else hangs.
- Deleting a lane leaves its floor free; it closed up and everything behind it moved.
- Back returns to the card one came from (`F.viaRoom`).
- The hover says what is in a room: "2 lanes of 26 pens, 2 cameras".

### Round 31: what was asked, once

- An offer that was answered with No is not made again for the same change (`twNo`).
- What a change did elsewhere is said by name: "Farrowing 2 to 5 moved over to make room".
- Done says what was done: "Layout saved · Farrowing Room 3 and 4 changed · Group has no pens yet".
- A change in one room no longer grows a path to another room that had none (`pathLone`): it came out of nowhere, and could run a long way round.
- One row of group pens so deep that no second row fits beside it: a button offers the depth at which two rows fit (`flLessDeep`).

### Round 32: stores, other pens, a way back

- **"Add store"** is a button of the room. A click on a pen puts the store in its place, a click on free floor fills the gap there (up to 6 m, else it is 2.4 m long). It was three levels down in the list of pens.
- **"Change"** on a group of pens puts another kind on the same floor and counts anew: "21 free farrowing pens in the place of 26 farrowing crates". Before, one deleted the lane and began again.
- **The other lane is offered too**: "Give lane B the same pens?" Both offers say what will happen; "Same in …?" was read as a question about what is there.
- **"Put it back as it was"** in the room's card (op `room_back`), for the room that was changed by mistake three changes ago. It stands there only when that room is different from how it was when Edit layout was opened.
- After pens got much more or less floor, the editor asks about the number of pigs: "More floor, still 10 pigs per pen", keep it or take as many more.
- **"Turn the room" in a row of rooms turns it half round** when a quarter turn would push the neighbours away: one wants the door on the other side there.
- A second row put behind a row across the room keeps 1 m to its gates; it stood tight behind it and nobody could get in. A row across the room can be duplicated as well.
- The copy of a room follows the number while the distance is typed.
- The letters of the lanes keep clear of the first pens, so that number 1 stands on pen 1. In rooms with narrow stalls that run across, the letters covered the first three.
- The card of the farm and of a zone gives the places for each stage. "2,399 places" was sows, piglets and finishers in one.
- What a device is, is said when the pointer moves over it, not when a room opens under a pointer at rest.
- A renamed room keeps its sign on the everyday map, and one new name no longer makes the other signs go.
- A map that is wider than the screen moves on by itself when something is dragged to its edge (`flow.edge.js`).
- One Escape closes a card whose name was not touched.
- **"Same as Weaner 5"**: a new room put at the end of a row stands there as large as the room beside it, but it was an empty "Room 1". One button under "Add the first lane of pens" gives it the pens of that room, the next name of the row and its section (`twBeside`, `twAsBeside`). One Undo takes all of it back. Every free end of a row works like this when the pointer comes to it (`flEnds`), also in rows that run down the farm; before, only the one place the editor proposed took the neighbour's size, and everywhere else the room came as 9 x 24 m.
- The rooms of a row carry their names at one height where they fit. When a whole name pushes another one out of its room, the row uses the short form throughout ("Nur 1" to "Nur 6").
- Duplicate room shows the rooms beside the copy and says how far the copy is from the one it really stands next to ("2.6 m from Nursery 2").
- The hover names what is there and what is not: "26 pens · no devices", up to five kinds of device by name, and the stores of a room without pens ("Showers") in place of "No pens yet".
- The tag of a new room says the name the room will get. It said "Room 5" over ground of the section Gestation, and the room was then called Gestation 3.
- A corridor that comes to lie under a resting pointer when a zone opens is not picked out any more.
- A name nobody typed in is not saved. When something else had renamed the room while its Name field was open, leaving the field wrote the old name back.
- An empty room could stop the page: dropped on the farm with its back to a corridor, or pointed at in "Make this like another room". `flBare` counted the doors of the room that is open. Round 29 has the first of the two as well.
- A new name is free for the rooms outside every section as well (`nextRoomNames`). Two rooms could be called Nursery 2.
- `inline.cjs` leaves comment lines and indentation of the engine out of the built page, as `flowui.cjs` does for the editor. The page had reached the 2 MiB limit of the canvas; it has some 30 KB to spare again.
- `cold.cjs` told the editor nothing about the farm it started from. Two testers read "10 rooms deleted" after Done; that was the test, not the editor.

## 27 Dec: pigs in View (round 33)

The owner asked for View (Farm view without Edit layout): there are real pigs in the pens, as many as really live there. In a group pen they lie about; on a click they should line up so that each can be seen and clicked, as the earlier version did for weaners and gilts.

What was there: a line-up for two kinds (weaners, gilts) with up to ten pigs a pen, pigs only from close up, bodies that lay in each other and in feeders, and no pigs at all on a farm that is not the sample.

### New files and what moved

- **`view.pens.js`** (new): who lives in which pen, how the pigs are put there, and everything about an open pen (`gp…`, which was in the page). `tools/r9_view_patch.cjs` pastes it after `view.r9.js`. Comment lines and indentation stay in the sources, for the 2 MiB limit.
- **`pigs.module.js`** is rewritten: the pig models and the placing. Pure functions, tested in Node.
- Gone from the page: the old stalls and rails that the pigs were drawn with outside the flow boards (View now looks the same on every board), the copies of a hovered pen's pigs, and five methods that stood twice in the class, of which the first never ran. The page is 38 KB smaller before the new files.
- `tools/penfloors.cjs` (new) reads the floors of the real pens from their 3D models into `cases/pens/floors.json`; `cases/pens/built.json` holds those pens as they were built in rounds 15 to 17, with the number of pigs each really holds.

### The pig

- A pig is a handful of simple shapes (rump, barrel, hams, shoulders, neck, jowl, legs with a hock) that melt into each other; the surface is read off a grid. Seven classes from piglet to boar; standing, walking, eating, looking aside, on the belly, on the side (and mirrored); a sow with a litter has an udder. Lying on her side her legs rest on the floor; they used to point into the air.
- Sizes follow measurements: a sow of 240 kg is 1.71 m long, 0.40 wide and 0.88 high (McGlone 2004); piglets and weaners after the 2021 study in Frontiers in Animal Science; the classes between from their weight.
- Detail follows the pixels a pig has on the screen, not the distance to the room. The shapes are made in idle moments after the farm has loaded, so a room opens in 10 to 30 ms.

### In the pen

- `penFloor`: the free floor of a pen, from its model: walls, troughs, feeders, bars. Steps and raised floors are floor, that much higher. A corner no pig can get to is none.
- `scatter`: a few eat and drink, most lie, in small companies, with their backs to a wall or against another one, first on straw and in lying bays, away from the feed; some stand or walk. Shares per class from studies. A pig covers a good part of the one right behind it, seen from where the farm is looked at, so there they keep more room (`G.view`), and behind a trough or a wall nobody lies where she could not be seen (`G.hide`). As many pigs as live there, none on another. Full pens start from rows and are shaken loose. Up to 464 pigs in under 40 ms.
- `lineAll`: in the stalls when the pen has one for each, else rows on the floor, bodies level on the screen where the pen allows it so that an ID fits on every back, one whole block rather than a roomy one in pieces. `hold`: who stands in a stall is an obstacle for the others.
- Pigs show at every zoom in a room (from 27 px a metre before, so most rooms opened without a pig). In rooms with few, large pens the furniture shows from further away too.
- In View (`vwSpec`) solid walls stand 28 cm high (16 where weaners live; 34 until the seventh panel), plastic curtains 22, bars, stalls and gates 62; roofs, lids, covers, platforms one can stand under and what hangs from the ceiling are left out. At their real height they were drawn across the backs of the pigs behind them. In Edit layout nothing changed.
- At night the light is on in the room one is in.

### A pen is opened

- The pigs get up and walk to their places (0.56 s, no motion when the system asks for less). The camera shows the pen, or the line-up alone when the pigs would come out too small. Whoever was clicked in the crowd is marked on the way and in the line (dark outline, dark tag) until another one is picked. The pigs of the other pens step back in colour.
- First the ones that need a look, then by ID, read like a page. An ID on every back: whole, or its last four digits when they stand close, staggered when closer still; the same for all, so that no tag moves when one is picked. When there is no room for all, the ones that need a look, the one pointed at and the one picked. Who needs a look has a coloured tag.
- A click on a pig opens it; the arrows on its card go to the next, the arrow keys the way they point. The pig has a line round its body in place of an oval on the floor. The back arrow goes one step: pig, pen, room.
- The warning signs stand over the pigs they are about. A click on a sign opens the pen with that pig picked, whatever pen lies behind the sign.
- A click on a pig means her own pen (`vwPigAt`). The click box of a pen was a metre high and covered the pens behind it: at the zoom Gestation 2 opens with, 183 of 186 sows led to the pen of a neighbour.
- In very large groups pigs stand nearer than 22 px to each other: there a click comes closer first. From 13 pigs with an ID there is a field for the last digits.
- The card says what kind of pigs they are (`PIG_KINDS`); it called every group weaners or gilts.

### Who lives where

- `pkPlan`: pens the sample does not know (a new or a changed room, another farm) get the pigs they are made for, as an example. `doc.stock[room][pen] = { kind, n, flag }` puts the real ones in. A farm set up from nothing stays empty.
- The sample farm has a third gestation room with sows in groups: a pen with free-access stalls, a T-pen and a floor-fed pen.
- A sow's card says what was written down for her ("Lame"); it always said Fever or Thin. A boar has no gestation day any more. A group pen is as amber as the share of its pigs that need a look.

### Found by a review, repaired

Entering Edit layout with a pen open stopped the page. After Done the room had no pigs (also in round 29). Select left the pen open. A panel over an open pen closed the pen in its place. The colours of a task, a batch or a filter were painted over in group pens. Pigs stood outside a pen drawn by hand. The reason of a flag went into a card unescaped. Two sows could have one ID. The window kept a listener after the Farm view was closed. Walks `v1` and `v2` cover these.

### Repairs after the fourth panel

- **The circles that stand for a pig follow the drawn body** (`RND`, `TIPS`). A standing sow stood out of them by up to 12 cm and one on her side by up to 18 (ears counted), so a sow lying at a low wall showed on its other side and heads went into neighbours. Now it is at most 6 cm, between two circles. The body itself is slimmer (a sow of 240 kg is 40 to 45 cm wide). A unit test holds every point of the models against the circles: change a shape, and it says so.
- **Nobody on her feet hides the one behind her** (`covers`, `hides`). Full pens did not use that check. She lies down, turns or moves; over 92 pens with 3,541 pigs the hidden pairs went from 195 to 55, most of the rest in the pen with 464.
- **Pigs eat in full pens, too**, and at wide troughs: the heads did not reach the middle of the feeder box, so nobody ate in 38 pens; now in 8.
- **A few pigs in a large pen line up with more room** between them, nearer to the middle.
- A sign about several pigs opens the pen with all of them in colour; a sign about one opens her card. A flagged pig keeps the colour of its tag when it is open. Where most pigs have an ID, the others say "No ID". The hover box stays clear of the bar at the bottom. Nobody stands in a water tank, and the sow in the last stall keeps off the fence.

### Repairs after the fifth panel

- **The natural picture is kept when the last pigs find no place.** One pig without a spot used to throw it away, and everybody stood in rows that were shaken a little: it looked like a parquet floor, and the straw stayed empty. Now the last ones look for any free spot, on bedding first; if that fails, one new try. 11 of 92 pens still start from rows (35 before), most of them with hardly any floor left. A pen takes up to 25 ms, the one with 464 pigs 125 ms.
- `covers` also counts a head that is out of sight behind somebody on her feet, and `apart` runs in every pen.
- Lined up: two more spacings between roomy and tight, and rows further apart where the pen has parts (`parts`), so that all parts are used. Shoulder to shoulder went from six pens to two.
- Four-digit tags in more pens: staggered in two or three heights. A single tag in a crowd stands on a pin over its pig, as the signs in the room do; beside the pig it was not clear whose it was.
- Pens and curtains lower once more: weaners at the front wall were half hidden.

### Repairs after the sixth panel

- **The pig a sign is about is one that is seen well, and it does not eat** (`foremost`). "Off feed" stood over a pig with its head in the trough, and the marked sow was behind the feeder box. The marked ones are chosen after the pen is filled: not eating, not hidden, nobody in front.
- **Heads keep off the others** wherever there is room (`freeOf`: 17 % more distance at noses and ears). A nose in the rump of the next read as one long pig.
- `covers` follows the line of sight of the camera instead of a fixed share, for the body and for the head.
- **Who finds no place to lie joins a group.** Such pigs were strewn over the floor one by one, on their feet.
- **A lined-up row does not run on across a low wall** (`X` counts neighbours with a wall between them). In pens for more than 60 it counts less, since the row would break too often.
- A pen with few animals comes closer, so that the full number fits.
- Price: a room of 1,610 pigs opens in 0.45 s, 0.38 before. 13 of 92 pens start from rows, three line up shoulder to shoulder, 68 pairs where one hides much of another remain, most of them in the pen with 464.

### Repairs after the seventh panel

- **Whatever stood on a raised floor was lifted twice** (pen kit in `ActLayout3JS.dc.html`): once when it was built (`stepAt`) and again in the loop over the areas. Feeders, walls, gates and feeding stations hung above the floor, or were cut off by the check that leaves out what hangs in the air, so pigs lay around a feeder nobody could see. `userData.st` keeps the first lift and the loop only adds the difference. **This fault was in Edit layout too, and is in the version published on 25 December.**
- A floor drawn on another floor lies on it (`vwLay`, `decks`). Half of a straw bed stayed empty because its surface counted as an obstacle.
- **One sow stands in the race of a feeding station** (`lay.race`), instead of one pushing her head through the back of the box.
- Feeding places know which side a trough is open to (`feeds[].a`, degrees), and long feeders get them on the sides that have troughs. Before, sows ate from the closed end.
- **Straw first, really.** When a pen was filled up, new lying places were looked for on the whole floor instead of on the bedding, and surplus pigs were taken off the bedding first. Both were the wrong way round.
- In stalls narrower than 52 cm a sow stands (`slim`); lying, she stuck through the divider.
- **The line-up keeps off walls that stand in the pen** and spreads as loosely as the pen allows, up to 1.75 widths. Rows move apart at a wall that runs through.
- Solid walls inside a pen and around it are 28 cm high in View instead of 34, and 16 cm where weaners live: a weaner lies 18 cm high and was gone behind the front wall.
- Legs are thicker and hooves lighter in the models for far away. From a distance they were dark rings.
- Remarks of the form `/* (...) */` are left out of the built page, as lines that start with `//` always were. The page was 295 bytes over the limit of the canvas.
- Tried and taken out again: fours turned a quarter in pens that start from rows. Not one four fits where it is needed.
- Price: a room of 1,610 pigs took 0.69 s to open (0.45 before). Repaired after the eighth panel.

### Repairs after the eighth panel

- **How much of a pig is seen is measured on the page itself** (`tools/pigvis.cjs`, new, with the 92 rooms in `cases/pens/rooms.json`): the places are read from the drawn room, drawn from back to front as discs at their height, and the share of each head that stays visible is counted. The check names the pens the judges named. In 91 rooms (without the pen of 464) 96 of 3,077 heads were covered by more than a seventh; now 49, most of them in stall rows and in pens that are full.
- **Nobody on her feet stands in front of the head of one that lies** (`covers`, `under`; `G.view[2]` is 1 on the first two tries, so that the rule yields before the scattering gives up). The rule used to want both points of a head hidden.
- **Full pens place who eats first** and leave her place out of the rows (`ate`). Somebody eats in 88 % of the pens with a feeder over eight throws, 82 % before. Pigs side by side at a trough keep their heads apart.
- **Pens that start from rows shift and turn six times as long** (`its`). Pigs that lie parked between two parallel neighbours went from about a fifth to a tenth in pens for 25 to 40.
- **A wall inside a pen that stands on a raised floor is as much higher** (`vwSpec`, `q.on`). It was drawn from the ground, so on a floor of 20 cm only a kerb of 8 cm was left, and pigs were placed across it.
- In the line-up no head stands behind a box or a feeder where the pen has another place (40 to 25 pigs in all pens).
- **Speed**: `hit` compares two bodies bit by bit only when they are near (same result to the last digit, 40 % less time). A hall with more than 900 pigs (`quick`) takes the short way through full pens. A room of 1,610 pigs opens in 0.15 s; it was 0.69 s after the seventh panel.

### Repair after the ninth panel

- **Number tags sit on the middle of the body** (`gpTags`, `on`). They were placed at the height of the back, and on a pig that stands aslant on the screen that point drifts up and to the side, off the pig. Of 1,582 tags in the 92 pens 60 reached onto a neighbour; now one does. A click on the middle of a tag always opened the pig it names, before and after (`tools/tagclick.cjs`, new).
- Tried and left out: showing all numbers only when most of each tag lies on its own pig. It took the numbers away from a pen of 22 sows where they can be told apart.
- Known limit: six pigs of 1.3 m on 4.2 m² (gap-4). Two on their feet hide one that lies; the step that makes the front one lie down finds no place for her.

## 27 Dec: round 34, the map (what our developers found: 03, 04, 05, 21, and the blank map)
- Wheel (`flow.wheel.js`, new; pure, `tests/r34_map.test.mjs`): mouse or trackpad is decided at the first event of a movement and kept until a pause of 250 ms. Before, any step under 30 px slid the map, and on a Mac one notch of a mouse is 4 px. A trackpad and a Magic Mouse send the same events: a Magic Mouse slides. `wheel` handlers pass the event itself on, never a copy: a copy loses `wheelDeltaY`, and Firefox gives lines only when `deltaMode` is read first.
- Camera: Fit puts the point the camera looks at up to 14 m under the ground (room for the bars). `camGround()` brings it back onto the ground along the line of sight before every zoom and slide, so the picture does not change; without it a zoom drifts off the pointer and ends under the ground. Nearest: 7 m in a room, 34 m on the farm (half of Fit for a small place).
- Clicks: `opens(patch)` in `bindPointer` is the one place that says which ground opens: it decides the light, the hand and the click. A press that did not move is a click, however long. A drag starts after 8 px, measured with `screenX/screenY` (the console is drawn scaled). `flyIn`: while the camera flies to what a click opened, a second click on the same spot, or one that would go up, does nothing.
- Edit layout starts with nothing picked, and `edHtml` draws no card in a room of the editor.
- Pencil and name say what is behind them. Delete or Backspace with the details card of a zone, section or room open does what its red row does; the name of an existing room no longer takes the cursor by itself.
- Walks: f03, f04, f04b (small window, Plan, names, touch), f05, f21, fblank, with `tools/mapway.cjs`.
## Round 34, View: the lane's card and the devices of the layout (`view.devs.js`)

- **The Devices card and pages in Farm view read the layout** (`vdAll`, `vdTiles`, `vdPage`). They were one fixed text for every room. A device added or deleted in Edit layout is there or gone after Done, and lanes are named by the same functions as in Edit (`penRanges`, `rowNames`).
- **The sample farm has its devices in the layout** (`sampleDevices`). Rooms and pens are what they were. Walks that count devices start from what the room has.
- **Readings are sample numbers and come from one place, `vdRead`.** They follow from the device and the pigs it serves, so they are the same on every page. Real data replaces that one function. The two devices with something wrong are named in `VD_WRONG`.
- **A click on a lane's letter opens the lane's card** (`vlCardHtml`). A line with one meter that serves other lanes too has no reading for one of them: the card says so and gives the total as the whole line's (`vdLane`).
- **Select: `ovPicked` and `ovS` called each other** when a second pen was picked. `ovPicked` now only writes the list down.
- **Esc takes one step.** It arrives at the overlay and at the map; with Select or the Devices card open the map also left the room (`vdEsc`).
- The lights page is gone from Farm view: the layout has no such kind of device.
- **A device page and the lane's card make room on the map** (`vlShow`) and give it back when the last card closes, unless someone moved the map by hand (`vdHome`).
- **While a store is placed the marks let the click through**, as for a door (`fmplace`). A click on a pen under a device's mark opened the device.
- Edit layout no longer opens with the old lane panel when a lane was open in Farm view (`vlDrop`).
## 27 Dec: lanes (round 34, the developers' points 08, 09, 12, 13, 17)

- **Nothing flashes while something is dragged in a room.** Each step builds the room anew, and the new room was drawn once without its 3D pens, which then grew from flat, while its names faded in. The rebuilt room now takes over the pens' height and the names' strength (`flowPre`, before the frame is drawn), and a drag that does not move anything builds nothing. Sick room, lane B: frames without 3D pens 33 to 0, frames with faint names 225 to 0. The lane still follows the hand.
- **Lane letters that touch** step apart, and thin out only without room (`vwApart`). All of them used to go and stay away. The letter in hand, picked or last moved never goes.
- **The main door nobody placed** is held where it stands before each change (`flDoorPin`) and steps aside only when a lane covers more than a quarter of its opening, to the nearest free place (`doorAside`); the line says so. A door that was dragged is never moved. The default farm's doors stand where they stood.
- **Add lane in a room with a set size** offers a + beside the last lane and one at the far wall when both fit (`place_lane` with `wall`).
- **Rings change a size, a + adds pens** (`flGrips`): one word for one thing on every group, also on a lane across the room. The ring for the width shows when the pen is 36 px or more on the screen, or when the group has so few pens that there is room; in a long lane near by it stands at the last pen that shows. The step is 1, 5 or 10 cm, by how much a pixel is worth.
- **Placing a walkway across** names the two pens it goes between, and with All lanes each lane shows where it will really be cut (`splitCuts`, the same function the change uses).
- **Remove them** takes a lane that has no pens left with it, in the same step, and picks nothing.
- **Esc in a drag** puts back what is dragged. It used to close the card or leave the room in the middle of the drag, and with a door it threw an error.
- **A finger can drag** a lane by its letter, the door and the grips to the end. The label under the finger is made anew at the first step, and the browser sent nothing more; the page now holds the finger (`flFinger`).
- Walks f08 to f08d, f09, f12, f12b, f13 to f13c, f17 (each fails on the build before); `tests/r34_lanes.test.mjs`.
### Round 34, cards (points 01, 02, 07, 10, 14, 18, 19)

- **A text field that is not saved yet has a tick** (`textIn`, `txok`). The code of a device is kept with the id of that device (`F.dvIn`), so that a click on something else 0 to 5 ms after the last letter saves it to the right device. "Code saved" with Undo waits until the pointer is up and gives way to any other message. Names get the tick, not the message: the new name can be seen, and the message would cover the direction line.
- **The lanes a device does not serve keep their + while its card is open** (`dvMore`, `dvlane`); a served lane has a tick there. A drag that crosses lanes takes them whole (`dvCross`, `dvPaint`); along one lane it still chooses pens.
- **An empty lane starts with the pen types** (`usedMost`, `stageOf`): the four this farm has most of, those for this kind of room first, a name once. The kind comes from the room's own name before its section, so the Sick room is no gestation room.
- **Pen width and depth are in the picked group** ("Pen size"); the lane's "Exact sizes" holds the distances only. "Turn all 50 pens around" is said when the lane has more than one group.
- **A door catches on the middle of its wall and opposite a door** (`flDoorStops`, `doorsAcross`): in the wall across the room, or across a corridor of up to 6 m with no room between. The catch is 10 px on the screen, also at the middle of a walkway (that was 30 cm at any distance); closer in, any place beside it can be had. A thin line shows while the door is held (`flDoorLine`).
- **Custom pen opens the pen editor's screen at once** (`ed.start`), with the list to start from; the farm's own types are in it (`own`). `F.np` is no longer set. Turning the pen in the editor no longer takes the room out of Plan.
- **A right click puts back what is carried or being placed** (`flLetGo`), as Esc does; pressed and pulled it still turns the view. Before, it placed the part.
## Round 34, rooms and paths on the farm (points 06, 11, 16, X1, X2, X3)

- **A new section or zone takes in every free room it touches** (`groundAt`, `plcFree`, `plcHeld`), and the preview shows it before the click. Before, only the room exactly under the pointer counted, so the border ran through the next one. Rooms of another section or zone stay where they are; on top of one the preview is red and a click does nothing. Two sections whose rooms stand wall to wall may share their 2 m margin, never a room.
- **The pull to a neighbour is short** (`snapGap`, `flPull`: 12 px, between 0.15 and 0.6 m, up to 1 m with the whole farm on the screen), and the label says the distance before the click. A room could not be put 2 m from another one.
- **A room that grows moves its neighbours over** (`pushAside`, `holdWalls`, `wallClash`) in place of "The room next to it is in the way". The button compared with the box of pens and walkways, not with the walls. Only rooms count as being in the way.
- **A path drawn by hand goes round rooms** (`farmLeg`, `pathLeg`); where there is no way the leg is red, says so, and the click is not taken. It leaves a door straight for 0.85 m (`farmStub`), or for half the gap where the gap is narrower.
- **One thin line shows what a dragged room is held in line with** (`lineUps`, `seatTick`), towards rooms up to 15 m off.
- Walks f06, f06t, f11, f16, f16b, fx1, fx1b, fx2, fx2b, fx2c, fx3; `tests/r34_ground`, `r34_snap`, `r34_rooms`.
## Round 34, walls (point 23, `flow.shape.js`)

- **Reshape walls** in the card behind the pencil: a ring on every corner, a + on every wall that moves a part of it (a notch, or a part that stands out). One corner dragged in makes an L. Corners catch on the lines of the others; one dragged onto its neighbour goes away. "Make it a rectangle" is the way back.
- The engine keeps the shape through everything else: a wall moves alone (`moveWall`), a typed width keeps the L (`fitLine`), lanes and their first pens start behind a cut-off corner (`startInside`, `partsOf`), and `Duplicate room` and "Make this like another room" copy it.
- Not for a room at a free angle: the row shows at 0, 90, 180 and 270 degrees.
- Real rooms with five or more corners from `flow/cases` come out within 5 cm (f23): four of the five in two actions, china-27 in five.
- Two older faults went with it: Add door chose the wall behind the one pointed at, and a finger lost a wall after 30 cm.
## Round 34, put together

- **While a lane, walkway, door or store is placed, or walls are reshaped, the marks of devices are away** (`dvAway`): the sample rooms have 3 to 14 devices since this round, and their marks covered the pen numbers one has to read.
- **Two fingers zoom and slide the map** on a touch screen (`h.fdown`, `h.fmove`, `h.fup` in `bindPointer`). There was no way to zoom without the buttons.
- **Esc during a drag puts back** a room, a section or a zone too.
- **A lane that gets another letter keeps its pigs** in Farm view (`pensRenamed`). They were looked up by the old letter and the room was empty.
- **A quarter turn is no change of size**: the line no longer says that the room went from 9 x 20 to 20 x 9 m (`sizeSay`).
- **The built page is 300 KB smaller** (`tools/lean.cjs`): comments, indentation and blanks that JavaScript does not need stay out of it. The tool reads the text as a list of tokens, writes it again and compares the two lists; if they differ, or the result does not parse, it stops. A comparison of the parsed programs before and after found no difference.

## Round 34, second pass: keys

- **Cmd+Z in a field (1, 32).** The tick redraws a field with its typed text as its value, so the key handler took the field for untouched and undid the last step: the device just added went, or its saved code. What the field held when the cursor came in is now kept (`flInWas`, set in `focusin` and where a new field gets the cursor). With other text in it Cmd+Z puts that back, picks it and leaves the cursor there (`flUntype`); nothing else changes. With nothing typed the cursor leaves the field first and then the last step is undone, because a field that keeps the cursor would show, and on leaving save, the old text. It holds for every field of Edit layout: names, numbers, how many rooms, the pen's own fields, and the names of a zone and a section, whose keys did not reach the handler.
- **The line at the bottom with Undo (6, 63)** goes with Cmd+Z and with redo, as with the arrows in the bar (`flAfterDoc`). It stayed, and its Undo took back one step more.
- **Esc while a zone, a section or a room is being drawn (27)** lets go of the outline. Letting go of the button added a room, whatever was being drawn. Cmd+Z while drawing takes the outline away too, and nothing is added.
- **Names while a path is drawn (28)**, and while the rooms of a zone are chosen, are there for the click only: dragged they slide the map. They moved the room, with no step to undo and a line that stayed.
- **Pen editor, Esc while a dot is held (30)**: the size is what it was and the pen stays open (`flEdPullOff`). It saved the half-made size and closed. Cmd+Z while a dot is held does nothing.
- **Pen editor, Cmd+D (31)** does nothing. It copied the room behind the pen.
- **Pen editor, Save without a name (40)** closes the list of parts, and puts back a part in the hand, before it asks for the name: the field stood in a card that was not shown.
- **A right click on a device mark or another label (3)** puts back what is carried, as on the rest of the map.
- Walks g1_32, g1b, g3_27_28, g6_63, g30_31_40 (each fails on the build before).

## Round 34, second pass: labels

- 44: the shortest tag of a room left out the red mark of its urgent pigs. Every length of the tag has it now, and when even the shortest does not fit, the red mark stands alone.
- 45: a room lost its tag when the two-line tags of its neighbours took the space. The shortest tag of every room is kept free first, rooms with urgent pigs come first, and a tag slides or steps aside a little before it is left out. The names of zones and sections come out from under an open card.
- 10: the marks of the devices were placed anew at every redraw. Each mark keeps its place while that is free, and none moves while the pointer is down (`dvSettle`, `dvSeats` in `flow.devs.js`).
- 62: a mark could stand 100 px from its device, or outside the room. The mark of a device on a wall goes along that wall or one step into the room (`dvWays`), a line stays along its own pens, and what finds no free place near by is left out.
- 38: the direction line and the bars with Cancel or Undo stood at a fixed place, on the zoom buttons and under the card when the chat was open. They are measured now, and stand between the two, or above the zoom buttons when they are too long for that (`guideBox`, `gdSpot` in `flow.guide.js`).
- 13: the dark note under a room's name moves over so that all of it is in the picture (`nmIn` in `flow.names.js`).
- 55: the farm moves beside the Pigs card when that lies over a part of it, and back when it closes. A kind that is ticked while none of its pens is in sight shows the whole farm (`vkShow` in `view.devs.js`).
 second pass: farm2

- **5, a path ran through a room** that grew over it, was put down or dropped on it, or when the path itself was dragged onto one. Now it goes round (`farmOff` in `flow.net.js`, called from `pathsMoved` and the drag of a path); its ends stay where they are, an end that would lie under a room comes out at the nearest wall. Paths that cross nothing, and paths that ran through a room before, are left alone.
- **4, a room put beside the last room of a zone** lay half on the ground of the zone and belonged to none. Now it joins the zone, and the section, whose ground it touches by more than 0.3 m2 (`plcEdge`, `plcInto`), and the ground grows round it; not when that ground would come over another zone. The shadow's label says the zone before the click, as it did in the middle of the ground.
- **8, a zone that grew with its room slid over the zone beside it.** Now that zone moves over as a whole, with its rooms and sections, as far as the ground grew (`zonesAside` in the engine), and comes back when the room gets smaller. The message is the one for rooms: "Zone 3 moved over to make room", with Undo.
- **35, "to stay clear of other rooms" with no room in the way.** Now what is in the way is named: "to stay clear of Isolation Zone". While a section or a zone is dragged to such a place its shadow is red and says "Isolation Zone is in the way", as for a new zone (`groupHit` in the engine, the same test as for the drop). Let go there, it still lands at the nearest clear place.
- **7, the Path card covered the path** it belongs to. Now the view slides once, when a path is drawn or picked, until the path stands beside the card (`pathBeside`); it goes out a little when the path is wider than the room there is. A path that is not under the card moves nothing.
- **9, a slanted path looked snapped in two** at the edge of a section. Each leg was cut square there, so a corner of it was missing. Now the piece on the higher ground runs on until its whole width is past the edge (`pathPieces`). The step of the ground itself, 30 cm, can still be seen near by.
- Walks g4, g5 (PART a, b, c), g7, g8, g35, with `tools/farmat.cjs`; each fails on the build before. `tests/r34b_farm2.test.mjs`.

## Round 34, second pass: rooms2

- **36: a ring that changes the size of pens stays under the hand in a turned room.** The room holds on to a wall of a neighbour (`holdWalls`), and `flop` moved the view along with it at every step, while the pull starts from the first state each time (`put`): the shifts added up, 45 px gave pens 60 m deep. The view stays put while `F.pull` is `deep` or `wide`.
- **61: the question about the pigs comes before "The door moved aside"** (`flPigsAsk`). Any message used to silence it.
- **18: a rectangle with a set size is as large as its walls and the pens in it** (end of `roomGeom`: `W`, `L`, `fw`, `fl`; `dW`, `dL` are as before). Walkways that ask for more than the walls leave made its box larger, so rings and the ghost of a copy stood outside the walls. The rings of the walls read the walls (`wallBox`, `flWallBox`): pens that stick out no longer take a ring along.
- **16: "Make this like another room" keeps the walls when the rows of the other room run the other way.** The room takes the way the other one lies (half round when its door is on the opposite side) if its own size on the farm is nearer to that; its doors and devices stay where they are on the farm. A room that lies the other way itself keeps doing so.
- **12: the strip in front of a door somebody put there is offered last** and steps back, as the places outside do. A lane put there anyway (`place_lane`, `add_run`, `fill_lane`, so also Duplicate lane) makes that door step aside once, with the words that exist (`doorsShut`, `flDoorsClear`). A door that stood in front of a lane before stays, and so does every door put by hand while a lane or a wall is dragged; a doorway between two rooms never moves, and with no free floor behind its own wall a door stays too.
- **21: "The door moved aside" is said only when the door moved in this change.** `flDoorWent` compares with where it stood just before (`flDoorAway`), not with the place it is held at: in a narrow walkway those two always differ.
- **64: with no walkway of 80 cm left, a main door nobody touched stands between the two lanes with most room between them** (`doorAside`). It kept its distance to the corner and stood in front of a pen.
- **41: in Plan the wall at the top has its dot, and its + in Reshape walls** (`flWallGrip`: from 84 px, as for the corners).
- **42: "Add the first lane of pens" stands beside a small room when its door is at the top**, no longer on the door's name.
- Walks g36, g61_64, g18, g16, g12_21, g41_42 (each fails on the build before); `tests/r34b_rooms2.test.mjs`. Walk f12b reads a message that lasts 2.6 s; with the computer very busy it missed it twice, later it passed on the same build.

## Round 34, second pass: lanes2
- **A lane put into free floor takes its depth from that floor (14)** (`holdRight`, `place_lane`). What was left of a wide walkway had to be 40 cm beside a usual walkway of 1.2 m, else the wide one stayed as it was and all the other walkways went to 0. Now the rest is shared: the usual walkway where it fits, else the same on both sides, else one that can be walked; the other lanes and their walkways stay. Between two lanes that stand close, the lanes next to it move over into a walkway that was made wide further on (`makeSpace`). Pens deeper than that floor: the lanes move over as before when the room has more floor elsewhere (`roomFits`). A lane left standing back to back turns its fronts away (`flShutBoth`).
- **Duplicate lane goes where there is floor (14, 15)** (`flDupSpot`): after the last lane as before when it fits there and no lane loses its walkway, else beside the lane, in a wide walkway or on the other side of the room. It stood outside the wall.
- **A second row in a small room (15)**: an empty lane that would leave no walkway stands as deep as the lane it is put beside, not 2.4 m (`kept`), and the left side of the first lane offers a + in a narrow place as the right side does. The left one is offered only when every lane keeps a walkway (`flWaysLeft`).
- **Pens stay against their wall when their depth changes (20)** (`keepBeside`, rooms with a set size whose walkways are given): the walkway beside them takes the difference, and the other lanes stay. Deeper than that walkway has, or when pens stood past the wall before: the lanes move over, as before.
- **A lane across beside a lane as long as the room (22)**: when there is no floor behind the longest lane of a room with a set size, an empty row goes beside that lane, where the floor is widest (`roomGeom`), and a + stands there. As many pens go in as fit beside the long lane (`ends[].wide`).
- **A row across is deleted and the ones behind it stay (23)** (`remove_end_row`): its depth and its walkway go to the next row's walkway.
- **Add pens of the same kind (24)**: the walkway before them is taken off first, then the pens are counted; it was one too many.
- **The ring for the depth follows a typed size (17)**: its place was kept under a key without the pen's size.
- **A ready-made pen stays in the list beside a pen of one's own made from it (2)**; only the same pen, by name, is not listed twice.
- **The list says the pigs the farm's own type has (19)** (`flTypeLike`): 10 in a nursery pen, not the 14 of the ready-made one.
- **Nurseries**, not nurserys (25), in the messages of the engine too.
 second pass: viewer

What Farm view says about pigs, batches and devices no longer denies itself. All of it is sample data, but every place now takes it from the same facts.

- **47, an action for picked pigs did nothing one could see.** Move, Treatment and the others end Select and say "Move for 3 sows (preview: nothing is sent)" in the message at the bottom (`showToast`). `say` only names the next step for Undo.
- **48, a sow became another animal with the room's name.** What she is comes from her own record (`cell.kind`), never from the name of the room: `ovPigData`, `ovPigTasks`. A sow is "non-productive" only when her record says so.
- **49, Performance and Log told one sow's story for every animal, boars too.** Performance: this litter against her batch for a sow with piglets, the litters she had for any other sow, the heat checks for a boar. Log: her dates from her batch, her tasks, her sign and her note (`ovStory`). The tabs above the log did nothing and are gone.
- **50, the fan's speed was one for the whole farm and its tile stayed at 60 %.** What is set by hand is kept with the device (`devSet`, `vdSet`), and tile and page read the same (`vdRead`). A speed that is not applied is forgotten when the page closes. Under 20 % the number stands above the bar, where it can be read.
- **46, the search in a group pen opened 201430 for the last four digits 4308.** After three digits it now waits when they can still be the start of the last four of another pig (`gpFind`).
- **51, the moving floor of C1 to C12 could be run in lane A.** Only the pens the device serves can be picked, by pen and by letter (`vlToggle`), and the bar names their lane. After a run the tile and the page say Running. The chart of the ammonia ends at 9.4, as the sensor does.
- **52, lamps "0 of 4 on" after Apply.** On, off and strength are kept for each pen; the tile, the page and "in most pens" count them. A sick sow has her lamp on. The glow in the 3D picture belongs to the pen's model and does not follow yet.
- **53, Batch 32 was farrowing with 50 litters on day 9.** Its farrowing is over and the check after it is on day 9 of 10. The page of the finished farrowing and Compare said Batch 31, which has left; they add up the litters of Batch 32 that are there (`ovHerd`).
- **54, the same note and two counts of days.** "Two piglets slow to suckle" is said for the one sow whose sign says it. A reason that names its day ("treating, day 1") is the only count: Since and Treatment follow it, or are left out.
- **56, a feed line for a lane that is deleted.** A device whose pens are all gone is not shown (`vdAll`). The layout keeps it, so it is back after Undo.
- **57, Select counted empty pens as pens with boars, and offered actions for 0 pigs.** `ovPickCount` counts the pens that have pigs; for none the actions are grey. Walk f22c asked for the old count and now asks for this one.
- **58, "7 d" beside "24 h" did nothing.** It is gone.
- **59, pigs changed pens when pens went from the front or the middle of a lane.** Pen numbers are counted, and the pigs were found by number. A lane remembers where its pens stood (`pigsFrom`, `keepPigs`), and Farm view moves the pigs with their pens (`pensMoved`); her facts are made from her first pen (`was`), so she stays the same sow.
- Walks vg47 (also 57), vg48, vg49 (also 54), vg50 (also 51, 52, 56, 58), vg53, vg59: each fails on the build before. `tools/viewhands.cjs` opens rooms and pens for them. `tests/r34b_viewer.test.mjs` holds 46 and the rules of 50, 52 and 59.

## Round 34, second pass: hands

Things held in the hand: drags, fingers, corners.

- **11 and 60, Reshape walls and undo.** The picked corner kept its number when the walls came back with fewer corners; the card then asked for a corner that is not there and every redraw stopped. No corner is picked after an undo or redo (`restoreDoc`), and `stepCorner` and `innerCorner` say no for a corner that does not exist.
- **26, the name of a door near a lane's letter.** The letter took every press within 24 px, also one on the name of a door or the mark of a device. A press on another name is now for that one (`flLaneDown`); the margin counts on the bare map only.
- **29, Esc with a device in the hand.** `flDevDown` never said that something was pulled, so Esc closed the room and the device landed wherever it was let go. It goes back, and there is nothing to undo.
- **33, a sensor dragged out of the room.** Past a wall it now hangs on that wall, as it does when it is let go at one (`deviceSpotAt`).
- **34, Esc while something else is held.** The dot on a zone's edge (`yardEsc`), pens along their lane, the dot of a walkway, a group in the lane's card (`flGripStart`) and the rings of the pen editor (`flEdPullOff`) go back as well. The last three were not in the list; they failed the same way.
- **37, drags with one finger.** An element that is drawn anew while it is dragged loses the finger. The page holds it (`flFinger`) for a device, the dot of a walkway, a group in the card, a pen type, the points of a path, a part in the pen editor, and pens painted for a device. The + of a lane and the + on a wall also let the browser take the drag for a scroll (`touch-action`). A pen type is held from the first move on, not from the press: a tap on it is a click of its own.
- **39, a pen type let go on a device's icon.** What lies over the map, a name or an icon, counts as the map (`flOnMap`). While pens are held no device says its name.
- **43, a corner's dot under the card "1 pen doesn't fit".** With that card open nothing may stand higher than the free part of the view (`flAllIn`), so the room moves down.
- Walks g11_60, g26, g29_33, g34, g34e, g37, g37p, g39, g43 (each fails on the build before; what they share is in `cases/hold_hand.cjs`); `tests/r34b_hands.test.mjs`.

## Round 34, second pass: put together, and what first-time users met

The seven repairs were merged into one copy. Three first-time users had done a whole job each on the build before it (daily changes with a rebuild, a plan from nothing, a farm that grows), and what stopped them was repaired here.

- **Rooms that were pushed over did not come back.** A room typed bigger moved its neighbours, and typed smaller again it left them where they were, so a wrong number changed the whole row for good. `set_room_size` now brings back what still stands aside because of it (`bringBack`, `stillAside`). The note after Done names only rooms that were changed by hand: one that was pushed is not a changed room (`savedSay`).
- **The floor of a deleted lane.** It stays free, as before, but it is remembered (`gapOver` in `layout.schema.md`) and is the first to give way: to deeper pens beside it (`overGives`) and to a new lane (`fit_walkways`). Before, the pens beside it made the room wider although there was free floor next to them.
- **Devices of a deleted lane** stood on in the free floor. One that served only pens of that lane goes with it. One that serves some of the pens of a lane goes on serving the same pens when pens are put in or taken away before them (`penPlace`, `penNs`); once all its pens are gone it stands at the end of the lane, as before.
- **A row across lost its distance to the wall** when the room was given its own size: "Space at the door" was squeezed although nothing had been made smaller. The row keeps its 15 cm.
- **A room drawn 1 m beside another was pulled up to it.** The magnet of the drawing hand reached as far as the distance the rooms of the section have. It is now 0.6 m at most.
- **A copy of a room** keeps the distance the rooms of its row have, and the list of pens starts with the kind of the room.
- **Delete with something in the hand** deleted the open thing while the other was held. Delete and Backspace wait until the hand is empty.
- **The size of a zone in the bar** stood still while its edge was dragged.
- **Farm view.** The dates of Batch 32 and 33 did not add up with each other (bred, checked, moved in, farrowed); "In since", age and weight of gilts and weaners now follow the arrival or the weaning of their batch. "Move into Farrowing Room 4" ran under its badge and four of the lines in All dates were cut off: they wrap. In Compare the sow's own card stood over the top bar: it stands under it, beside the other.
- Walks g65, and g18, g12_21 and f11 brought up to the merged behaviour (f11 became f11 and f11b, it had grown longer than the time limit); `tests/r34b_back.test.mjs`.
- Left as it is: a lane faces the wider walkway beside it, so the copy of a lane against a wall is not its mirror image. "Turn the pens around" is on its card.

## Round 34, third pass: marks3
- **1, the round marks of the devices went to other places with every click.** The dots, ticks and + of what is picked took part in the same sorting as the marks, so one dot moved eight of eleven marks, one of them 178 px. Now each mark has a home in a view of the room (camera, room, plan or not), worked out without the passing things (`dvAside`, `dvHomes`). A mark that a dot, a tick or a + covers steps to the free place nearest to its home, at most 70 px, and all others stay (`dvYield`); when the thing is gone it is at home again, also after a visit to another room. Without a free place near by it stays under the dot instead of being left out. Ticks and + keep clear of the homes. A device that gets other pens, or is let go somewhere, is the one that looks for a free place; deleting one moves nobody (`dvSeats` with `own`, `dvSettle` with `still`).
- **2, two messages on top of each other at the bottom while something is dragged.** A message about what was done before goes when a drag begins (`gdPull`, read in `toastTick`); one that comes up during the drag stays. The question about the other rooms is hidden while a room is in the hand. Esc then puts the room back; before it only closed the question and the room stayed where it was held. In a room, the message with Undo goes when a device is dragged, as it did for lanes and doors.
- **3, after a door was added the line talked about the mark under the resting pointer.** What a mark is, is said only once the pointer has moved over it (`gdTagM`). The name of a door whose own place is taken looks along its wall and further out before it comes in, and lies over the pens last (`nmDoor`).

## Round 34, third pass: viewdev3

Farm view, Devices.

- **"Which rooms have a temperature sensor?" could only be answered by opening every room.** On the farm, a zone and a section there was no Devices button, and a list left open said "Open a room to see its equipment." Devices is in the bar at every level now. It shows the tiles of a room once for each kind, with how many there are and in how many rooms; one that has stopped or is high is said first (`vdKindsOf`, `vdKindSay`). A click on a kind lists its rooms as rows and marks them on the map as a picked room is marked (`vdKindRoom`: ring and name). A row opens the room with Devices open and its sensor marked, and one level up the list is there again. Nothing is kept about it: the kinds come from the layout, so what is added in Edit layout is there after Done.
- **A click on a device in the list of a room did not always point to the map.** The mark gave way to a lane's letter, a door or a pen with a warning, so the stopped feed line of Gestation 2 (C1 to C12) and a sensor near the door had none. The mark of the device that was asked for goes first now (`pin` in `vwDeclutter`).
- **The page of a device says the code on its label** after its place ("hangs near pen A1 · TH-204"), as Edit layout has it (`vdWhere`). The fan said "room level"; it says where it hangs.
- The bar of Select ran under its own Cancel button when a card was open at the right: it counts the card's width.
- Walks h_viewdev3_kinds and h_viewdev3_place (both fail on the build before), `tests/r34c_viewdev3.test.mjs`.

## Round 34, third pass: farm4

Rooms and zones on the farm.

- **A room moved by a little.** A drag of a room began after 8 px, so a pull of 6 px opened the room. A room that was held for a quarter of a second (it is lifted: `flHoldStart`) now moves from 4 px on. A quick press keeps its 8 px, so a click that slips still opens the room (point 04), and so does a finger.
- **Any width of a corridor.** Beside a room the gap was pulled to 1.5 m, to a corridor's width that is there or to a whole metre, from up to 50 cm off, so 2.4 m could not be left. A room that is dragged and seen from near (12 px to a metre and more) now goes to the next 10 cm only (`flAlign`, `fine`), and the line says that number. From further off, where the hand cannot do 10 cm, it is as before, and so is the outline of a new room. Walls that come into line and walls that touch pull as before.
- **The first room of a zone** was put in its middle, and the copies beside it stuck out. It goes in the corner, 3 m from the edges, its door towards the middle of the zone (`yardCorner`, `yardIn` in `rmLay`). While it is the only room there, a size that is typed grows away from those edges (`heldSides`).
- **A room that jumps back** because it is held over another one has the label "Boars is in the way", as a section and a zone have (`seatNo`).
- Walks h_farm4_move, h_farm4_zone (both fail on the build before); `tests/r34c_farm4.test.mjs`.

## Round 34, third pass: keys3

Typed values, Undo and Esc in Edit layout.

- **A typed value was lost, or went to the wrong lane, when something else was tapped with a finger.** The value was saved in a timer after its field was left. With a tap the press, the leaving and the click come in one go, so the click had already picked another lane or closed the room. What is typed is now put aside when its field is left (`flSaveSoon`) and saved before the click does anything (`flSaveNow`, a listener for clicks on the window, `flLeaveIn`, and `flClearAll`).
- **After Undo another lane or door was picked, and Delete took that one.** What is picked is kept as its place in a list. The names of the lanes and the places of the doors are looked at before and after the step (`flPlaces`, `flNowAt`): the same lane or door stays picked, and when it is gone nothing is.
- **+ and − threw a typed number away.** They now go on from the number that is typed, for pens and for pigs per pen. With pigs per pen the number in the field also was not the number that was saved, and came back later.
- **"The room is now 36.3 m long, Undo" stayed while the walkway was dragged wider.** The line goes with the drag, as with a door or a wall (`flSetGap`).
- **Esc in a lane's name** left the typed letter in the field. The lane's own letter is back and the cursor leaves the field.
- **Cmd+Z in the pen editor with a part in the hand** undid the last step, but the pen was still drawn with it. The part in the hand is let go first, as with a click on the arrow in the bar.
- Walks h_keys3_typed, h_keys3_plus, h_keys3_undo (all fail on the build before); `tests/r34d_keys3.test.mjs`.

## Round 34, third pass: lanes3
- **A lane that stands behind others could not be dragged** (a row across the room, such as lane C of the Sick room and its copy D). Its letter has the dots now and pulls it nearer to or further from what stands before it, and so do its pens once it is picked (`flBehindGo`, `flLaneDown`). It stops at the next row and at the wall, everything else stays where it is, sideways it does not go; one Undo, and Esc puts it back. In a room with a set size the walkways that do not change are held at every step, or the one at the door would share in what the wall behind loses. A lane in line after another (`inline`) goes along its line in the same way.
- **Duplicate lane moved lane A to the other wall.** In a room of 12 m the copy did not fit at the usual walkway from the lane, so it took the lane's place at the left wall and pushed the lane to the right. The far wall is tried first now, with the walkway between (`flDupSpot`, `flDupWall`): the lane that was there keeps its place and its letter, and the copy mirrors it.
- **"Gates to the wall" after a copy** was the same fault: lanes keep the side they look to when something moves them, so the lane that was pushed across the room looked at its new wall. It is not moved any more, and the copy looks into the walkway. No rule about facing was changed.

## Round 34, third pass: farm5
- **13, a drawn path did not go along with its zone.** Only a path with an end at a door of a moved room went along. Now a path that lies wholly on the ground of a zone or section goes along when that ground moves as a whole (`pathsCarried`), whatever moved it. Not one that ends at the door of a room that stayed, or on another path that stays: that one is led round the rooms as before.
- **11, two zones lay over each other after a room was dragged or picked.** The rule "a room put on another zone belongs to it" left out every room that is in a section. Now it holds for all rooms (`plcSettle`): the room joins the zone it touches, or stays in its own, whichever moves it less, and steps aside until the two grounds are clear, as a dragged section does; the message says it, with Undo. A zone whose last room leaves stays where it was. A picked room that would leave rooms of one zone on the ground of the other brings its whole section, at most 10 m aside; when that does not work it stays, and the message says what is in the way.
- **12, no zone could be put round rooms again after "Remove zone, keep the rooms".** A section that is in no zone was ground a new zone may not go over. Now the new zone takes it in as a whole, drawn round it or by a click on one of its rooms.
- **16, "How many" of Duplicate room stayed at 1.** The field that has the cursor keeps its text at every redraw: + and - now let go of it first, as they do for pens.
- **17, "Add or take out rooms" showed no room to add.** The whole farm is in view while rooms are picked, and Fit to the screen shows it too (`scopeFit`).
- **15, a section dragged by its name moved the path under the name.** A press on a name is for the name; the path is asked only for a press on the map itself.
- **18, a dead end of a few metres at a door that moved.** The old corner of the path lay past the new one. A point where the way turns straight back goes (`farmBack`), only when a room was moved and only when the path had no dead end of its own.
- **14, a room held over another one said "Let go to put it here".** Now "Nursery 1 is in the way", and after the drop how far off it landed, in the words used for sections.

## Round 34, third pass: view4

Cards of Farm view. Walks `h_view4_a`, `h_view4_b`, `h_view4_lamps`, tests `r34d_view4.test.mjs`.

- **21, the Select bar beside a card.** The room for the actions was counted from the full width, so Cancel lay over Sampling and Move and a click there threw the pick away. The width of an open card is taken off; what does not fit is behind the two arrows. There is always at least one action.
- **24, a batch still moving in.** The ring and the task counted only the sows on the map: "26 of 26". A task with a total of its own is measured against that (`ovTotal`): 26 of 48. The task's name wraps instead of running under the X.
- **25, fields that did nothing.** "All parities", "All rooms" and the arrow of "Last 5 batches" are gone from the task and from Compare.
- **26, Esc on the pages of a batch.** Two handlers took one Esc. An open card takes it alone (`vdEsc` comes before `cancelTask` in `esc`). Back at the sow the batch is shut and she is picked again, so one more step closes her card.
- **29, heat lamps that are off.** Every lamp was drawn lit. Bulb, shade and the light on the floor are now drawn for each pen (`vwLamps`), and the pens without light are the ones the card does not count (`vdDark`, `vdLamp`). A lamp that is on looks as before. A pen that no heat lamp of the room's list serves keeps its model as it was.
- **22, a new letter for a lane.** Readings and lamp settings went by the pen's present code, so a rename switched lamps on and changed litres and kilos. They go by the code the pen had at first (`vdPenKey`).
- **28, a renamed room.** The texts of a batch had fixed room names. They are made with the present name of the room's id (`bdRooms`, `bdName`); a room that is gone keeps the name it had.
- **27, a batch after pens are deleted.** The line under its name counts the pigs on the map (`ovBatchSub`), as its tasks do.
- **31, the fan's last change.** "You, just now" stays while the bar is moved again; the button still says that something is not applied.
- **23, a scale.** It takes the weight of weaners from where the pen's card takes it (`gpAbout`), and shows one decimal below 100 kg.

## Round 34, third pass: put together
The seven above were merged into one copy, with these repairs made in it.
- **"Put it back as it was" was gone after Done.** A person changed a room, pressed Done, and two days later had to put only that room back. The line in Room details compares with how the room was when Edit layout was opened, so after Done there was nothing to go back to. What a room was before its last change is kept (`roomsWere`, `flRoomsIn`, `flOther`), and the line says "Before it was last changed". Walk g66.
- **A deleted lane kept the neighbours pushed over.** Deleting a lane, a group of pens or a row brings back the rooms that had moved over for it, as a smaller size does (`Q` in `flRaw`). `tests/r34c_lanes.test.mjs`, walk g67.
- **A room made wider took a lane in the middle of the floor along to the far wall.** `aisle.right` of 0 was left from a lane that once stood there. When free floor lies beyond the last lane it is dropped before the room gets its size (`set_room_size`).
- **The first lane of a narrow room** looked to the wall it was put against and not to the only walkway. It is turned to the walkway (`flDropOn`). Walk g67.
- **A lane served in part** comes off a device with one click, and the only lane served in part is made whole with one (`flDevLane`). "Turn only the rows" says how many pens fit now, with Undo. "Fill the gap" says the pigs per pen when that number changes. No word about a door that went along with its walkway (`flDoorBeside`).
- **The pens of the room's own kind** stand first on the screen too, not only in the data.
- **The question about like rooms** names the room the pens come from ("Give Nursery 2 the pens of Nursery 1 too?"), says "devices" when only those were changed, and does not come back for a room after a No, also after Done. Walk g68.
- **Add device** says how many of each kind the room has. Somebody opened the list to add a sensor that was there. Walk g68.
- **Farm view:** names under All dates and Her tasks wrap in place of running under a badge or being cut off; in Compare the card of the sow stands under the bar.
- **The bar with Cancel lay over the More view menu** when the chat was open. The bar knew the way round the menu, but was not drawn again when the menu opened (`ovSet`).
- **A long name in a tile of Devices** ran to the edge of its tile. It wraps.
- Walks g14_15_20 (after an Undo that takes the picked lane away nothing is picked, so Esc leaves the room) and e3, e4 brought up to that. The farm `two-wings.json` had two paths marked as made by the editor that lead nowhere; a new plan of the paths dropped them, which looked like a fault. They are marked as drawn by hand now.
