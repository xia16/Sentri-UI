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

## Round 35: each step in an open room shows only the marks it needs

The owner, on a picture of Gestation 1 while a camera is added: "this is looking quite overwhelming". 55 marks stood on the map at that step, many of them on each other. Every kind of mark had its own reasons to show, and nobody had the sum. Note: `notes/edit-layout-round35-2026-12-28.md`.

- **One table decides** (`focusOf` in `flow.focus.js`, tests `r35_focus.test.mjs`, walk `r35`): per step which pen numbers, letters, doors, drag dots and devices are there. `placeLabels` asks `fcAway`; `dvAway` is gone. A new step is a line in that table.
- **Numbers** keep a distance on the screen (`FOCUS_GAP`: 150 px where one only finds the way, 60 px in the lane that is picked) instead of "as many as fit". The step they are counted by is remembered per level, so what one step showed does not decide what the next one shows. The pen under the pointer says its own number (`fcHover`).
- **Places on offer look the same everywhere** (`offer` in `flHtml`): a quiet green field, a strong one with an edge under the pointer. It was a dashed box for a lane and a store, a dashed box over pens for a device. They are drawn under the marks (`lay`), so also under the bars and the menu; they used to lie over both.
- **The list of device kinds closes** when a kind is chosen, as a lane, a door and a store never had a card. The direction line names the kind. Add device again, or Esc, opens the list. The list lost its second lines ("Hangs where it measures"): the direction line says it at the moment one needs it.
- **Add lane** (the owner, on the + marks between the lanes: "these are really weird"): `take` draws a strip as long as the longest lane with a + in its middle. Walkways between two lanes go to `gaps`: strip and + only under the pointer (`F.fcOn`), the button is in the page at opacity 0 so that a script or a screen reader finds it. `fcSpotIn` and `fcSpotNear` give the place for a point of the floor, and `flowClick` and `fcHover` ask the same two, so what is lit is what a click takes. In a room with a set size the strip behind a short lane stays 4 m: a lane across may fit behind it (walk g22_23).
- **A + only on lanes without that kind on every pen** (`focusFull`). A click or a drag on any lane still works.
- **While a device's card is open** the other kinds are greyed, not gone: one goes from device to device to type their codes. The + on the other lanes stay as well, that is how a water line gets a second lane (dev point 2).
- **The dots that say "drag me"** are only on what the step drags (`fcGrips`).
- **The + is drawn 32 px, and pressed at 44 px.** The ring round a device is lighter in Edit layout and gets dark under the pointer.
- **The line at the bottom waits while the "More" menu is open** if there is no place beside it (`guideBox`, `hide`). It used to go up over the lanes.
- **Device marks are 24 px at rest**, 30 under the pointer and when picked (`--dvb`, `--dvi`); the box stays 44. What hangs at one spot has its mark on the floor (0.6 m), where one clicked; at 2.2 m it stood 27 px away.
- **What fewer marks must not take away** (walk `r35b`): `L.fcUp` marks the one picked pen (`fcNow().one`) and the pen under the pointer. Their numbers win over every other number and step aside from devices and letters instead of hiding. Rows of more than 12 pens are a group of their own when zoomed in (`|long|big`), so the six pens beside them keep every number. `flAfterDoc` closes a step that hides devices when Undo or Redo changed only a device.
- `lnSame`: a store in the place of one pen, or a walkway across with "This lane", does not bring up "Give lanes B, C and D the pens of lane A too?".
- `tools/census.cjs` photographs each step and counts what stands on the map.
- Walks brought up to it, because they looked for marks that are away now: f08, f08c, f08d, g3_27_28, g10_62, g37, g39, h_marks3_a, h_marks3_b, r10c.
- **"Add store" is called "Add space"** (the owner: "it's like add a space that is not a pen"). A store reads as a shop, and the thing can as well be a wash area or an office. The new space is named "Space" with the name ready to be typed over; the direction line says "Click a pen to make it a space without pigs, or free floor"; the list of pens and the pen's card say "Space" and "Put a space here". In the code and in older notes it is still called a store (`flStoreAt`, `storeLen`). Two places kept the old word until the developers' second report was checked: the line for a lane that is only a space, and the entry in the list of a lane without pens.

## Round 36: paths

- **05, bars across a path.** A path broke at every edge of a section or a zone: a step of 30 cm and a bar across it, also in the green edge of a picked path and in the preview. Now it is one surface that slopes over the edge.
- **07, the lost corner.** Doors stand 5 cm off their walls, and a corner of 5 cm was taken for a straight line, so a way from a front door to a side door ran through the rooms or was refused. It goes round now. A refusal names the room right in front of the door, or else the one without which there would be a way; it used to name the door's own room.
- **08, a dragged path came off its doors.** An end on a door or on another path stays there now, and only the part between moves, square out of the doors; a path that ends on the dragged one goes along. A path that is held nowhere still moves as a whole. The drag begins on the drawn path and 4 px beside it; a click still finds it from 14 px, and a drag from there slides the map.
- **Paths as a net to walk on.** `tests/_pathnet.mjs` reads the document alone and gives a way in metres from any door to any other; `tests/r36_paths.test.mjs` does that after every change to rooms, doors and paths (`layout.schema.md`, "Paths as a net to walk on"). What it found, and what is repaired: a drawn path that ended on another one stayed behind when that one or a room moved; a square path came out slanted, or turned back on itself, when the room at its end moved; a drawn path along a row of doors left all of them when the room at its end moved forward; a suggested path that was deleted and brought back with Undo was gone again after the next move of a room, with every door behind it; the suggested paths ended before a path drawn by hand and left the building in two parts; a path that ended at the edge of a wide one hung loose when that one was made narrow; a door counted for the drawing at 70 cm from the edge of a path and for the document at 40 cm.
- **Seen on the way.** The line at the bottom does not speak of a path any more that Undo took away. The note after Done says how many paths are new, changed or deleted. Enter, after a path was finished by a click on the name of a room, does not open that room.
## Round 36: map

- **01, names on the map.** The name of a zone or section was left out as soon as it touched another name, and a red mark could stand on the farm without saying of which room. Now a name steps aside to the nearest free place along the edge of its own area and goes only when no such place is free (`groundName` in `flow.names.js`); a red mark always has the number or the name of its room with it.
- **09, 3D and Plan.** Changing between 3D and Plan went back to the whole farm or the whole room. Now the place in the middle of the view and the zoom stay, also while something is being drawn; the whole farm stays the whole farm, and 3D comes back turned as it was (`viewFrom`).
- **11, zones in line.** A zone could only be put on whole metres and nothing said when it stood in line. Now drawing, putting down, carrying and pulling a dot have the short pull (0.75 m at most) and the thin line that rooms have, to the edges of other zones and to walls close by; pulled into another zone, an edge stops at its edge (`yardHold`, `yardLines` in `flow.yard.js`).
- Walks: `p01` to `p01e`, `p09`, `p11` are new; `g7` presses Fit after Plan, because Plan no longer shows the whole farm by itself.
## Round 36: cards

- **Scrollbars in the tests.** The browser of the walks has no window and hides scrollbars, so nobody saw what a Windows computer, or a Mac with a mouse, shows. `tools/one.cjs` now draws them 15 px wide in every walk (`SB=0` without them, `SB=17` another width). `tools/cards.cjs` says of everything that scrolls whether it has a bar along the bottom, what is cut, and how far the content is from both edges.
- **14, cards with a scrollbar.** The rows of a card were 328 px wide at least and the bar took 15 of the 340 there were: a bar along the bottom, or group arrows and "Delete 26 pens" at the edge. One class for what scrolls in a card (`flsb`, in the style of the page): the content is 328 px at most and ends 12 px before the edge, the bar lies in those 12 px. Buttons take the width there is (`full`, `grow` in `btn`) and no longer a number of pixels. It does not use `scrollbar-gutter`: an iPad keeps no gutter, and the rows would have stood against the edge there. The cards of Farm view hide their bar and were fine; in its list of batches "Move into Farrowing Room 4 · day 2 of 3" ran out of the card and wraps now. Add device scrolled by 2 px and fits. Walks p14, p14b, p14v.
- **15, the lane card.** Its name stood in the head and again in a row of its own; it is the field in the head now, with the pens and places beside it (an empty lane says there what its pens will be called). "All the same / In pairs" is in the row Pen size, and the closed row says "in pairs" when they are. Duplicate lane and Delete lane share the last row, as Edit pen and Delete pens do. The nursery card went from 758 to 563 px of the 670 there are, Quarantine 1 from 811 to 612, the lane with "Fill the gap" from 818 to 619, a lane with a walkway across from 863 to 668. The size of a pen still belongs to the picked group and the distances to the lane. Still longer than the screen: three kinds of pens in one lane (734), and a card with Pen size or Exact sizes open. Walk p15.
- **12, one bottom edge.** Lines and messages stood 24 px from the bottom and were 40, 41, 44, 54 or 56 high; the bar and the cards stand 12 from it. `GD_LOW` and `GD_HIGH` in `flow.guide.js` are the edge and the height for all of them. The farm's own message ("Nursery 2 deleted") had a place of its own in the middle of the map, whatever stood there: `gdToast` gives it the place of the other lines, clear of a card and of the bar for picked pigs, and moves it when the chat opens. In Farm view the bar is 52 high, and so is the message there. The pen editor's messages were a box of 320 px and are the same box now. Walks p12, p12b, tests `r36_cards.test.mjs`.
- The driver opens Pen size before it presses "In pairs" (`U.pairs`), as it does for the exact numbers.
## Round 36: devs

- **13, a copied room brought alarms along.** A copy had the same device ids and codes as the first room, so a feed line that had stopped in Gestation 2 had stopped in its copy too. Every copy (one, several, on both sides of a corridor, in pairs) now has ids of its own and no codes, and the line says once how many: "Gestation 4 added · 14 devices without a code". One copy had no line at all; it has one now, with Undo.
- **13, Make this like another room** kept a code only when the device stood in exactly the same place, and could give one code to two devices. Now devices are paired one to one (`devPairs`): same place first, then the nearest of the same kind. What finds no partner is said: "CAM-2 was taken down".
- **13, a code is on one device only.** Typing one that is in use says "TH-201 is in Gestation 2 already" and leaves the field as it was. "Put it back as it was" leaves a code where it is by now, and says so. Duplicate lane never copied devices.
- **21, the map while the card of a device on pens is open.** A click on a lane or a pen opened another card, and a double click opened whatever device lay below. Now (`dvTap`) a click on a lane it does not serve adds the lane, as its + does; in a lane it serves in part, the pen; on what it serves, or the floor between, the card stays. A second quick click is ignored (`dvTwice`). The lane's own card comes by its letter, or after Esc. Dragging over pens adds those.
- **16, the mark of a line in Farm view** stood in one branch, or beside the line. Now it stands on the line (`vdStand`): with several branches on the piece that joins them (`route.bar`), at the free place nearest its middle (`vdBarAt`). Where letters fill all of that piece, the letter there steps a little towards the wall. Edit layout draws no line and keeps its places.
- Walks: p13, p13b, p21, p21b, p16. Tests: `r36_devs`.
## Round 36: spaces

- **A picked space had no rings (17).** `flPensK` left spaces out, so the size could only be typed, and a space in the place of a stall is 0.65 x 2.1 m. It has the two rings of a group of pens now, for width and depth, in a lane, alone and in a lane across (`flRunOf`, `flDeepEdge`); no + for more, a space is one thing. Its rings cover much of it on the screen: pressed beside a ring, on the space itself, it is the space that moves (`flSpaceGrab`).
- **A space among pens could not be dragged on the map (17).** The map slid instead. `flSpaceHit` finds the space under the pointer, and `flGrpDown` takes it like a group of pens: it moves along its own lane.
- **Add space promised free floor and ignored the click (17, 18).** It ended without a word in a walkway, on an empty lane and at the end of a full one. `flStoreEnds` gives a place at the end of every lane, full and empty ones too; beside the lanes, between them and across the room it has the places of Add lane (`take`, `spPut`) and puts a lane with one space there in one step (`flPlaceSpace`). A click on free floor goes to the place that was lit under the pointer (`fcSpotNear`, `r` is the floor a place is for). On a space that is there already the step stays on. In a room without lanes Add space puts the first one at once.
- **Fewer marks, not more**: only the floor the space will take is lit; a + that would lie on another + or on a number, and those in the walkways, show under the pointer; the numbers are the first pen of each lane, and the pen under the pointer (`focusOf`). Gestation 1: 7 + and 5 numbers, before 1 + and 18 numbers.
- **"Space, not a pen" is out of the list of pens (18)**: the bar does all it did. `tools/case.cjs` and the walks c3 and c13 use the bar.
- **A room with a set size kept silent about a space past its wall.** `derive` marks it `outside`, and the card says "1 space doesn't fit" with Remove it and Make the room longer, as for pens; `fit_room` and Remove it (`flKeepFit`) count spaces in a room with cut-off corners too.
- **With a space before the pens the card of the lane had no "Turn all pens around"**, and dragging a space there says no longer that the pens are numbered anew: a space has no number.
- **The second click of a double click let go of what was just placed** (`flPlace`, `flAddSpace`): a new lane and a new space stay picked.
- Not built: moving a space to another lane by dragging. A group moves with `move_run`, which only knows places in its own lane; it needs an op that takes a run out of one lane and puts it in another in one step, and `flGrpDown` has to find the lane under the pointer and show where it will go.
## Round 36: parts

- **19, the line in the pen editor.** Opened with Add pens > Custom pen in a lane, the editor had no direction line, because the list of pens behind it still counted as open. The editor now comes first: "Click the pen to start from" on the list, "Drag a part to move it ..." in the pen, whichever way one comes in. (`flow.guide.js` gdState; walk p19)
- **20, one stall in the hand.** The stall in the hand turned into two in the middle of the pen and the pen grew under it, up to 5.56 m wide. One stall is now always one stall, it takes the free floor there is (a quarter turned when it only fits that way), and the pen keeps its size while something is held. When a part really needs a larger pen, it grows on the click and says so: "The pen is 7.26 × 7.27 m now". The line says "Click where the stall goes" and has a Cancel button. Rows shows from two stalls on. A second stall held at the first one joins it in one click. (`flow.ed.js`; walk p20)
- **20, a stall at the wall with the gate and the trough.** The click threw an error and the stall was gone without a word (flat-deck nursery, sick pen). It is placed now. (`flEdGateOut`; walk p20b)
- **04, more pigs than the floor holds.** They were drawn through one another. A pen now shows as many as fit side by side, the ones that need a look first, the same ones in the room, in Plan and in the open pen, and its card says once "46 of 55 shown". A pen with room for all says nothing. An ID of a pig that is not drawn is still found: she takes the place of one that is fine. (`pigs.module.js` packed, scatter, lineAll; `view.pens.js`; walk p04, tests r36_parts, r33)
## Round 36: keys
- **03, right click, Esc and Enter differed per tool.** A right click put back only what was being placed or carried; a picked lane, pen, door, device or path, an open card, the list of devices and the walkway across stayed, and in Farm view it did nothing. It saved a name that was half typed. One file has the rule now (`flow.keys.js`): the right button sends the page an Esc, so the two are the same everywhere, also over a card, a name or the bar, and also while the left button holds something. With `keyRc` set `goUp` and `flEdEsc` stop before they leave the room, the zone or the pen editor. The cursor stays in its field while the right button is pressed, so Esc can drop what is half typed. On a text field the browser's own menu stays (Paste). The list of Custom pen type closes, a pen that is being made or changed never does.
- **The slip.** A right click could move 4 px, now 8 as the left one (`keyMoved`, `h.move`). Pressed and pulled it turns the view as before.
- **A path.** Esc and a right click threw all its points away. Now they take back the last click, with the bends it made round a room (`dr.was`, `less` in `pathAct`), and let go of the path only when no point is left. Undo, the arrow in the bar and Backspace do the same, Redo brings the point back (`more`). Before, Undo changed the farm behind the path. Esc with a point of a finished path in the hand puts it back and keeps its card open; it closed the card too. Enter with fewer than two points does nothing; it dropped the path.
- **Enter** presses the dark button of the card or message that is open (`keyGoOf`): Add the walkway, Add 4 rooms, Save on the card of a part, Change it, Make the room bigger. Not Done, not Add the first lane (`KEY_NOT`), not a red one. A button that was clicked with the mouse keeps the focus, and Enter pressed it again ("+" gave one more pen, Add lane closed its strips); that is over. One who comes to a button with Tab still presses it. A key that is held, or pressed twice at once, counts once.
- **Enter in "How many" of Duplicate room** adds the rooms at once, as the number in the card of a walkway does. Since the green copies follow the number while it is typed, one has seen where they stand (that was the reason for two presses).
- **Chinese input.** The Enter that takes the characters saved the name, and in the chat nothing kept it from sending the message; the Esc that drops them closed the card. While characters are put together no key reaches the page. In the chat this holds as long as the map is open, the rest of the console is in `one/Main.dc.html`.
- Walks p03a to p03q are the table: in each state a right click, Esc and Enter (`cases/keys_hand.cjs`; `LOOK=1` only prints it). `tests/r36_keys.test.mjs`. Walks c6 and r10a brought up to Enter in "How many". Walks g3_27_28 and fx2c asked that one Esc drops a path with one point; now the first Esc takes the point and the second the path.
## Round 36: search

- **Farm view had no way to find a pen or a pig but to look for it.** The bar has a magnifier now, at every level, not in Edit layout (`view.find.js`, pasted with the other view files). It finds zones, sections, rooms, lanes, pens ("B14", "G2 B14", "Gestation 2 B14"), pigs by their number or its last digits, boars by their ID, and devices by kind and code; at most 8 rows, what is in the room one is in first. A row does what a click on the map does. While pens are being picked (Select, or for a device) a pen of the same room is added to the pick.
- The list is made from the layout and the pigs as they are at that moment (`fdItems`), so a new name, a deleted lane and Undo are known. Search is one card like the others: Esc, right click, the cross or a click beside the farm close it, and the card that was open is back.
- A very long room name pushed the buttons out of the bar. It is cut now, and its title says the whole name.
- Walks `p02`, `p02b`, `p02c` (1280 x 720), `p02d`; unit tests `r36_search`.
## Round 36: audit
Nothing in the page is changed. `flow/tools/audit.cjs` is a net for faults nobody asked about: `look()` reads the page and the document as they stand and returns the faults it finds, by rule (the list is at the top of the file; what a rule leaves out on purpose is said beside it), about 4 ms a look.
- `AUDIT=1` before any walk: `flow/tools/farmer.cjs` lets it look after every action and prints each new fault once (`AUDIT <rule> | <what> | after <last action>`). The walk passes or fails as before. `AUDIT_SHOTS=1` takes a picture with every fault, `AUDIT_OFF=small,cut` leaves rules out, `VW=1280 VH=720` runs the walk in a small window.
- With `AUDIT=1` the page is opened by `flow/tools/one_audit.cjs` (scrollbars that are always there; `SB=0` for the usual ones). `ONE=<file>` takes another opener. Without `AUDIT` nothing is different.
- `flow/tools/audit_self.cjs` puts one fault of each rule into the page and checks that the rule sees it, and that it is quiet again afterwards. Run it after a change of a rule or of the names of the marks in the page (`data-panel`, `data-guide`, `data-pull`).
- A fault is said only when it is still there once the map has come to rest, so what is seen for a moment while the view flies is not reported.
- `flow/tools/audit_tour.cjs` (`PART=farm|room|room2|view|undo`, `ROOM=`) walks through cards, tools and lists for the net where no walk goes; it checks nothing itself.
- Not faults on purpose, after a look at the pictures: a menu that is open over the map, the box under the pointer, the name of the room under the pointer in front of others, a room whose pens do not fit (the page says so), a suggested way that runs along the doors up to 85 cm away.
## Round 37: q_paths
- **P1, two paths side by side.** The walkway along a row of doors was drawn out to the end of the row, also where another path ran on beside it already, so two of them lay 65 cm apart for almost 5 m in front of the Sick room and Farrowing Room 1 (on the sample farm even before a room was turned). It now stops where the other one runs (`farmNet`). None in 200 farms with rooms moved and turned at random. Walk q1.
- **P2, no preview over a name.** With the pointer on the name of a room the way was not drawn on, because only the map told where the pointer was. The names tell it too now while a path is drawn, so the way to a door under a name shows, and the click makes that path as before (`pathUi`). Walk q2.
- **P3, the short path at Quarantine.** Without a road a lone door still got its first steps out, 85 cm that lead nowhere. Steps with one door and neither a road nor a path to join are not laid any more (`farmNet`), and the message says that Quarantine has none. Walk q3 (a farm built by hand). Two old tests in `r16.test.mjs` asked for those steps; they ask for the road now.
- **P4, doors that a drawn path only runs past.** When the room was moved back or turned, or the path pulled away, the door was on no path and nothing said so. A few steps are laid now from the door to the nearest path, in the same Undo step, and they go when the door is back on a path (`pathJ`, `pathJoin`, `pathUnjoin`; a path with `join: true`, see `layout.schema.md`). Where there is no way, the message names the room. A piece can be deleted, and one that is dragged is a path like the others. On a farm with suggested paths those did it already. Walk q4.
- **P5, a room left out without a word.** The door of Gestation 3 opens on a gap of 0.6 m and no path fits. The message says so: "6 paths added for 10 rooms · No path to Gestation 3" (`pathNone`). Walk q5.
- **P6, the line beside the pointer.** The pointer was read 0.5 m above the grass everywhere. It is read on the ground as it is drawn now, on the grass, a zone or a section (`groundHit`), so a path, a new zone and a new room lie under it, however near the camera is. What is dragged keeps the height it was taken at. Walk q6.
- **P7, a right click in the middle of a drag.** Over the map it did put things back. With the pointer past the edge of the window the browser tells only that the right button came up again, and then the path or room stayed where it was. That counts now (`flow.keys.js`). Walk q7 (`PART=2`, `PART=3`).
- `tests/r37_q_paths.test.mjs`.
## Round 37: q_view
- **V1, the view jumped back when the map changed its size.** `resize()` set the camera anew each time the chat opened or closed. Now the ground in the middle of the free part, the zoom and the turn stay (`viewHeld`, `viewStay`); what was in sight as a whole stays whole. A page that is hidden for a moment has no size and is ignored. Walk qv1.
- **V2, a dot of a zone under the top bar.** Pulled up under the bar or against the edge of the map, the dot stayed there. After the pull the view comes back to the whole zone when one of its dots lies under a bar or at the edge (`yardSeen`), and only then. With the chat open a room is framed above the line at the bottom. Walk qv2.
- **V3, names cut by bars and cards.** There is one list of what stands over the map (`nmBars`: bars, cards, menus, the message, the line), made once per picture and used by all names and marks. A name steps aside or goes. Of the line the widest box counts while the map stands still, so no name comes and goes as its words change; when it moves, the names are laid once more. Names of zones and sections also keep clear of the dots of a picked path or zone. Walk qv3 (`PART=view`, `PART=edit`, `CHAT=1`).
- **V4, a zone or section without a name.** When its edges have no free place its name stands somewhere on the part that is in sight (`nmGrounds`). Slivers under 60 x 40 px stay without one. Walk qv3.
- **V5, a message under the Devices card.** The usual ones already stood beside the card since round 36. A message that is longer than the space beside a card now takes a second row there, and one long word breaks. Walk qv5.
- **V6, a room small at the left edge.** It came from Duplicate room: Esc or Back left the view on the frame for the copies, and opening the room again took that for a view the person had chosen. The room is framed again when its copies go (`flBump`), and a room opened anew is always framed (`goScope`). Walk qv6.
- **V7** The arrows beside the row of actions are called "Previous action" and "Next action" and take a click on 44 x 44 px, the cross of the Farm view cards too. What is seen of them has not moved. Walk qv7.
- **V8, a dot on the mark of the moving floor.** A mark under a dot may now also step up to 90 px into the walkway when its lane has no free place (`dvWays`, `dvYield`). Walk qv8, tests `r37_view`.
- `flow/tools/over.cjs` tells for any walk what lies under a bar or a card and which zones have no name.
## Round 37: q_small

- **S1, devices kept the pens of a deleted lane.** A water line or camera that also served another lane still counted them ("50 not there now"), and a new lane called A was on that line without a word. Pens that are gone now leave the devices that stay (`keepServing`), whichever way they went; Undo brings them back. A device that served nothing else goes with the lane, and the message counts it. A lane that is only emptied is remembered ("lane A is empty") and is served again when it gets pens.
- **S2, no direction line while a list was open.** Add device, Add pens and Another kind of pen now have one short line each (`gdState`, `guideText`).
- **S3, Another kind of pen had no Custom pen at its foot.** It has now; after Save the list is back with the new pen type in it, and a click puts it in the place of the pens.
- **S4, "The door moved to the next walkway" for the first lane or space of a room.** Nothing is said when a lane, a space or pens are added, unless somebody had put the door there. A lane that is dragged in front of the door still says it.
- **S5, the picked group could be one that is gone.** Remove it, and pens that join another group, now leave the right group picked, or none (`flKeepFit`, `flSameGo`); `flSelLive` looks once more before the card is drawn.
- **S6, a short lane moved only sideways.** A space alone in its lane, and a lane that ends before the longest one, now also move along the room as far as there is free floor (`flFloorPast`). And a space moved once could not be moved again: the drag had marked the words of its card, and the browser took the next drag for its own.
- **S7, the first stall set "Pigs per pen" to 1.** It does so only in a pen with nothing in it but the gate.
- **S8, a stall could stand over the gate without a word.** Held where the gate has no place to step aside to, the stall is not placed and the words say why. When stalls come to stand there in another way (turned, more in a row) the page says "The gate is behind the stalls now". A trough stops at a stall as it stops at the gate (`stallsOn`).
- **S9, a new farm name was no step for Undo.** It is one now, as all other names.
- **S10, Enter in the name of a lane left the cursor in the field.** It leaves the field now, as everywhere.
- **S11, Devices opened and closed over a sow's card left her picked without it.** Her card is back when Devices closes, also with Esc.
- **S12, the number of a few pigs hung on which pen was opened first.** All numbers are given at once in one order and remembered (`pkNo`), so a pig keeps hers after a session in Edit layout, and gets it back when her pen comes back.
- Walks `qS1` to `qS12` (qS9 holds S10 too; `qS6b` drags a short lane of pens from above, turned, and in a room with a set size; `qS12b` is a farm with enough sows for numbers to fall on each other, the sample farm has too few), unit tests `r37_small`. Brought up to date: `f12` (S4) and `p20b` (S8: the stall is put beside the gate, not in front of it).

## Round 38: lanes
- **A18, a second door near the main door had no name tag, and a click on it picked a lane.** The tags of doors keep clear of each other, the main door's first, and the picked door keeps its own. A press beside a lane's letter, or beside the word of another door's tag, belongs to the door that is there.
- **A20, a lane put on the left of B stood beside A.** In a room with a set size and floor for more than one walkway it now stands where the strip was lit, beside B, also after its pens come (`near` in `place_lane`, used by `holdRight`, gone with the first pens).
- **A21, "Continue lane B" left an empty part behind when no pens were chosen.** Back, Esc, Done or anything else takes it back, together with its step in Undo (`flContOff`, `set_cont` with gap null). With pens it is one step.
- **A22, a lane across in a new room had too few pens.** The pens are counted in the room as it was offered, before the room closes round its lanes.
- **A23, one Undo took back every change of the number of pens.** Clicks on + and - further apart than 2.5 s are steps of their own, and so is a typed number; quick clicks and one drag stay one step.
- **A25 with A32, "Add a walkway across" offered the place of a walkway that is there.** The card starts at a free place, the line and the pointer skip the taken ones, and a lane with no free place does not offer it.
- **A26, a lane's letter went away when three lanes stood back to back.** When the letter that keeps its place would cost another one, all of them step apart.
- **A27, the dot of a walkway stood metres from it.** It is measured from the pens on both sides of the walkway, and so is its green floor.
- **A29, a refused "Run the lane the other way" gave a wrong reason.** It names the lane that is too long, or too deep, for the room.
- **A30, a typed width changed the walkway in one lane, the dot in all.** Both change it in all lanes it goes through; the card names them and all of them are lit.
- **A31, a pen number past the last pen.** The number typed stops at the last possible pen at once, and line, words and field agree.
- **A34, the + of a picked lane lay on its last pens.** The room is framed with space for the + past the last pen, and a click beside a dot picks the pen under the pointer (`flRingPen`: more than 14 px from the middle, without a move). A drag from there still pulls the dot.
- **A35, a click on a pen beside a ring did nothing.** The same rule.
- **The letter of lane A stood on the pens of a row by the door.** It stays in the walkway between them, beside a dot, or on its own lane when there is no walkway.
- **A green tick of a picked device lay on a lane's letter.** It keeps clear of the letters and of the dots at the ends of the pens.
- **Add door near another door made both 0.7 m wide, a drag did not.** A click and a drag give the same place, two metres from the other door. Doors share a wall only when there is no whole place near; a distance typed to the corner stays as typed, also when the door gets narrower there. A click on a wall that is full of doors says why nothing comes.
- **The direction line spoke of pens in a room whose lanes are empty.** It speaks of the door and the walls there.
- **"Turn all 1 pens around" (B62).** "Turn the pen around" for one pen, with or without a space in the lane.
- **Found on the way: a walkway across landed one pen too early in a lane with a space before the pens.** `split_lane` counts pens only, as the card does.
- Walks `tA18` to `tA35` (tA25 holds A32 and A31, tA34 holds A35, tA22 the letter behind a row, tA26 the ticks) and `tL3` (doors, words of one pen, the line), unit tests `r38_lanes`.
- Brought up to date: `f08` drags the wall 1.53 m (with the new framing 1.5 m fell on the edge between two steps of 10 cm, and the hand that trembles there gave another size each time).
## Round 38: devs
- **A33, B67, devices kept their pens by the old numbers.** After fewer pens, pens taken out at the front, another kind of pen, a split, a turned or copied lane, a camera served pens that were gone or other ones than before. What a device serves goes with the pens themselves now (`pensNow` in the engine, `servesNow` for a number that is dragged or typed on). New pens of a lane it served whole are served too; when several devices of a kind had the lane between them, the one beside the new pens gets them. Nursery pens in a farrowing room are all watched. Walk tA33.
- **A39, A40, a click on the letter of a lane while a device is added did nothing.** Letter, handle, number, ground and pens of the lane all do what the line says, and so does a drag from letter to letter (`dvLetter`, `flAddDevLane`). A second click of a double click adds no second device. Walk tA39.
- **A36, A37, A38, B56, B59, B61, B63, a space with a lane to itself was called "lane A".** It goes by its own name everywhere (`rowSpace`): on the map, walkways, + buttons, Undo, exact sizes, Room details (counts lanes with pens only), the line at the bottom, its card in Farm view ("Space, no pens") and search. A lane across is a lane in Farm view too, not a "row". A space offers no device and nobody is asked to make pens like it. Walk tB63.
- **The name of a picked space stood over the numbers of the lane beside it.** A long name first takes a place where it hides no pens (`dvAside`). Walk tName.
- **B47, B48, B60, names of devices.** Feeder is "Feed line" everywhere, the line and Undo use the name in the list ("Add an ammonia sensor", "Add heat lamps"), the page of a device in Farm view has its full name, and Moving floor is in Add device. The small tiles in Farm view keep the short names. Walk tB60.
- **A41, a fan in a doorway.** What hangs on a wall stands 30 cm beside the door (`besideDoor`), when it is put there, dragged there, or a door comes to its place; when the door goes the fan is back where it was. Walk tA41.
- **A42, fans close together on a wall lost their marks.** There are more places beside the wall for them (`dvWays`); six in a row at 1.5 m all have one. Walk tA41.
- **Walk `h_marks3_a`, the marks under the name of a device went away.** Since round 37 every dark box over the map hid the marks under it, also the name that shows while the pointer is on a device (`nmBars`). That one no longer counts (`dvTag`).
- **A space behind the last pen of a full room with a set size** stands past the wall on purpose: the page says "1 space doesn't fit" with Remove it and Make the room longer, and the room beside it then moves over. The checker (`tools/audit.cjs`) knows it now, as it knew it for pens. Walk tFull.
- Tests `r38_devs`. Brought up to date on purpose: `f22`, `r34_view` ("row C" is "lane C"); the stub in `r36_search` has `rowSpace`.
## Round 38: rooms

- **A13, a small drag turned a room half round.** A room was turned to the corridor whenever its door did not lie on one, also when it was moved by a metre. It is turned only when it was taken over that corridor from the other side (`flTurnToHall`). A room turned by hand stays as it was turned.
- **A43, copies 71 m apart when their number was typed.** The typed number did not ask anew which way the copies go, so they took the distance of the first copy, which stood behind the next rooms. It does now, as + does (`flDupWay`). A distance typed under Exact sizes stays.
- **A43, after Undo of many copies the farm was a small patch.** The view frames what is left when it stands more than 1.5 times too far off and was right before (`flViewWas`, `flStill`). Whoever had zoomed out himself is left alone.
- **B66, B46, an Undo that took back the step before.** A message with an Undo asks whether the action before it made a step of its own; without one it has no Undo and goes by itself (`ownStep`, for `showToast` and `flMsg`). "Do not fit in each other's place" and "Make this like another room" with nothing to change are two of them; the second says "is already the same as".
- **B40, a small drag while zoomed in threw the view out.** The view moves only when what was dragged was in sight as a whole and is not any more: rooms, a section and a zone by their name, walls, corners and the rings of pens, and Undo of them (`flSees`, `flAllIn`, `ensureSiteInView`).
- **A12, the nurseries were offered the pens of a farrowing room.** "Put it back as it was", and an Undo to before the room was opened, let go of what the room was compared with (`twIn`, `lnIn`).
- **B19, "Leave them" was asked again when the room was left.** The answer counts for that question too, for other rooms and for other lanes.
- **B23, rooms that are only 1, 2 and 3 seen from inside another room.** The names of their sections stand beside them, as on the farm, as long as the rooms are down to a number (`secNum`). They keep clear of the names, the pins and the door.
- **B64, two rooms "1" in one zone.** A room without a section keeps the short word in front of its number in Farm view as well: Nur 1, Fin 1.
- Rooms that lie on each other in walk `qS5` (a space behind the last pen of a full room with a set size) are the case of "devs" and are repaired there.
- Walks `tA12` `tA13` `tA43` `tB19` `tB23` `tB40` `tB46` (with B66) `tB64`, unit tests `r38_rooms`.
## Round 38: zones
- **A2, the line of an empty zone.** It said "Drag a room to move it", with no room there. It speaks of the dots and the name of the zone now, also in a zone that was emptied (`yard`, `bare` in `gdState`). An empty section says "Drag the name to move the section". Walk tA2.
- **A3 and A7, Add the first room made no room.** The name it chose was taken by a room of another section, the engine refused, and the page opened the last room of the list as "New room". A new room takes a name nobody on the farm has (`newRoomName`), and when no room is made none is opened (`opAddRoom`, `dropNew`). Walk tA3, `PART` 1 to 4.
- **A5, a room taken out of its zone or section stood on the empty ground.** When the last room is taken out by a click, the empty ground goes to the nearest free place beside it, in the same Undo step (`plcBare`). Clicked in again, the ground is where it was and the room is in its section again. Walk tA5, `PART=zone` and `sec`.
- **A8 and B4, Add the first room lay over names, dots and rooms.** It does not show while rooms are being chosen. Otherwise it stands in the middle of its ground when that is large enough, else beside it, and never on a name, a dot, a room, a bar or a card, at any zoom (`yardFirst`, `yardOnQuad`). Walks tA5, tB4.
- **A6 and A9, the same name twice.** A name that another room of the section, another section of the zone or another zone of the farm has is refused with a message, the old name comes back and there is no step for Undo. Capitals do not count (`nameTaken`, also in the engine's `rename`). Double names in a farm that is loaded stay. "New section" and "New zone" get a number when they are taken. Walk tA6, `PART=room`, `sec`, `zone`.
- **B43, two cards over each other.** Picking rooms closes the card of the farm, zone or section. Ctrl/Cmd+A does nothing while a room, zone or section hangs on the pointer, a path is drawn or rooms are being chosen. Walk tB43.
- **B55, B58 and A11, a zone that grew lay over another one.** Copies of a room, a new room, and rooms that change places now move the zone in the way over, as a room that grows already did (`zonesAside`), and the message names it. A new room, and several rooms dragged together, first look for a free side near where they were put down (`plcNew`, `plcSettleAll`); when there is none, dragged rooms go back and it is said. A room that is put in by a click (Add or take out rooms) follows the same rule: an empty zone in the way goes beside the one that grew, one with rooms is in the way and nothing changes. Walks tB55, `PART=strip`, `cor`, `q`, `many`, `dup`, `swap`, `last`, `far`, and tA5, `PART=other`, `way`.
- A double click on Add the first room gave an error in the page; it adds one room.
- `flow/cases/zone_hand.cjs` is what these walks share. Unit tests `r38_zones`.
## Round 38: paths
- **A1, Esc with a card open closed the card, and the zone or room in the hand still moved.** Esc puts back what is in the hand first, and the card stays (`h.hand`, the keys in `flow.paths.js`). The width dot of a path takes Esc now too. In a room this worked; there Redo no longer brings back what was given up with Esc. Walk tA1 (`PART=2` in a room).
- **A48, Delete, Backspace, Undo, Redo, Cmd+G and Cmd+A while something is held do nothing** (`keyDn`). Delete took away the path, or the zone with its rooms, whose point or dot was held. Walk tA48.
- **A14, the middle of a path dropped on a room.** The path ran through up to ten rooms. It goes round now, and where it cannot it stays as it was (`pathRoundLegs`). Walk tA14.
- **A15, a wide path half on a zone.** Half of it lay under the light ground, in Plan a strip was missing. It lies on the highest ground under its whole width now, and its two legs lie equally high where they bend (`pathPieces`). Walk tA15.
- **A16, a stub that leads to nothing.** After a suggested path was deleted, a turned room got a path that ended behind the building. The way it goes on by is laid with it; what was deleted stays away (`pathNotOff`). Walk tA16.
- **A17, "6 paths added" when nothing changed.** It says "No new paths", without an Undo, which took back something else. Walk tA17.
- **B3** Without rooms Add path does not offer Suggest paths. Walk tB3.
- **B57, B65** With no point placed the arrow in the bar does what Cmd+Z does, it lets go of the tool, and its name is "Cancel Add path". Walk tB57.
- **A path stayed light green in Farm view** after Done, and when a room was opened (`pathHot`). Walk tPH.
- **Ends of paths.** An end could stop up to 85 cm beside a door, or lie on the ground of another path but off its middle line, so the paths did not hang together as data: a door of a suggested way may step aside, the width of a path was changed, a room or a path was moved. After every change `pathSeal` puts such an end on the door or on the line, straight on where it can, else with one short step, never through a room. Checked with thousands of random changes. Left: a door on a gap that is too narrow for a path. Walk tPE.
- **A room at the end of a drawn path is deleted.** The path stays as it was drawn, its end is free and nothing is said. A room put there again, with its door up to about 85 cm away, is joined to it.
- `tests/r38_paths.test.mjs`. `tests/r16.test.mjs` hands two more functions of `flow.net.js` to the page it builds.
## Round 38: bars

- **B1 with B42, a long name pushed the buttons of the top bar.** The name gives way now: it ends in dots and is whole in the tooltip ("<name> · Room details …"). Back, Undo, Redo, Done and the Add buttons keep their size and their icons at the farm, zone, section and room, with the chat open or closed, and in the pen editor (there the name of the pen type gives way). Undo, Redo and Done keep their place always. The Add buttons keep it when the size of the room changes, but not when the room is given another name: they stand right after the name, so a longer one moves them to the right until it gives way. To hold them there as well the name needs a place of a fixed width, which is a question of the look; tB1 checks only Undo, Redo and Done at that step. "0.7 m longer" stands in the free space before Undo, only where there is room for it, and moves nothing. One very long word breaks in the heads of the cards. Walks tB1 (`SMALL=1` for 1280x720) and tB42.
- **B45, marks of the map over the bars.** A + or a dot lay over the top bar, a card, the message or the line at the bottom and took the click. The bars lie over all marks now (bar and card z 4 in the room, the bar of the farm z 33, the line 33, the message 31 while Edit layout is on; the menu of the zoom buttons over the message). The line itself lets the map through as before, but a mark that lies under it takes no click (`gdCut`). Walk tB45.
- **A44, the chat stayed closed after leaving Edit layout by the Home tab.** It is given back whenever the page is left, and steps aside again the next time. Walk tA44.
- **A45, a visit to another page lost Undo, Redo and "Put it back as it was".** `keepFarm` keeps the steps and how the rooms were when one came in, `applyStart` gives them back. A pen that is being changed when the page is left is kept as with Back, as one step, and the 3D, Plan and zoom buttons, which the pen editor hides, are there again. Walks tA44 and tA45pen, test `r38_bars`.
- **No line while rooms were picked on the farm.** It says "Drag the room to move it" for one and "Drag one of the rooms to move them all" for more. Walk tline, test `r38_bars`.
- **Undo's arrow said "Delete the pens" or "Delete lane F" where the message said "Feed room removed".** A space that is deleted is called by its name in both. Walk tundo.
- **The card of Search grew over names of the map.** While one types only its rows are drawn anew, and the names were not laid out again; now they are. Walk tfind.
- **The checker (`tools/audit.cjs`).** pens-n reads the letter of a lane from its field; scroll-x measures against the rows of the card, as the scroller cuts off what is wider; "undo" and "undo-msg" stay said until the next step, before a walk never told them (it believes only what it sees twice); a new step after Undo is not taken for a Redo; a zone with a corner behind the camera is not asked for its name, and the names under the question "Make other rooms like this" are not covered by mistake. What stood in Farm view is not taken for the layout before a step. New rules: `over-bar` (something of the map over or under a bar, a card or a line that is seen there or takes the click), `squeezed` (an icon or a button of the top bar without its room) and `undo-msg` (a message with Undo for which no step was made, or that speaks of another step than the arrow). `audit_self.cjs` puts one fault of each in and all fire. The walk tB45 runs without `covered` and `line-says`: it pushes the map on purpose until its marks lie under the bars and the letters are out of sight.
## Round 38: view
- **B35 (heavy), back from a sow to the task she was opened from.** Her pen stayed picked under the task, so the bar and the chat named her while the card was the task's, a click on her pen did nothing, and one step further back a card of one sow stood over the name of another. A step back now brings the whole state of that card: the animal, the batch on the map and the part of it that was picked (`ovPush`, `ovAct` "back"). Walk tB35.
- **B34, the X on a batch or a task opened the first sow's card again**, and so did Pigs and Devices in the bar. They shut the batch now and open their own card; only the back arrow and Esc go to the sow (`closeBatch(back)`). Walk tB34.
- **B21, an empty pen under a sow's card.** Her card goes when an empty pen is clicked, also from Performance and Log (`ovUnder`). Walk tB34.
- **B22 and B28, a group pen that is open.** The bar, the chat and Devices name that pen, not the room (`ovPenOn`). Walk tB34.
- **B50.** The chat says "Sick room", not "room Sick room". Walk tB34.
- **B30, Esc or a right click on a card that lies over Select** (Search, Pigs, Devices) ended Select and lost the pens. The card on top closes first and the pens stay, also while pens are picked for lamps (`ovKey`). A batch that was open before Select closes in the same way, and the chat says what is picked. Walk tB30.
- **B31, one or two of seven actions beside a card.** The width of the card was taken off twice. It is taken off once, and the words are measured instead of guessed (`ovActsHtml`). Walk tB30.
- **B24 and B32, the chat while pens are picked.** It counts sows and not pens, says "2 pens" for two empty ones, and "2 pigs" for a sow and a boar, as the bar does. A batch is named only when all of them belong to it (`pickTarget`). Walk tB30.
- **B33, a kind picked in the Pigs card stayed on after the card was closed.** It ends with its card, whichever way that goes; Search over the card keeps it (`ovPaint`). Walk tB33.
- **B36, a kind picked in an open room coloured only the floors.** The pigs of the other kinds go out of sight with their signs, and come back when the kind ends (`vfPigs`). The pen that is open keeps its own. Walk tB33.
- **B41, the Pigs card was one level behind** when one went up with it open. It counts for itself now (`ovPigsPanel`). Walk tB33.
- **B25, the ID field of a group pen was silent.** It says "Nothing found" or "3 have it" under the field. Walk tB25.
- **B26, gilts became sows** when their pens were set to one pig. A pen made for several kinds goes by the kind that lives in it (`pkPlan`). Walk tB25.
- **The piglets stay in a room's tag** after its pens were changed, and out of the number of Pigs (`pkPlan`). Walk tBpiglets.
- **B37, Esc on the search** brings the camera that was open back, with its picture (`fdOpen`, `fdClose`). **B38**: the search knows "Climate controller" and "Ventilation fan". **B39**: after Zoom, Fit, 3D or Plan one types on in the search. Walk tB37.
- **B29, the words beside the gauge of Breeding** stood one under the other. Words too long to stand beside it go under it, one line each. The lines of Post-farrowing check end inside the card. A sow's task no longer says the words of its badge a second time. Walk tB29.
- **The bar for heat lamps beside Search or a card** ran out of its box. It takes a second line (`ovBarCtl`). Walk tBlamp.
- **44 px to touch** for the arrows of an open pen, the arrows and the cross of a camera, Auto and Manual, the back arrow in the bar and the arrow that folds a treatment card. What is drawn is as it was: the rest is a clear border (`background-clip`). The cross on the tab of a treatment is 32 px wide and 44 high, else it would lie on the words of the tab. Walk tB44.
- Walk `f22b` failed because it took the 44 px of the cross for a column of the card; it measures the cross to the edge now. Unit tests `r38_view`.
## Round 38: pen
- **A46, Esc in a number field left the pen editor.** The first Esc drops what was typed and leaves the field, as in the room; the next one closes as before. Walk tA46.
- **A47 B6 B11 B13, Delete and Backspace did nothing in the pen editor.** They take the picked part out, with Undo; with the cursor in a field they stay with the text (`flDelKey`). Walk tA47.
- **B2, pigs per pen stopped at 60 in the lane's card.** Up to 3000, as in the pen editor. Walk tB2.
- **B7 B44, the word Front lay under the direction line.** The pen is framed with its word, and the word goes when it would touch the line (`flEdCam`). Walk tB7.
- **B8, a copy of a free row stood on the first when the pen was full.** The pen grows by the row and 70 cm, and says so (`flEdGrowRow`). Everything that makes the pen grow says it now, Duplicate too (`flEdGrew` from `flEdCommit`). Walk tB8.
- **B9 B17, floor parts larger than the pen after it was made smaller.** They are cut to the pen, walls too, and a run of size changes starts from the first state, so a part has its own size back when the pen is wide again (`flEdStick`, `flEdResize`, `ed.run0`). Walks tB9, tB17.
- **B10 and the drinkers, a feeder kept the short length one wall gave it.** Such a length is marked (`opt.fit`) and measured anew on the next wall; the drinkers step aside before it is measured. "Two-sided" and its number only on the floor or a side wall (`flEdTwo`). Walk tB10.
- **B12, a stall through the crate.** Stalls, crates and creep boxes do not stand on each other; the message says on what (`flEdBanksErr`). Walk tB12.
- **B14, a trough through a row of stalls.** Repaired since round 37 already; the limit of 30 for its place is gone too. Walk tB14.
- **B15, a crate outside a narrow pen.** It stays inside (`crateX`, `crateZ`, `flEdCrateAt`), also at a slant and with its bars at a wall. Walk tB15.
- **B16, slats deeper than the pen.** Card, field, dot and drawing use one depth (`flEdSlatD`); the depth that was set is kept for a deeper pen. Walk tB16.
- **B49, "Undo Change the pen type of the run".** It names the pens: "Undo Change pens A1–A26". **B51**, "2 sows · shared box · raised". Walk tB49. **B52**, a handle is a dot everywhere (`flow.guide.js`).
- **What the tester found besides.** Feeders and drinkers step aside for what comes to their wall: a gate, stalls, a creep box, a crate, each other; when there is no place, to another wall (`flEdSettle`). What stood in the way before the pen was opened is left alone. A gate steps aside for a creep box and a crate as it did for stalls, else the page says "The gate is behind the crate now". Twin crates and a crate at a slant count with the floor they really take (`flEdCrateRects`). "Turn to the next wall" passes walls without room. A pen made smaller stops before its stalls meet; two gates on its wall go apart, and it stops where they no longer fit (`flEdGatesApart`); "The stalls need 0.8 m" is not said of a pen without stalls. A two-gate wall: a gate gets no wider than the room beside the other. Walks tPenClear, tPenClear2, tPenBreak.
- **Flat deck**, the feeder lay over the gate: it stands beside it. **Floor and Walls** have a direction line (walk tPenLines). **Empty pen** is the last entry of "Start from" (walk tPenEmpty).
- In the model (`PenKit`): `boxRects`, `rectsOn`; troughs stop at creep boxes; several drinkers without a place of their own keep clear of gates, stalls, boxes and other drinkers; a drop feeder stays inside a short pen.
- `flow/tools/pened.cjs` has the helpers of these walks. Tests `r38_pen`. Brought up to date: tests `r19`, `r29`, `r34_lanes`, `r36_spaces`, walks `f13`, `f13c`.
## Round 39: lanes
- **The letters of the lanes (C24, C41, L11, D33, D37, and A missing with 16 to 30 m at the door).** Each letter stepped aside by itself when a dot or a + came near, so they stood out of row, on the pens of another lane, or went away. They are placed as one set now (`dvRow` in `flow.devs.js`): when a mark needs the place the whole row takes the same step along the lanes, over the walkway, on its own first pens or past the wall, whichever covers least. Letters that would touch step apart along the row by exactly what they need (`dvSpread`). A letter that has its place is not taken away by the later passes. The letter of a lane across looks for the nearest free place beside its own pens. The count over many states is walk `uLetters` with `flow/tools/letters39.cjs` (`VIEW`, `ROOMS`, `TURNS`, `PLAN`); for example Gestation 1 turned by 270 degrees with chat: 15 of 24 states with a fault before, 0 now. Walks uC24, uFar, uD34.
- **C22, pens dragged from the card onto the end of a lane** landed in the lane across behind it, or behind the last pen where no floor was left. The place at the end ends where a lane across begins, an empty lane or row takes the drop itself, and over a walkway before a row with pens the mark stands in the middle of the walkway (`flAcross`). Walk uC22.
- **A click on the strip between lane C and pen A2 of the Sick room** opened "Add pens" though there is no floor for any. `flFreeEnd` needs 1.5 m before a lane across. In 3D a click on such a narrow walkway did nothing although the line said "Click the walkway": the click counted on the ground, which lies lower than the floor (`flWalkAt`). Walk uFree.
- **C34, Esc in the pen editor** went back to the lane with another group picked. The pick from before comes back (`F.selBack` in `flEdClose`). Walk uC34.
- **C35, the dot for the depth** of a narrow pen stood up to 64 px off its edge. It stands on the edge, or is left out where the pen is too small for it; it comes back when one zooms in. Walk uC35.
- **C25, the + of a lane across that reaches the side wall** lay on the last pen and took its number. The room is framed with 40 to 64 px more at the side where a lane across ends at the wall (`flEndSides`, `presetFor`), and the dot for the width stays down to 26 px. Walk uC25.
- **C27, "Heads to lane C"** changed to the boar pen's words when a boar pen was put first in the lane. The line goes by the pen type with the most pens in the lane (`flFaces`). Walk uC27.
- **L4, "41 × Gestation stall, 9 × Gestation stall"** is "50 × Gestation stall" (`runsSay`). Walk uL4.
- **L7, the pigs kept the old pen numbers** when a group was moved in its lane, or when the main door at the other wall turned the counting round. They go along with their pens (`keepPigs`, `standStill` in `layout.engine.js`). Walk uL7.
- **D25, the + under the direction line** with the chat open: dots stay above the line in a narrow map (`flGrips`); where the line lies right behind the last pen the + stands on the end of that pen. **D34**, the number of the first pen of a lane across stood on the pen beside it: where pens are wide on the screen it never goes to a neighbour, and nowhere onto a pen of another lane (`flPenLost`), and the letter makes room for it. **D39**, the main door dragged to another wall: the room is framed again, so the first numbers and the door's name have their places. Walks uD39, uD34.
- Unit tests `r39_lanes`.
## Round 39: spaces
- **C30, a walkway through all lanes fell apart into pieces.** Its pieces carry one number (`cross` in the run, set by `split_lane` with `all`), so all of them light up and the dot, the field, Delete and Undo take all of them, however far the pens let them stand apart. Pieces without a number belong together where half of them meets (`flGapAlso`). Walk uC30.
- **C31, no dot on a walkway before or behind a lane across the room.** It has one like every other walkway (`flWalkEdge`). Walk uC31.
- **C32, Delete did nothing with a walkway picked, and 0 closed one without a word.** Delete by key or in its card closes it, one step, with "Joined: no walkway" or "Walkway removed" and Undo, the same for the dot, the field and the key (`flWalkSet`, `flWalkOff`). Walks uC31, uC32.
- **C28, a space beside the letter of its lane could not be picked or moved.** A press on the space is for the space. **C29, its row in the card showed the picture of a pen**: none now. Walk uC28.
- **C36, a space across the room said "Drag the space to move it" and went nearer to or further from the door only.** The line says "to or from the door", the pointer is an arrow that way (`flSpaceCur`, `flRowCur`), also before it is picked and beside its dots. Walk uC36.
- **C37, the letters of the lanes went out of Farm view with a space by the door.** They step apart as in Edit layout (`vwLetters`). Walk uC37.
- **L2, the name of the section under the pointer went off the screen.** It gets a place in sight like every other name (`nmGrounds`). Walk uL2.
- **What going through it showed besides.** In a lane across the room pens and spaces change places by a drag, and a walkway through it has a dot (`flGrpDown`, `flGapStart`). Delete with a space across the room picked takes the space. After Undo and Redo the space that was picked is still picked, not the pens that stand in its place (`flAfterDoc`). Beside a letter the walkway that is lit gets the click, not the lane (`flLaneDown`). Delete held down took the space and then its whole lane: one press takes one thing away. Walks uRow, uMove.
- Tests `r39_spaces`. Brought up to date: walk `tA30` (the walkway goes through lane E too).

## Round 39: rooms

- **C12, rooms that are alike.** Two rooms counted as the same by the ground their pens need, so a room made wider was never asked about, and later its pens were passed on without its size. Now the size of the room and its cut-off corners count (`twinSee`), and the question names what is given: "the pens", "the size", "the pens and size". A No to the size says nothing about the pens.
- **C15 and D38, a size for a room that had none.** The first change of a wall, by 10 cm, moved the shallow pens of a lane 3 m over to the wall behind them, and the main door to another walkway. The strip behind them stays the walkway it was, and the door stays where the lanes stay (`flSizeKeeps`). Lanes that stood in the middle of a wider row across keep their place too. A test tries every room of every farm: each wall, 10 cm to 2 m.
- **C20, a door between two rooms.** It was drawn in the room it was added in, and in the one behind the wall only after that room was opened anew. Every step now draws all the rooms it changed (`flAlso`).
- **C26 and D3, rooms that move over.** A room that got shallower pens and then deeper ones again went on pushing its neighbour from the side that stood still, and the message said "moved over" when rooms came back. A wall shared with a room it pushed itself is not held, and the message is only there when a room stands elsewhere than before the step.
- **C2, a double click with Add zone, Add section, Add room.** The second press made a room in the new zone, or closed it. It does nothing now, and the name stays ready to be typed.
- **C3, one level up.** Deleting a room, and Undo of a room or section that was just added, went to the whole farm. One lands one level up from what is gone: where Back goes from there. Rooms that were picked on the map: one stays where one is.
- **C14, a message in the place of one with an Undo.** "Gestation 2 and 3 have changed places" was gone before it was seen, because "No path to Gestation 2" came right after it. Two messages of one step stand in one line, with the one Undo. This holds for the messages of the farm and of a room.
- **C4 and D2, names of first rooms.** The first room of "Section 5" was called "Section 5 1" and kept that when the section got its name. It is called "Room 5" now, and as long as every room of a section has the name it was given, they follow the section: "Weaners 1".
- **C7, a room with a corner cut off** gets a larger space at the door as a rectangle does: the walls give way, no pen stands outside. **C8:** its walls move in whole steps of 10 cm.
- **C11, Enter while something is held** (a copy, a room, a wall, a dot) waits, as Delete and Undo do. It added the room and the drag broke.
- **C21, D31, D36, "Add the first lane of pens"** measured the box round a room that lies aslant, and lay on its doors. It measures the room where it stands, goes beside it or above it where no door is, and where it has to lie on the floor (chat open) the dots of the walls keep clear of it.
- **C40, Put it back as it was** said that a room was as it was while its old name belonged to another room. It says what name it kept, and why.
- **L3, a hand that trembles** between two steps threw a wall to and fro. One helper (`stepAt`) keeps the step until the hand is a third of a step past the edge: walls, the corners of a room, lanes, walkways, the dots of pens, doors, devices, the width of a path, the edge and the ground of a zone.
- **D26:** a very long name on the copy of a room is shortened; its number stays. One copy across a corridor whose ground is taken: the card says how far off it stands, not the width of a corridor that is not there.
- **L15, the farm cut off after Cmd+Z.** A room held near the edge of the view takes the map along (`flow.edge.js`), and the view that Undo goes back to was taken at the moment of letting go, with the map already moved on. It is the view from before the map went along now (`egCam`).
- **L14, copies far apart after one was dragged:** left as it is. The row stays even at the distance the hand gave, and the card says it ("rooms 15 m apart").
## Round 39: paths
- **The end of a drawn path stays at its door in every way a room or a door can move.** Which door is which after a change goes by its id or its wall, not by its number: when a door was deleted, the path to the next one went to the wrong place (`pathDoorsNow`). When no way fits along with the moved door as the path was drawn, it goes round to that door from where the path comes out of the rooms (`pathWay`), and no longer through a room. When no way leads to it at all, or the door was deleted, the end goes to a door of the room that stands there now, if no path comes to that room yet or the way is at most 15 m longer (`pathLed`). So after two rooms change places the path does not end at a bare wall, and the message still names the room that has no path. Where there is no such door the end stays as it was drawn, also when a room is deleted. Walk uEnds, tests `r39_paths`.
- **A door that is dragged** was two steps back, one for the door and one without a name for its path, and a door dragged on to another wall left its path behind. Both are one step now, through `pathsMoved` like every other change (`flDoorDown`; `flPathsWith` is gone). Walk uEnds.
- **C9, Duplicate across a corridor laid a wide path on between the old rooms to their back wall.** A gap is paved from end to end only as far as rooms stand on both sides of it (`b0`, `b1` in `corridors`). Walk uC9.
- **C16, a middle dot dragged between two rooms** laid a leg there and back over itself. The path stays as it was, as it does for a dot held over a room (`pathRoundLegs`). Walk uC16.
- **C17, a suggested path that ended on a deleted one** stayed and led to nothing. It goes too, or is cut back to its last door, and the message counts it: "Path deleted, and 1 that ended on it" (`pathCutBack`). Undo brings all of them back. Walk uC17.
- **C18, Suggest paths again** said how many paths there are. It says how many are new (`pathSuggest`). Walk uC18.
- **C19, the corridor along the front ran on three lines.** Pieces of ways that go on from each other with a step of less than a metre lie on one line now, clear of every wall along them (`level` in `flow.net.js`). It is only done when no door is left without a way past it, no end hangs free and no two ways come to lie beside each other. On 150 farms with moved rooms such steps went from 279 to 13, with as many rooms reached. Walk uC19.
- **C38, Undo and Redo of a zone, a section or a drawn path that is out of sight** showed nothing. The view goes there, as it does for a room (`flGrounds`, `flStill`). Walk uC38.
- **C39, a path that was being drawn was lost** with Done, the Home tab, Add room, Add zone or a level up. With two points or more it is finished as a path, with its own Undo; Esc and Cancel still let it go (`pathLeave`). Walk uC39.
- **L19, a dot of a path or a zone under the direction line** could not be taken. It can (`gdCut`); a + in a room that lies there still does nothing. Walk uL19.
- **L12, an empty farm had no direction line.** It says "Click the button to add the first room", or "Click a zone to open it" when there is only a zone. Walk uL12. **D29**, the dot at the end of a path says "Drag the dot to move this end of the path", which is true on open ground too.
- Brought up to date: tests `r29` (the empty farm has a line), `r38_paths` A17 (one path is new, not all of them).
## Round 39: zones
- **One rule for whose ground a room stands on**, written down in `layout.schema.md` ("Whose ground"). `plcSettle` decides it for every way to put a room down; `plcTake` for ground that grows under a room of no zone.
- **C5, C6, L20, Add room at the back of the farm.** Near the edge between two zones a new room jumped up to 60 m, came to stand in no zone without a word, or stood behind the zone although its section was open. It stays where it is put, belongs to the ground it stands on or to what is open, and the small zone that is in the way moves over; the line says so. Walk uC5 (back, edge, sec, first, grass).
- **C13, several rooms dragged onto taken ground** lay over others. They go to the nearest free ground together, with the distance in the line, or back to where they were ("No room for them there"). Several rooms name how far they landed, as one does. Walk uC13 (big, small, near).
- **C10, a copy of a room in no zone** stood on the ground of a zone and was not in it. It comes in, with the room it was made of when the ground then reaches that one. Walk uC10 (one, four, two).
- **D30, copies across a corridor** came to stand on the zone behind them: its rooms were pushed along the row first, and then the zone could not move as a whole, so the two grounds lay over each other. It moves over as a whole now, its rooms keep their places in it, and it is said (`zonesAside`). Walk uD30.
- **C1, a zone or a section without rooms** could be dropped onto a room. It lands beside it, as one with rooms does, and is red while it is held there (`groupHit`, `move_zone`, `move_section`). Walk uC1 (zone, sec).
- **C23, pens that do not fit into a room with a set size** made the ground larger and pushed Isolation Zone away. The ground goes by the walls. Walk uC23 (many, fit).
- **C33, a room that grows** pushed its neighbours until two sections lay over each other. The next section goes along as a whole, and comes back when the room is made smaller again, also after several steps (`pushAside`, `stillAside` after the push). Walk uC33 (dup, wall).
- **L1, Group into zone in the middle of a zone**, or a room clicked out there, left one zone inside the other. It is not done, and the line says why; "Make a section of them" only where that works. The same for sections. Walk uL1 (mid, edge, part, side, out, last, sec). (g3_27_28 clicked Room 3 out of the middle of the zone; it now takes out Nursery 2, the last one.)
- **Add section on the grass** let two zones lie over each other. The zone in the way moves over, or the section stays in the hand. Walk uZsec (grass, blocked).
- **Ways nobody had listed.** A room made larger, a section dragged, a room clicked into a zone, a room put between two others and a zone made larger by its dot: a room of no zone that comes to stand on the ground belongs to it now, also when only a part of it does. The same for a room of the zone that is dragged (M3); Esc in that drag changes nothing. Walk uZgrow (wall, sec, self, room).
- **Make this the same as the room beside it** put a room of no zone into the section of a room of another zone (`twAsBeside` compared nothing with nothing), and what moved over for a room made like another was not said. Both repaired (`twDo`).
- **A room dragged far behind the farm** left two zones lying over each other, with a line that said so. The zone in the way moves over as far as needed; only when it is the larger one does the room go back, and the line names it. Walk uZways (one, back, two, dup, sec, group, turn, like).
- **The silos of the sample farm** stood in or against a new room, or jumped to the left of the farm. They go along the back edge (`buildLandscape`). Walk uZsilo.
- Walk uZbreak tries the ways roughly in a window of 1280 x 720 (Esc and a right click while a room is held, there and back, a double click with Add room). Unit tests `r39_zones`; `cases/zone_hand.cjs` has more helpers.
## Round 39: pen
- **D1 and D32, a pen type with the name of a pen in the list** took the place of that pen. A name is taken when it is in the list in any capitals and with any spaces, in Save and in "Keep as a pen type" (`flEdNamed`); a new type gets an id and a name of its own (`flType`), and older ones with a name like that are shown again. A type that is refused says why. Walk uD1.
- **D4, "2 smith pen 2s".** A type the farm made is said as "2 × Smith pen 2" (`flSwap`). Walk uD4.
- **D5, "No room for it on that wall" at a trough in the crate's head.** What stands in the crate's head has no Turn. The line of a step goes when the step is undone. Walk uD5.
- **D9, drinkers one in the other** when none was picked and there were several. They stand apart along their wall (`PenKit`). Walk uD9.
- **D21, the room turned and moved after a pen was edited.** The view of the room comes back as it was, in 3D and in Plan (`flEdHome`). Walk uD21.
- **D6, D7, D8, D10, parts in parts and through walls.** One check knows the drawn outline of every part, slanted ones too (`flEdLines`, `flEdMeets`, `flEdBad`), and every way in goes through it: Add part, drag, the marks on a part, How many, typed sizes and places, Turn, another wall, Duplicate, another kind, another size of the pen. What stood in something before is left alone; a step that would put a part into another or through a wall says which ("The wall would stand on the crate"). A typed size or number goes as far as there is room and says so ("There is room for 7 here"). A new wall is as long as there is room for on both sides of the click (`flEdWallCut`); a feeder or drinker on a wall steps aside for what comes (`flEdAside`). Walks uD6, uD7, uD8, uD10, uM3.
- **D8, a longer row in a T-pen or L-pen came onto the lying area.** The pen gets longer by what is missing and goes back with fewer stalls (`flEdAreaGrow`).
- **A feeder that becomes a feeding station** is turned or stands a little further on when there is no room where it was. "Swap left and right" turns the way out of a station too (`mirrorParts`). A pen that gets another size on the room's card lets its parts step aside as in the pen editor (`flPenSize`).
- **L8, very small pens.** A wet-dry feeder no longer goes through the opposite wall ("The parts need 0.79 m"); a drop feeder counts "From the left" from its own edge; a gate steps aside from 5 cm on.
- **L13, a custom pen that was not saved was lost when another page was opened.** It is there again behind Custom pen, with its steps for Undo. Walk uL13.
- **M5, steps that changed nothing.** A choice that is on already (the hinge or the leaves of a gate, a fence, the sides of a crate) and a part put back where it stood make no step, so Undo always brings something back (`flEdCommit`). Walk uM5. The walls of the report made no step of their own before either: the card says "Mixed" before and after that Undo, but it did put the back wall up again.
- **The checker.** `tools/audit.cjs` (undo-msg) lets "… in the place of …" go with the step "Change the pens …": it is that step, the two only share no word when both pens have names of their own.
- `tests/pen_steps.mjs` measures on the drawn model what stands in what, without the editor's own check, and takes random steps; `tests/r39_pen.test.mjs` runs it over all pens of the list.

## Round 39: view

- **D18 (heavy), pigs changed pens when a lane got another letter.** Farm view found a pig by the pen's code, so after "B is called K, lane A deleted" the sows of A stood in K. A lane remembers its first letter (`pigsLane`), the room the letters of lanes that are gone (`pigsGone`; `keepLanes` in `layout.engine.js`), and `pensMoved` puts every pig back by first letter and first number. A new lane with an old letter starts without the old pigs, also with "Same as lane B". `keepPigs` has the part of "lanes" for a group that is moved in its lane (L7), and pens that go at the end of a lane count as the end. What names a sow by her pen in the example goes with her too: the treatment of B15, B20, D40 and D41, its note, the vaccination, the sow of B14 (`penWas`, `pensNow`). Test `r39_view`, walks vuD18, vuD18b, vuD18c.
- **D13, whose check is done changed when pens were deleted.** The states of a task were dealt over the pens that are left. They are dealt once over the pens the pigs had at first (`bvAll`, `bvState`) and stay with the pig. **The card of A7 said "To do", the task counted her as checked**: a sow with piglets who needs a look is to be checked everywhere, in the card, the count and the box under the pointer. Walks vuD13, vuD13b; vg53 counts 42 checked now, not 44.
- **D19, after Edit layout a click on the first sow of a lane opened the lane.** The letters kept the large touch edge of Edit layout (`fmlb`) after Done. It comes and goes with Edit layout. Walk vuD19.
- **D16, a turned room lost its lane letters** when the sign of a pen that needs a look stood on one of them. In Farm view the row of letters steps out along the lanes, away from the pens, to the first place without a sign or a door (`vwRowAside`). Walk vuD16.
- **D14, "Click to keep this open"** in the box of a health tag promised what a click does not do. The line is gone. **D15, Edit layout while Select was on** opened in the plan view, and Select came back after Done. Selecting, picking pens for a device and "Show pens" end when Edit layout opens (`ovPickEnd`). Walk vuD15.
- **L9, a batch that is open and the arrow in the bar.** The card stayed, the colours on the map went and the chat said Farm view. The batch stays open in all three; its X shuts it where one is by then, and Esc and the back arrow of the card go to the sow it was opened from (`bvAt`, `closeBatch`). Edit layout shuts it: after Done its card was there again without its colours. **A boar was called "Sow, P3"** in the box under the pointer. **The chat said "Farm view" in a zone or a section**: it says the name in the bar (`ctxTitle`). A room without pigs of the batch had a label with only the little house when the place was tight. Walk vuL9.

## Round 39: bars

- **D27, a second finger took over what the first one dragged.** Only the first finger of a drag counts; every further one is ignored from its press to its lifting, for a room, a zone, a section, a lane, a wall, a door, a device, a path and its dots, the pens of a lane and the parts of a pen (`h.fdown`, `h.fmove`, `h.fup`). Two fingers on the map zoom it when nothing is in the hand yet: what the first one had only touched is let go and neither moved, picked nor opened. A part of a pen that was taken with a tap stays in the hand while two fingers zoom, and is put down when a single finger is lifted. Walks uD27, uD27b, uD27c, with `flow/cases/touch_hand.cjs`.
- **D28, the list of pen types and of parts did not scroll under a finger.** A swipe up or down scrolls it, a drag to the side takes the pen (`flSwipe`, and `touch-action: pan-y` on the rows). Walk uD28.
- **D20, with a menu open the first click on a button was lost.** The press that shut the menu drew the bar anew under the pointer, so the click had no button. The menu goes at the press and the bar is drawn after the click (`ovPress`); so do the menus of Edit layout. Walk vuD20.
- **D24, two names for one farm.** Farm view, Edit layout and the farm's card all use `farmNm`: the name that was given, else that of the farm that is shown. Walk uD24.
- **D23, "lane Z" listed lanes of other letters.** A single letter has to be the name of the lane, room, pen or section itself, or a word of its own in it (`fdSearch`). "room z", "pen z", "camera z" the same. Walk vuD23, test r39_bars.
- **D11, a room with a very long name had no tag in Farm view.** The short forms of the tag cut a name of more than 14 letters with dots, but for a number at its end; pointed at, the whole name stands there. Walk vuD11.
- **D12, the red sign under the amber ones.** The red one lies on top, and stands on a pen whose sign can be seen. Walk vuD12.
- **Beside D12, the names of Gestation 3 and the Sick room looked swapped in Edit layout.** Two names that came to stand on each other's rooms are laid once more when the names round them have their places (`nameLayout`). Walk uD12, test r39_bars.
- **L12, a blue ring of the browser stayed round a room's name after Esc in a drag.** It is only there for one who goes from name to name with Tab. Walk uL12.
- **L16, the view stood elsewhere after a quick Undo of copies.** Not a fault of the page: walk qv6 read where the name lay while the map still flew back, and clicked 15 px beside it on the ground, which leaves the zone. It now waits until the map stands still. Undo 0 to 1200 ms after Duplicate room, also with the computer four times slower: the room stands where it stood.
- **L22, two lines at once in Farm view.** Not there: the message stands 12 px above the bar for picking pens, also "Layout saved, Keep editing" after Done and Select. The rule `line-over` of `audit.cjs` counted the bar as a second line; it now speaks only when one lies on the other. Walk vuL22.
- **3D, Plan, Pigs, Devices and Select** tell a screen reader which of them is on, More view and the name of the place whether their menu is open. Walk vuL22.
- **`audit.cjs`, rule `undo-msg`,** compared words, and spoke of messages that are right ("4 rooms added", Undo "Duplicate Nursery 1"). It now goes by the number of the step: the action that showed the message must have made a step, and that step must still be the one Undo takes back. The same words said once more for the next step are a new message. `audit_self.cjs` tries all three.
- **`audit.cjs`, rule `no-name`,** is left as it is. Zoomed in until one zone fills the window its name is out of sight, and the bar at the top says only "Your farm" or the farm's name, not where one is.

## Round 39: devs

- **L17, L21, a device served pens that are gone.** Only some ways of taking pens away told the devices. It is done at the one place where a layout is changed now (`applyOpsRaw`: `awayIn` before, `awayOut` after every step), so `pens` lists only pens that are there. What a lane that is still there has no pens for at the moment is remembered in `away` and served again when the pens are back; a lane that is deleted takes it along. Tested over 400 random steps (`r39_devs`), walk uL17. L21 itself was the walk v2: it emptied the room by writing into the layout and left the devices; it takes them out too.
- **L10, L18, the main door on the far wall: marks of devices that could not be seen or clicked.** A mark without a free place near by was left out, or stayed under a dot, a tick or another mark. It takes the nearest place now where it can still be read and clicked: along its lane or wall, a step into the walkway, then round about, over pens last, never more than 96 px from its device (`dvSettle`, `dvYield`, `dvWays`). In a full room every device has its mark (Nursery 2 with 17 devices: three had none). Two more causes: a mark first drawn in Farm view was measured 30 px wide and not 44 (`L.w`), so the marks of a room one had just opened lay on each other; and a tick or + over the home of a mark counted as a card, which hid the mark (`pans`). Ticks and + keep clear of the dots of all lanes, and stand beside the lane when there is no place along it. Walk uL10; the "covered-mark" lines of the checker are gone.
- **D22, L6, one name for a device.** Farm view and Search said Climate, Fan, Ammonia, and two fans of a room read the same. The name comes from the engine (`devices[].name`): the full name, with a number where a room has two of a kind, in the order they were put up. It is the same on the map, in the card, in Devices, on the page, in Search, in what Undo says and in the line of the chat ("Looking at feed line 3 · Gestation 2": it named only the room while a device was open, `ctxTitle`). The tiles stand in the order of the numbers; the feed lines of Gestation 2 in the sample are put up from A to D. A short word still finds a device, "fan 2" too. Two sensors for temperature: Temp 1, Humidity 1. Walks uD22, uL6.
- **D17, a moving floor one adds had nothing to press.** Every floor has Auto and Manual, Run once now, Pick pens and Run the lane, and each keeps its own (`devSet`). Walk uD17.
- **D35, the lanes in the card of a device stood as they were made.** By letter, A to Z, then AA (`E.byLetter`), also in the tag while dragging, in "Serves A1–A4, B1" and in the tiles. Walk uD35.
- **L5, Add device in a room without pens.** The kinds that go along pens are grey and say "Needs pens in a lane". Walk uL5.
- **M2, a sensor outside its room.** Where a lane was deleted, a sensor that hung over it stood outside. It hangs 30 cm inside the wall now, and at its old place when the room is as large again (`backIn` in `devicesOf`; the layout keeps the place it had). It came to that because a room that is held at its size was let go by an Undo, or by Escape during a drag: the next lane one deleted made it 5 m narrower. Undo, Redo and Escape hold it again now (`F.based` in `flAfterDoc`). **M1** is L17, **M8** is L10. Walk uM2.
- Brought up to date: walk v2 (see L21), f22, f22b, f22c, h_view4_a, h_viewdev3_place, p02, p03g, vg50 and tB60 (the new names), p21 (it clicks a little beside the middle of a pen in a room with 17 devices), test `r37_view` (a place further off is taken when there is no other). The checker takes a camera's picture in its card for one card with it, and looks at where a device is drawn.

## Round 40: farm

- **F1, two grounds lay on each other in a strip of 3 m** after Group into zone (or into section) at the edge of a zone. The rooms stay where they stand; each of the two grounds now ends half way between the rooms that face each other, so that they touch (`meets` on the grouped one, `meetAt` in the engine). Moved elsewhere, a zone has its full ground again. Walk xF1, test r40_farm.
- **F3, copies of several rooms pushed the rooms on their right aside without a word.** The message names them. It was worse than that: a room beside them that began 30 cm before the copies was not counted in the row, and the copy of Gestation 1 came to stand on Gestation 3 and the Sick room. Every room that begins at the copies' place moves over now (`opDuplicate`). Walk xF3.
- **F4, a drawn path ran through a room** that was turned or grew onto it where no way leads round. The path ends before that room and goes on behind it (`pathParts`), and the message says "No path past Feed room", or "No path to Feed room" when its door has lost its way as well. The few steps from a door back to its path need the whole width of a path now: through a gap of 75 cm none is laid, and that is said. Undo brings the path back. Walk xF4, test r40_farm.
- **F5, the line of a path.** It speaks of dots only when one can be seen, speaks of the rooms when none is, and says "Drag a dot to move that end of the path" for a short one, which need not end at a door. The question "Delete 2 rooms?" is gone in Edit layout: rooms picked on the map are deleted at once with Undo in the message, as a zone, a section and an open room always were. Walk xF5, test r29 (its words) and r40_farm.
- **F6, three dots on each other** after a corner was pulled in by a metre. Dots of corners nearer than 30 px stand a little apart, as long as none is in the hand (`flShapeDots`); each drags its own corner. Walk xF6.
- **F7, "The walls can't be moved to fit its pens"** in a room with a slanted corner or wall. The walls go out along the walls beside them, a cut corner gets smaller, and is whole when nothing is left of it (`fitLine`). Rooms with straight walls come out as before. Walk xF7, test r40_farm.
- **F8, zoomed in until one zone or section fills the window** its name was gone. It stands at the edge of the map now, a zone's at the bottom, a section's at the top, clear of the bars and of the names of rooms, in Edit layout and in Farm view (`nmGrounds`). Walk xF8.
- **F9, a room with a very long name took the names of the rooms round it.** Where a room would have none, names of more than 20 letters are cut with dots, as in the bar (`nameLayout`, `nameCut`); pointed at or picked they are whole. Walk xF9, test r40_farm.
- **F13, Esc on a held dot of a zone:** the arrow at the top went on saying "Undo Change the size of ..." until something else was done. Walk xF13.
## Round 40: room
- **R1, the letters of the lanes.** At the size a room opens with they covered the walkway by the door from side to side, so it could not be clicked. Where the walkway is narrower than two letters the row stands past the door wall now, off the wall so that this can be dragged, and the letters on both sides of a door make way for its arrow (`dvAside`, `past` and `gates`). A lane that begins beyond the edge of the map, under a bar or under a card has its letter where the lane comes into sight; before there was none. The name of a space across the room looks for a place beside the space, in the room, before it goes over the wall. The dot that only shows because the pointer is over a wall (`data-hv`) moves no letter, name or mark. The number of a small pen steps aside along its own lane first (`flPenAside`). Walk xR1, count in uLetters.
- **R2, the same pen type let go on a lane that has it: not there.** Along the room and across it the same happens: a second group behind a walkway, as decided in round 13 ("Adding the same pens again starts a second group past a walkway"). Nothing changed.
- **R3, a walkway across is dragged along its lanes.** Picked, it goes with the pointer pen by pen, in all lanes it runs through at once, one step of Undo, and never past the first or last pen of the shortest lane (`flXwMove`, op `move_gap`). All pens keep their numbers, and so do the devices on them. Between two kinds of pens it stays. Walk xR3, tests r40_room.
- **R4, the strip beside lane C in the Sick room: repaired in round 39** (walk uFree).
- **R7, the pens of a treatment in Farm view.** The names of its pens go first: each looks for a place beside the warning signs, letters and marks, and is not left out for them (`tkNudge`, `vwRank`). Walk xR7.
- **R8, the main door moved while a wall was dragged.** In a room with four walls each door keeps its distance to its corner, and is back when the wall is back. In a reshaped room a door that a lane had pushed aside, or that no longer fitted on the wall, was saved at the place it was pushed to: after in and out it stood at the other end of the wall. It is held at the place it was given (`newLine`). Tests r40_room.
- **R15, the mark of the Climate controller under "Drag to the last pen it watches": not there.** Those words are the name of the dot at the last pen of a camera. Each of the 14 devices of Gestation 2 was dragged and taken back with the checker on, in 3D and in Plan: no mark lies under a dot, a line or a card. Nothing changed.
- **R16, each kind of device once.** All kinds were added, dragged, pulled by a dot, deleted and brought back by Undo in Gestation 2 and Nursery 2, in 3D and in Plan: nothing wrong was found. Nothing changed.
## Round 40: pens

- **P1, Swap left and right put parts 4 to 7 cm too near a gate.** The swapped pen was not the mirror image of the pen: drinkers filled their wall from the same end, the nipple of a crate stayed on the same hand, and each gate took the usual hinge of its new wall. What has no left or right in its name now keeps which way round it is (`opt.rev`, for drinkers and for a station she walks straight through), and hinges change sides. In 6000 random pens every part stands where its mirror image does. Swapped twice, nothing has changed, and a pen that is the same both ways is still not offered the swap. Walk xP1, test r40_pens.
- **P2, a creep box in a very narrow or short pen stood over the wall.** It is never wider or longer than the pen inside its walls, in every shape and also when its own size is typed (6336 pens: 404 stood out, now none). Walk xP2.
- **P3, + and - on the stalls let the lying area drift off its wall.** Presses on one number, one after the other, count from the pen as it was before the first of them (`flEdRun`): as many - as + give that very pen back, also for rows, places, drinkers and sizes. Each press is still a step of Undo, and any other change begins a new run. Walk xP3.
- **P4, a station with its way out "Straight on"** has its feeder on the other side after Swap. Another way out after that is the ordinary one. Walk xP4.
- **P5, a trembling hand** no longer makes the pen or a part flip between two steps: the hand is followed a third of a step behind (`flEdLag`), for the dots and the parts. Walk xP5.
- **P6, P7, `monkey.cjs`** compares the document and the open pen, not the words, before it calls a control dead, and has a mode `pen` (`MODE=pen`, `PEN=<id>` for one pen of the list). It stays in the pen editor and checks: nothing through a wall, no part come to stand in another, the card agrees with the picture, one action is one step, all steps undone give the pen as it was opened. `pened.cjs` has `start`, which opens a pen of the list Start from.
- **Found with random steps (some 90,000 without a screen, and mode `pen`).** The card of a low hole in a wall gave its place as if the hole were as wide as a gate (up to 30 cm off); of several water troughs in a row it gave the near edge of one in the middle; a feed trough out on the floor was drawn 2 m or 3 m long at most while its card and the room it took said another length. All three say now what is drawn. An inner wall on a raised floor was let through the drinker and the feeder that stand up there.
- **Mode `pen` so far:** seeds 1 to 6, 40 to 63 actions each, no fault of its own; seed 2 was cut off by the time limit before its last check. Its rules have not been tried on a pen that is broken on purpose. Without a screen, about one swap in 24,000 steps still brings two parts 4 cm closer (a feeding station beside free drinkers).

## Round 41: ways

- **E13, Delete corner narrowed the whole room, or left a slanted wall.** A notch is filled and a part that stands out is taken away, whichever of its own corners is deleted: the result with the fewest corners is taken, then the one that changes the area least, and never one with less than half of the room (`dropCorner`). The main door keeps its wall. Walks yE13, yE13b, test r41_ways.
- **E14, a drawn path lost a leg that was not touched when a room was turned, and was not as drawn when the room was turned back.** The new leg to the door is laid so that the bends that were drawn stay (`pathRoundLegs`). Every further move is worked out from the way the person drew it and not from the last move (`led` on the path, see layout.schema.md): quarter turns no longer wind the path round the room, turned back it is exactly as drawn, and a room put on a path and taken away again leaves it as drawn. What was changed by hand since is the drawing. Walk yE14, test r41_ways.
- **E15, a piece of a suggested path led to nothing** after a front wall was pulled out. When the drawn paths moved over with the wall, the suggested ones are laid to them again, in the same step (`flEdgePull`). Walk yE15.
- **E8, names of copies lay on each other after Duplicate room.** Where the whole names do not fit they show their numbers, and where these do not fit either, every other one. Walk yE8.
- **E10, "Make this like another room" made a step when nothing changed.** The size a room is held at and devices that stay no longer count as a difference (`like_room`): it says "is already the same", without Undo. Walk yE10, test r41_ways.
- **E32, "Make other rooms like this" did not say what stays in them.** The message names it: "their ammonia sensors stay". Done a second time it says "are already the same as" and makes no step. Walk yE32.
- **E34, Undo or Redo of a change made elsewhere showed nothing.** With a room, zone or section open in which that step changes nothing, one goes up to the farm, where the change is seen (`restoreDoc`, `flHere`, `flMadeHere`). A change of the open room is undone in it as before. Walks yE34, yE34b.
- **E35, Done said nothing when a step had been undone before it.** The layout is compared with the one Edit layout was opened with (`histIn`): changed, it says so; the same, it says nothing. Redo is kept in both cases. Walk yE35.
- **E16, Suggest paths laid a path along the edge of a wide one.** Two ways side by side are 30 cm apart at least, or the second is not laid (`flow.net.js`). Walk yE16, test r41_ways.
- **E17, Leads to had nothing ticked after a door with a chosen path was dragged to another wall.** The chosen path counts only while it reaches the door; else the door shows where it leads now. Back at its path it leads there again (`doorTo`). Walk yE17, test r41_ways.
- **Left from round 40: a room that came to lie on a whole path** left it lying under the room, with the message "A path has two points at least". Where no way leads round, the path goes, "The path under Gestation 1 is gone" is said, and Undo brings it back. Walk yUnder, test r41_ways.
- **A window of 1280 x 720:** the long lines of E32, 14 copies of a room, a double click on Delete corner and Done. Walk ySmall.
- **Walk uEnds** stops at "door dragged" in this build and in the one before: in the open room Gestation 2, with a path at its main door, the name "Main door" is not shown, and the walk takes hold of it. Not changed.
- **Not repaired.** In a room with a corner cut off by more than half, Delete corner still narrows the room instead of filling the corner. Gestation 3 of the sample farm gets no suggested path, because its door faces the wall of the Sick room. An undone change too small to be seen on the farm (a device of another room) still shows nothing there.
## Round 41: lanes

- **E20, E21, walkways too narrow for a door.** In a room with a set size a lane that was added squeezed the walkways between the lanes to 60 cm and less, while the strips along the side walls kept a width nobody had typed. Those strips give way first now, as soon as a walkway between lanes would get under 80 cm (`aisle.kept`, `DOOR_PASS` in `fit_walkways`). A strip that somebody typed stays. Walk yE20.
- **E18, a space held a letter nobody sees.** A lane that is only a space has a name of its own on the map, but kept its letter: "B is already used". It gives the letter to the lane that asks for it, and new lanes take the next letter that is free to see (`freeUp`, `nextLetter`). Lanes in line and the pens a device serves go along with the letter. Walk yE18.
- **E19, "Walkway, then E8 on"** counted a space as a pen. It names the number the pens will have, for every lane that holds a space. Walk yE19.
- **E22, E23, double click on Delete.** The second press fell on the map behind the closed card and left the room, or on the list of pen types and put 50 pens back. One place for all (`flow.keys.js`): after a press on a button that says Delete or Remove, a second press at the same place within 0.65 s does nothing. Walks yE22 and yE23: lane, pens, one pen, device, door, walkway, space, room, section, zone, path.
- **E25, a walkway across went with the pens behind it.** It stays between the pens before and after it now; between two walkways one is left, the one through all lanes first; behind the last pens there is none (`set_run`). Besides: the same deletion gave another room size after an Undo, because the size the room is held at was taken anew from the larger room. A size the room was held at before goes on (`flBases`). Walk yE25.
- **E7, a lane without its letter** beside a dot of the walls: the letter had found its place with the others and was then hidden for touching the edge one can touch, not the dot that is seen. Walk yE7.
- **E26, E31, a pen's number off its pen.** Number A1 stood 64 to 68 px away, under a lane letter or outside the wall: one step away from a dot and one from a letter were added up. A number stays inside the walls and within 40 px of its own pen, else it is left out (`flPenLost`). Besides: F1 of a lane across by the door was not shown, because it stood 5 px from its letter where a new label needs 6. Walk yE26.
- **E36, the lane letters of a turned room in Farm view** stepped 100 px out, past the door's name and nearer to other lanes. The row steps 50 px at most, in rather than out (`vwRowAside`). Walk yE36.
- `audit.cjs`: the rule for the numbers of a lane does not look while its letter is being typed.
## Round 41: things

- **E33, a sensor or another device clicked on the back or the left wall was not put there, and nothing showed where it would hang.** Every kind that hangs on a wall takes a click on any wall (`flOnWall`), and the dashed ring stands where the device will hang (`deviceSpotAt`), on the floor and on all four walls, in 3D and in Plan. Walk yE33.
- **E24, letters and door names were gone after the large picture of a pen type closed.** The picture lies over the map for a moment only and no longer counts as a card that names have to leave (`data-noreserve`). Walk yE24.
- **E28, a row of pens by the door pushed all lanes back although there was free floor by the door.** It goes onto that floor and the lanes stay where they are (`place_lane`, `ends[].apart`); pens deeper than the floor push them by what is missing only, and when the row is deleted the lanes stay too. **E29:** a room with a set size offers the same place. Walk yE28, tests r41_things.
- **E30, the name of a picked space stood far from it, or outside the room.** It takes the nearest free place round the space, inside the walls, before it goes elsewhere (`dvAside`, `ring`). Walk yE30.
- **E27, a pen that is a group of its own could not be made a space.** Its card has "Put a space here", as a pen picked out of a group has. The space is as large as the pen was, and its name can be typed at once. Walk yE27.
- **Twin crate.** The trough and the nipple are reckoned with at both sows, not only at the first one (`flEdTwin`). A click on the second trough picks the feeder (it opened Walls). Its kinds and sizes are those that are drawn: 46 cm, not 240. Walk yPenNum, tests r41_things.
- **Heights in the pen editor.** The height of an inner wall was checked when it was typed, but on straw everything was reckoned 2.4 cm too low, a fence 4 cm too high, and a fence on a raised floor as if it stood on the ground: now as drawn (`flEdLines`). The height of all walls, typed for the pen, was not checked at all: inner walls and fences go up with it and went through a drinker. It stops where there is room and says so (`flEdWallSet`). Walk yPenNum, tests r41_things.
- **Numbers on the card that were not those of the drawing.** A drinker that stepped aside gives the place where it is drawn. Several drop feeders hang spread over the whole wall, so there is no one place to type. A two-sided trough gives the width of both sides, as the two-sided hopper does. A trough with dividers is as long as its places, and as long as it was typed. Walk yPenNum, tests r41_things.
- **Gestation 2 in Plan with the main door on the far wall.** The marks of the fan and the climate controller that hang there stepped onto the first pens, as the lane letters stood too near that wall. The letters stand clear of what hangs on their wall now, and the marks stay at their place (`dvAside`, `clear`); the name of the door finds its place just beyond the letters (`nmDoor`). Walk yFarDoor.
- **Sick room, a pen type let go on the + behind lane A** went into lane C: the + stands on a strip of 15 cm, and the edge drawn round lane C reached over it. Only the floor of a lane across counts as that lane, so the + behind A and B adds to A and B and the room grows (`flTargetAt`, `own`). Walk ySick.
## Round 41: farm

- **E2, a zone with a size of its own and a room in it could not be moved.** Its room moved and its ground stayed, or the room was left outside. `move_zone` now moves the ground, the sections and the rooms in one piece, and looks for a free place for all of them together. Walk yE2, test r41_farm.
- **E37, the cursor was lost when a card was drawn anew.** A new name saved with Tab or a click into the next field drew the card again, so the next Backspace deleted the section. The field (or the button, for one who goes by Tab) keeps the cursor in the cards of a section, a zone, the farm, a room, a lane, a space, a door, a device and a path (`keyCur`, `keyPut`). Backspace or Delete right after a field was left with Tab never deletes a thing on the map. Walk yE37.
- **E1, an empty zone took in no room that was dragged on to it or covered by its dot.** Its ground counts like any other. The pull at a dot and the rooms it takes in are one step of Undo, not two. A room put down there broke the page off when any neighbour still knew its place from before another room was made wider (`zonesAside` asked for a room that is not there): it does not now. Walk yE1, test r41_farm.
- **E9, "Put it back as it was" left the neighbours where they had been pushed.** They come back with the room, if their places are still free. Walk yE9, test r41_farm.
- **E11, several rooms held at once were never told where they would land.** The line under the hand says "Let go to put them here", or which room is in the way. Rooms that are held along are not in the way of each other. Walk yE11.
- **E12, the short name of a room ("Room 3") stayed after the room went to another section, or its section got another name.** The name is written anew whenever the section round the room is another one, in Edit and in Farm view. Walk yE12.
- **E3, silos stood on the ground of an empty zone.** They keep off it. Walk yE3.
- **E4, a new room, or rooms of a deleted section, could get a name that another room has already.** The next free number is taken. Walk yE4, test r41_farm.
- **E5, "zone Zone 3".** Messages put the word for a thing before its name only if the name does not begin with it (`kindName`). Test r41_farm.
- **Left from round 40, a room clicked out at the edge lay up to 2 m on the ground of its old zone.** The ground now ends half way between that room and the nearest one that stays, for a section too. The zone remembers it in `meets` as `room:` and the id (`plcMeet`), until the room moves or is taken in again. Walk yF1, test r41_farm.

## Round 42: fuzz

`node flow/tools/fuzz.mjs <from seed> <to seed> [steps]` opens the page without a browser (`flow/tools/headless.mjs`: no pictures, a clock moved by hand), does chains of random actions with it on the sample farm, an empty farm and the farms, plans and rooms in `flow/cases`, and checks after every action what must hold. A chain that breaks a rule is made as short as it goes and printed; `--play '<start>' '<actions>'` does it again (`DOC=1` prints what changed in the layout, `DRAW=1` draws too). Neither file is in the built page. 60 fixed chains run with the unit tests (`tests/r42_fuzz_seeds.test.mjs`), and each repair below has its shortest chain in `tests/r42_fuzz.test.mjs`.

- **In View the main door could be dragged to another wall**, by its tag or by the door itself, and the layout was changed. View changes nothing now (`doorDown`). Walk zfuzz_view.
- **Zones lay on each other when one lost its last room**: its last section dragged into another zone, or its last room deleted. The empty ground goes to a free place beside them (`dropPatch`, `opBare`). Walk zfuzz_see.
- **A copy of a room landed on the room beside it** when the two touched, or when a third room stood between. Everything in the way moves on now (`copy_room`).
- **Pens lay on each other in a lane across the back** when the main door turns the lanes round: it was laid out behind the lanes as they stood before the turn, and in a room whose lanes run from the right on the wrong side (`roomGeom`).
- **A dragged lane or walkway left the paths and the ground of the zone where they were**, so a suggested path ran through the room. They follow in the same step (`flLay0`, `flLay1`).
- **A path dragged onto a room it cannot go round ran through it.** It stays as it was (`pathPress`). Walk zfuzz_see.
- **A path drawn out and back over itself kept a leg there and back.** The way back is left out; a ring stays whole (`pathFinish`).
- **Rooms made way and nothing was said**: for a corner or a wall that was pulled, a walkway or a lane that was dragged, a copied lane and a copied room. The sentence is the one the other changes have, "Farrowing 3 to 5 moved over to make room".
- **A step of Undo that did nothing**: a pull that ends where it began, and a lane dragged against the wall it stands at, which also wrote down another place for the main door (`checkpoint`, `flLaneDown`).
- **A room put beside one of no zone** was answered with "Farrowing 2 is in  now · Farrowing 2 is now in Pig wing". It says "Farrowing 2 stands beside Feed room now" (`seatDrop`).
- **Add path did nothing while a room or a zone was in the hand.** It puts that down and starts the path (`pathAct`). Walk zfuzz_tools.
- **A corner could be pulled in until the room was 20 cm wide**, with a door wider than its wall. 60 cm is the least, as for a wall (`dragCorner`).
- **Two doors on each other near a corner**: a door that gets narrower for the one beside it was still kept as far from the corner as a wide one. It stands where it was put (`readDoors`).
- **A corridor made much wider took the end of a drawn path off its door**, when that door lay on the edge of the corridor. An end at a door stays there (`pathHallSet`).
- **A path so wide that it lay over a room ran through that room when it was made narrower.** It keeps its middle then, not its edge (`pathWidthKeep`).
- **A click on a room while a path was drawn left a few steps to its wall and back in the path, or a leg into the room.** They go when the path is finished, unless a door is there (`pathFinish`).
- **The main door that steps aside for a lane landed on another door**, when the only walkway left had one. It stands beside that one now, both narrower where they must be (`doorAside`).
- **A second lane without pens was put 300 m beside the first one**, far outside the room, when the walkway along the right wall had a width of its own. It stands at the usual walkway now (`fit_walkways`).
- **Two doors in one wall lay on each other when the room was made like a much smaller one.** Doors past the end of a wall that got shorter stand side by side there (`readDoors`); what is written down stays, so they go back when the room grows again.
## Round 42: yard

- **F33, a room that was turned brought a zone back onto the ground of its own zone.** What had moved over comes back only to ground that is free; when what comes back would make two grounds lie on each other the turn is done again without bringing anything back (`bringBack`, `putBack`, `zonesLie`). The rooms of a zone that is pushed always go along with it. A quarter turn that only moves a whole other zone stays a quarter turn (`flTurnBy`). Walk zF33, tests r42_yard (random chains of turns, moves and deletions in the engine: no two grounds on each other).
- **F34, a press on Done threw away what was typed and refused.** Such a press is answered with the reason and one stays; the next one goes on. So for Done, Back, Undo and Redo, in a room, on the farm, in a zone and a section (`flRefused`), and for Done in the pen editor when a number could not be as it was typed. Walks zF34, zF34p.
- **F27, the drawn road was not the road of the paths.** The road along the front is as long as the paths take it to be, the drive steps aside when a zone in front gets its first room, and Undo gives the old one back (`siteRoad`). No lamp stands on a zone. Besides: a farm that was emptied and got a new zone threw an error and had no grounds. Walk zF27.
- **F12, the words of a button in the message bar were cut.** The text gives way, the buttons keep their width, in every bottom line (`gdSpot`). Walk zF12.
- **F28, the + at the end of lane A was not there** when a row stood across the back. At the end of a lane it may stand nearer to a pen number rather than go. Walk zF28. Besides: the + by the door, on free floor, is as strong as the others in a room that grows, for a lane and for a space. Walk zPlus.
- **F25, a dot of the zone lay on a room's name.** The names go round the dots (`nmRooms`). Walk zF25.
- **F4, a lane's letter lay on its first pen after a turn** though there was free ground behind the wall: it goes further out first (`dvAside`). Walk zF4.
- **F32, the line of a space that shares its lane** says that dragging changes the order. Walk zF32.
- **The name "Main door" missing in an open room.** Names and device marks that were written on the farm, as after an Undo there, had no edge to touch, and the name lay on a lane's letter and went. They get it when the room is opened (`L.edgy`). Walks zDoor, uEnds.
- **Enter, then Backspace, deleted the section, the zone or the room whose card was open.** The first Backspace or Delete after a field was left by Enter does nothing, as after Tab (`keyOut`). Walk zBack.
- **Delete corner in an L that is cut in deep** fills the corner; before, it took the narrow part away when that was the smaller change. **A row by the door is deleted:** lanes that were taken 2 m or more away from it stay where they are. **"Continue Wash"** says "Walkway, then the pens", not a letter that the new lane under it has as well. Tests r42_yard, walk yE19.
## Round 42: pick

- **F18, Select and picking pens for the lamps stayed on after one had left the room.** Up one level, a section or the farm end them, and the map is in 3D again when it was that before. Another room ends the picking for a device; Select goes on there with nothing picked (`ovLeave`). Walk zF18.
- **F19, Select and Pick pens could be on together, and Cancel ended only one of them.** Starting the one ends the other and takes the picked pens along, those that the device serves (`ovAct`: `pick`, `select`, `showpens`). An open task lets go of both. A pen of an open task, and a lane by its letter, are picked like any other. Walk zF19.
- **F22, one click beside a pen threw away all that was picked.** A click on the floor, a wall or the ground does nothing while pens are picked. Esc, the right button, another room and a level above still let go of them, and then a line says "26 pens no longer picked" with Undo, which brings back the room, the Plan, the pens and the settings of the lamps (`ovLost`, `ovPickBack`). Cancel is meant and says nothing, and one pen is no loss. Walk zF22.
- **Seen beside F22, "Pick pens, nothing picked yet" over a farm or section without pens.** Going up ends Select. Select pressed on the farm says "open a room first".
- **F20, what a camera sees lay under the high pen floors of the Sick room, Gestation 3 and Quarantine 1.** The green area lies on the floors, also while they rise (`camLay`); the pole stays on the ground. Walk zF20.
- **F21, a scale over empty pens said "0 kg a pig on average".** The tile and the card say "No pigs". Walk zF21, test r42_pick.
- **F23, F24 and the point left from round 41: a turned farm or room ran out of the window, and Plan after a turn came up zoomed in, with the top cut off.** A picture that was only turned counts as not moved (`viewStill`): each turn frames it anew in the free part of the window (`viewSpin`, `viewTurn`), Plan and 3D show the whole of it, and there and back is the same picture, also after the chat or the window changed its size. A picture that was moved or zoomed turns round the middle of what is seen. Walk zF23 (VW, VH, CHAT, EDIT and LV for other windows and levels).
- **A card that opened in a turned room spun the room back.** The place stays turned while a card opens and closes, and through Select and Cancel. Devices in a room moves the room beside its card, as Pigs does with the farm. Walk zturn.
- **An open camera outlived its card.** Its picture lay under the card of a pen or of Pigs and stayed after Esc, and after Edit layout there was a card of a camera without a picture. The camera goes with its card, and another room starts with its own list of devices (`vlSync`, `ovLeave`). Walk zpairs.
- **Pens that were picked were lost without a word in Edit layout.** When nothing was changed there, the same line with Undo comes after Done. Pick pens pressed again keeps what is picked. Walk zpairs.
- **Plan was no plan while a task was open.** It is seen from above, with Select too. Walk zpairs.
- **A device's mark on the map did nothing in Farm view but take the mark off.** It opens the page of the device, as its tile does. Walk zF19.
## Round 42: look

- **F13, a click on a pen number in Farm view opened the pen beside it, or nothing.** 14 of 571 numbers and signs were wrong. The number under the pointer is asked before the empty margin of a warning sign. The number of a pen with a warning stands beside the sign, no longer under it. After a flight of the camera the same numbers show, wherever it came from. Walk zF13, test r42_look.
- **F16, Farm view still moved the layout: the main door could be dragged along the wall.** Nothing in Farm view changes the layout now. The sign of the door shows no hand and says only "Main door" to a screen reader. A drag that begins on that sign or on a lane letter slides the map. Walks zF16, zTwice.
- **F31 and F30, drawn pens, short lanes and pens with a warning had no number.** They come before the numbers of long lanes when there is no room for all. Walk zF30, test r42_look.
- **F29, rooms F1 to F6 in no section were called 1 to 6 when seen from far.** They keep letter and number. The bare number is used only where the name would not fit at all. Walk zF29.
- **F17, the mark of a camera stayed on the map with nothing behind it.** A click on it closes the picture and its card. Walk zF17.
- **F35, a double click on Done pressed Select, which came to lie under the pointer.** The second press does nothing, and the same goes for Edit layout. Walk zF35, test r42_look.
- **F3, in Edit layout the number of the pen under the pointer stood by the next pen when marks of devices were near.** It is put beside its own pen first. Walk zF3.
- **F14, the name of the main door went missing when the map was turned, and F15, the mark of an open camera lay on numbers.** They step aside. So does the mark of a lamp that lay half under a warning sign. Walks zF14, zF17.
- **A slow double click on a room or a letter in a room opened a pen as well.** The map had moved, and the second click fell on what lay there then. It does nothing now. While pens are picked every click counts. Walk zTwice, test r42_look.
- **The box over a pen was too narrow for "Move into Farrowing Room 4".** The words go on in a second line, and the green tag stays in the box. Walk zTip.
## Round 42: pen

- **F1, a name written with an input method for Chinese came out doubled ("ddadaodao").** The page was drawn anew while the letters were still being put together. It waits now until the word stands, in every field of the editor. A name typed in one go is one step of Undo, Esc drops what was typed and leaves the card open, spaces alone are no name, and digits typed wide count as digits. Esc in the name of a new pen type drops what was typed as well. Walks zF1, zF1b.
- **F2, marks of HTML in the name of a part broke its card.** Names go through `esc` on the card, on the button to delete and in the lists. An area is called by its name on its own card, as other things are. Walk zF2.
- **F9, a dot of the pen lay on a drinker.** `flEdDrawn` gives the boxes of what is really drawn, each drinker by itself, and the four dots and the dot of the slats look for a place clear of them. A dot that is being pulled does not jump. Two pens built as a pair: the second one is counted as the mirror of the first, so the dots are clear of both gates. The name written on an area or a thing does not cover a dot either. Walks zF9, zF9b, zF9c, test r42_pen.
- **F10, the card counted more drinkers than were drawn.** Drinkers spread along a wall of their own are drawn as close as they come. A row that does not fit is not taken: the line says how many there is room for, and one more no longer sends the row to another wall. A row that comes to the head of a crate is the one drinker of that crate, and the line says so. The places of a trough with dividers are counted on the length it is drawn with. A row that a new gate leaves no room for goes to another wall, not before the gate. Walk zF10, test r42_pen.
- **F6, Turn did nothing on the parts of a single stall.** The trough and the water in it have one place, so there is no Turn and no line that asks to drag them; a nipple goes from the head to the left, to the right and back. The trough let go where it was makes no step. Water is drawn in the trough only when the water runs into it. Walks zF6, zF9b, test r42_pen.
- **F26, Start from gave the pig numbers of the catalogue and not those of the farm.** It takes the number the farm has in pens of that kind, in the list and in the pen that opens. A pen type of the farm that is the ready-made one, in name and size, is listed once. Walk zF26.
- **F5, Turn on a lamp that hangs free, and − or + at the end of its range, did nothing.** The lamp has no Turn; − and + are grey at the lowest and the highest number and make no step. The same for whatever looks alike after a quarter turn: a square thing or area, a round feeder, one drop feeder or swinging nipple that stands free. Turn, Undo, a move and Turn again did nothing, because the turn taken back was still counted. A square area with bays turns its bays. Walks zF5, zF5b, test r42_pen.
- **Besides, a pen with two crates (Twin crate) listed a creep box that could be moved, turned and deleted without any change, and a lamp or a mat put in its corner was listed but not drawn.** The creep box belongs to the two crates and has its switch on their card; a lamp or a mat stands where it is let go. Two crates have no Turn. Walk zF5b, test r42_pen.
- **F7, a feeder pulled longer past a wall slid away with its other end.** The end that is not pulled stays; the pulled one stops at the wall. "The feeder would stand on the feeder" says "another feeder". Walk zF7.
- **F8, a pen made narrower pushed its gate behind the stalls without a word.** The line says "The gate is behind the stalls now" (or the crate, the creep box), once. Walk zF8.
- **F11, Undo closed the card that was open.** It stays, for a part as well as for the floor and the walls, and Cancel goes back no further than what is left after Undo. Walk zF11, test r42_pen.
- **Left from round 41.** A place typed where there is no room says "No room for it there" and makes no step. Several drop feeders on one wall hang over the whole of it, so the line says "Drag it to another wall". Walk zDrops.

## Round 42: after the merge
What the older walks and the random tester found when the repairs of rounds 41 and 42 stood together.
- **A click in the opening of a second door picked the wall.** The place was asked from the function that looks for a FREE place and steps aside from other doors. It is asked from the wall itself now (`flDoorUnder`). Walk tA18.
- **A click on the letter of a lane while a sensor or a space was put down ended the step**: the letters stand past the wall by the door since round 40. The click counts as one on the floor where the lane begins (`dvLetterFloor`). Walk tA39.
- **A room made wider and then longer: lane B went to the far wall, 4 m on.** The strip along the right wall was forgotten when the size changed, but not in `aisle.kept`, and came back from there. Test r42_main, walk uC12.
- **An empty lane in a small room with walls of its own was 10.9 m long** and counted as ground of the room; made like another room it came to stand on its neighbours. It ends at the wall (test r42_main).
- "its heat lamps stays" is "its heat lamps stay". The line "26 pens no longer picked" goes when picking begins anew: it stood on the letters of the lanes (walk p03g).
## Round 43: rules

`flow/tools/rules.mjs` (new) holds general rules that `flow/tools/fuzz.mjs` asks after every action: there and back gives the same farm, two ways to do one job give the same farm, a button that is not grey does something, words name only what is there, the number that stands in a field makes no step, Done and "Put it back as it was" say what is true, and (`RELOAD=1`) the farm loaded anew behaves as the one that was drawn. `FOC=card|view|plc|np|ed` keeps a chain in one place, `COVER=<file>` counts controls and engine operations. The headless page now gives the names on the map the place they are drawn at; before, a click on any lane after a drag took lane A.

- **What a farmer did not touch moved.** In a room whose walls were pulled in or out, a space, a pen or only another name for a lane worked out all walkways anew: lanes jumped by up to 7 m. Now nothing moves when what is there still fits, and else only as far as it has to (`fit_walkways` with `was`, `flSizeKeeps`).
- **Walkways squeezed by a space or a lane** stayed narrow after it was deleted. They are as wide as before again.
- **Wider then longer** gave other walkways than longer then wider. Both give the same room.
- **"Put it back as it was"** left lane A facing the other way, and could put the room on the ground of the zone beside it when its own zone had moved over since. It gives the room as it was, in its zone (`room_back`).
- **Two doors on the back wall** stood on each other once the room was fitted to its pens. They stand side by side (`readDoors`).
- **A door through to the next room**, added and deleted, left the main door of that room fixed. It still steps aside by itself (`storeDoor`).
- **Undo or Redo of something that does not show in the open room** seemed to do nothing. The farm is shown, where one sees it (`restoreDoc`, `flHere`).
- **The pencil did nothing while a room or a section was in the hand.** It ends that step and opens the card (`plcOpen`).
- **"Start lane A on the other side"** stood there without a lane A. It names the first lane there is.
- **The distance of a door to the corner** was shown to 10 cm, so 9.55 m read 9.6, and a change below 5 cm was dropped without a word. It is shown and taken to the centimetre.
- Tests: `r43_rules.test.mjs`; walk `wRules`. The section test in `r42_fuzz.test.mjs` pulls the name from where it is drawn now.
## Round 43: old

- **A room whose lanes have no pens yet said "Drag the lane to move it" or "Drag the door", and a click on the dashed strip did nothing.** The line says "Click the lane to put pens in it", and a click on the strip opens the list of pens, for lanes across too (`flEmptyAt`). Walk wEmptyLane, test r43_old.
- **A1, a suggested path out of a narrow gap lay on a wall.** Inside the gap it was as narrow as the gap; past the end of the shorter room it was 1.2 m wide again, with the longer room still beside it. It stays narrow until that room ends (`squeeze` in flow.net.js). On 199 random farms with gaps of 60 cm to 1.5 m none lies more than 5 cm on a wall where a gap ends; where a way crosses at the end of a gap up to 25 cm is left, see the last point. Walk wNarrow, test r43_old.
- **A2, Add space by the door of a very narrow room took hold of the door and ended the step.** While something is being added, a door that is there is not what is pressed. Marks of devices on pens when the main door comes to their wall: gone since round 41 (walk yFarDoor).
- **A3, the pen editor.** 24,000 random swaps: every part stands where its mirror image does (one crate 1.4 cm off). The twin crate and the heights are right since round 41. Found on the way: one more drinker in a pen 80 cm deep gave the drinkers a place that is no number, and they were gone (`flEdAside`).
- **A5, a room made like another one.** The words are right for one, two and more rooms. A second device of a kind the other room has only once was taken down without a word when it had no code; it is said now ("1 device was taken down"). Walk wLikeLess, test r43_old.
- **A6, fewer pens sent a neighbour further off.** When a room gets smaller its neighbours are laid anew from their first places; one that had been reached by the last step only went on by all the room had grown. None goes further off than it stood just before now, rooms and zones (`noFurther`). Walk wStepBack, test r43_old.
- **A7, corners nobody had tried.** A quarter turn that pushes another zone, Delete corner in a deep L, a row by the door deleted after a lane was dragged 0.9 m away from it (walk wCorners; 2 m and more only in test r42_yard), a lane in each arm of an L (walk wFarm2), the main door and its name in farrowing, nursery and quarantine rooms, in 3D and Plan, in 1440 x 900 and 1280 x 720.
- **B, three farms from nothing** (walks wFarm1, wFarm2, wFarm3; tests r9_farm and r9_merge leave the new `wide` out of their comparison with the old derivation). Besides the empty lane above: **a lane across could not be put at the end of an L that is narrower there**, nor behind the lanes of a room with a set size where the + in line with a lane took the place. The choice at that + has "New lane C across" then; the empty lane lies inside the walls (`ends[].wide`), and "up to 6 fit" and "Fill the gap" count with that width. **A short lane across, put behind all lanes, jumped to a place beside the longest lane when it got its pens**; it stays where it was put (`ends[].past`).
- **Left.** The fixed farm name at the top left of the app is in `Main.dc.html`, which is not built from here (A4). A suggested path that crosses the end of a gap can still lie up to 25 cm on the corner of a room.
## Round 43: eyes

- **The checker now sees what stands on the wrong thing.** `tools/audit.cjs` asks the page itself where each pen, lane, door and space lies on the screen: a number or a letter off its own pen, a name that is missing though there is room, two names on each other, a dot on a name, a click that finds another pen or room, a text at the edge of its button, a line in three rows, a list that is only a slit. `tools/audit_self.cjs` makes each fault on purpose and finds it.
- **A sweep that needs no luck.** `tools/eyes.cjs` opens every room of a farm in Farm view and Edit layout, in 3D and in Plan, and can point at and click everything in it. `tools/planfarms.cjs` turns the 157 plans of real rooms into 14 farms, turned four ways, with devices. The monkey can use these farms too (`PLAN=n`).
- **In Edit layout a pen number that made way for the mark of a device stood on the next pen (B2 on B5), outside the wall, or on a very large pen of another lane.** It stays on its own pen or goes into the walkway beside it. Walk wNumber.
- **Lanes had no letter where the letters nearly touched, and every second lane had none in a room with nine lanes.** They stand closer, then fan out, before one of them goes. A letter no longer stands on the pens of another lane, where a row across the room is shorter than the lane beside it or lanes begin behind a row by the door. Walk wLetter.
- **A space had no name when the name was wider than the space.** It goes on in a second row, or ends in dots. Walk wSpaceName.
- **The main door had no name at the edge of the picture and between the letters of the lanes.** It comes in from the edge, also in Farm view, and keeps as far from the letters as the last check wants. Walk wDoorName.
- **In Farm view the number of a pen with a warning stepped onto the next pen (C4 on D4).** Places on or nearer to another pen come last. Walk wSignNumber.
- **A number jumped 76 px when the pointer came, where a mark lies on the pen.** It keeps the place it has. Walk wStay.
## Round 43: text

- **1, two sections could have the same short code.** A code that another section of the same zone has is refused: "FAR is already the code of Farrowing. Give this one another code", and the field shows its own code again. New sections and copies get a free code. Codes typed wide (ＦＡＲ) or small count as the same. Names of zones, sections, rooms and pen types, lane letters and codes of devices were refused already. Walk wNames, test r43_text.
- **2 and 3, every number field had its own way to read a number and to say no.** `numOf` in flow.ui.js reads them all: digits typed wide, a decimal comma, "12 m", "120cm", spaces. A number that can not be is refused with one reason in the unit of the field ("At most 1.5 m", "At least 0.4 m"), the old number comes back and there is no step. Nothing typed keeps the old number without a word. A place of 0 in the pen editor is against the wall, as near as the thing goes. A width of 9999 in the pen editor no longer becomes 60 m, a zero no longer becomes the smallest size. An odd number for pens that stand in pairs is rounded, and the line says why. Walks wNumbers, wNumbersPen, test r43_text.
- **4, another kind of drinker set the number back to 1.** The number stays, as far as there is room; if there is less the line says "There is room for 2 here". Walk wNumbersPen, test r43_text.
- **5, the last kind under "Lives here" did nothing when it was pressed.** The line says "Pick another kind first". Walk wNumbersPen.
- **6, "Section Section 5 deleted".** The word is left out when the name begins with it, in messages and in the names of steps (`kindName`). A room that comes into a section where another one is called the same on the map gets the next free name and the line says "Room 3 is Room 5 now, Farrowing has a Room 3 already". Undo gives back name and section in one step. A section that comes into a zone where its name or its code is taken gets a free one in the same way. Farrowing Room 3 and Room 3 count as the same in Farrowing (`nameTwin`). Seen from far, a room keeps its whole short name where the number alone would stand for two rooms. Walk wNames, test r43_text.
- **7, a double click on a button of a card did two things.** Duplicate lane made two lanes, Add pens put in a pen nobody had chosen, Turn the pens around and Start on the other side went there and back, the second press on Turn only the rows turned the room, the second press on Back left the room. A second press within half a second on the same spot does nothing now, on every card in Edit layout and in the pen editor. Plus, minus, Turn and Turn the room count each press. Walk wTwice.
- **8, the main door jumped into the corner and became 85 cm wide when a lane was added to a full room.** `fit_walkways` had closed the walkways along the walls although the pens did not fit either way. It leaves them as they were now, so the door has its place. "Make the room … wide" gives the walkways their old width back too and says the size with them. The number A1 outside the room after a feed line was dragged is gone since round 42 (yE26). Walk wDoorFull, test r43_text.
## Round 43: view

- **1, Plan with one pen open was seen at a slant (Gestation 2, B30: 57°).** The frame for one pen or one pig stays from above in Plan (`presetFor`). Walk wPlanpen.
- **5, a room that was turned by hand came back 8 to 25 % nearer after Plan and 3D.** The camera from before is kept with the size of the free map, and when nothing was moved in Plan it is taken as it was (`turn3`). Walk wPlanpen.
- **2, pens that were picked were let go by Edit layout.** After Done those that are still there are picked again, under the number they have now (`penFirst`, `ovPicksOn`). Done in another place: "Layout saved ... 2 pens no longer picked" with Undo and Keep editing in one line. Walk wPicks, test r43_view. `zpairs` asked for the old line and is brought up to date.
- **3, a task was open and then Select: the letters and most numbers stayed hidden.** While pens are picked all of the room is shown, and the pens of the task keep their number first. Walk wTasksel.
- **4, a neighbour that was only partly in the picture had no name.** Its name stands in the middle of the part that is seen, never on the open room and never on a card (`vwBeside`). Walk wBeside.
- **6, the name of a store opened a card and its floor did nothing.** The floor of a space with a lane to itself opens the same card, with the hand over it (`vwSpaceLane`). A space between pens has no card, by its name as by its floor. Walk wSpaces.
- **7, tiles of Devices and rows of Pigs could not be reached with Tab, and each Enter threw the focus back to the start.** They are buttons for the keyboard now, Enter and Space do what a click does, and the focus stays on what was pressed. Walk wKeys.
- **8, "Climate controller 1" took three lines, and the mark of an open device kept clicks from the pen under it.** Two of them are "Climate 1" and "Climate 2" on their tiles; the mark lets the click through while its own page is open. Walk wSpaces, test r43_view.
- **9, rooms without a name on the farm.** Seen whole, a room by the edge of the map or beside a zone's name could be without one: names are kept on the map and look for a place anywhere on their own room. Zoomed out, rooms of one name in a row go by their numbers after the first (Nur 1, 2, 3), which gives most of them a name. One that still has no place shows it when it is pointed at. Walk wRoomNames.
- **Seen on other farms: "Gestation hall with a very long name 2026" was called "2026" on the map.** The bare number is used only when a zone or section says what it counts. Walk wSpaces.
- **Seen on other farms: a lane with several spaces and no pen said "0 pens, No pigs here, No water or feed line".** Its card says "Spaces, no pens", as the card of one space does.
- Looked through as a person: the farm with odd shapes (L room, turned rooms, 400 pens, 1 pen, spaces only, long names, no section, no zone), in 3D and Plan, 1440x900 with and without the chat. The other farms were only looked at from above, for the names. 1280x720 is not done.

## Round 43: after the merge

The repairs of round 43 were made by five hands and put together. All 560 walks and 852 tests were run on the result, a random hand went over it (`flow/tools/fuzz.mjs`, 800 chains of 25 steps), and the owner looked at it. What came out:

- **The way out had no end that made sense** (the owner, 29 December: "we shouldn't allow for such max zoom, there is no purpose for this; for really big farms we would need to adjust accordingly"). One could go out to 700 m on every farm, where the farm was a patch in the grass and the names stood beside each other's rooms. The end is one step after Fit now, measured on the farm itself (`maxDist`, 1.42 times the way from Fit to the ground, `groundDist`), so a big farm is seen from further off than a small one. The same from inside a room, in Plan, with the wheel, with two fingers and while a path is drawn past the edge; an empty farm has ground around it to put rooms on; in the pen editor it is measured on the pen. At the end the button is grey (`zoomEnds`). Walk wZoom, test r17.
- **A door dragged by its name moved about a metre too little, or not at all.** The name stands beside the door since the names were given their own places, and the door jumped to the pointer. It keeps the distance it was taken at now (`flDoorSpot`, `sh`). Walk tL3.
- **A trough could stand through the side of a twin crate.** The check took the crate without the bows of its sides. A pen with a twin crate is at least 2.98 m wide now. The two crates and the box between them are one part: a click on any of them picks it. Walk wTwin, test r17.
- **A lane put against the far wall did not stand there.** Its walkway takes the free floor (`fit_walkways`, `edge`), and the preview shows what the click does (`flTakes`). Walks f12, g12_21, tA20, h_lanes3_dup.
- **A click on the name of a room beside the open one did nothing while a lane was open in Farm view, and with the search card open a lane's letter and a room's name did nothing.** Walks f22, p02b.
- **A refused size in the pen editor ended the run of sizes** (parts cut to a small pen did not get their size back afterwards), and what was said about it stayed after Undo. Walks tB17, uD5.
- **A drop that was refused left a step in which nothing happens.** The rooms were put back with their words in another order, which counted as a change (`plcKeep`). Found by the random hand.
- **The number of a pen with a warning could stand at a pen of the next lane** (B17 at lane C, zoomed out one step), pushed there by the signs. It stands nearer to its own lane than to any other, or waits for the pointer (`vwSignNo`).
- **The list of pen types stayed open for a lane that Undo had taken away.** The marks of the chart of the moving floor had no names for a screen reader.

Walks brought up to date because the rule had changed on purpose: a number that is too high is refused with the highest that fits (tA25, tB2, yPenNum), pens picked for a device are picked again after Edit layout (vuD15), and a room made like another one says what was taken down, or else what stays, not both (yE32, ySmall).

## Round 44: room

- **4a7, copies of a room stood on other rooms or far behind the row.** A copy stays where it was put, in line with the room it was made of or on its corridor, and what stands there moves on along the row (`makePlace`). Several rooms duplicated at once are one step, so the ground of their zone grows once. A room put down where nothing is free within 40 m goes past everything that stands there, never onto it (`freeShift`). The whole grid of copies was run on nine farms, 19,600 cases, with none on another room; a part of it is a unit test. Walk wCopies.
- **4a10, a half turn broke a shared doorway.** While the two rooms stand wall to wall there, the doorway stays where the other room has it: the room that was turned, dragged along the wall, resized or made like another gets the opening in the wall that stands there now, and its old door goes (`keepDoorways`). A main door slides along its own wall and never goes. When the rooms come apart both doors lead outside and it is said: "Nursery 1 and Nursery 2 no longer share a doorway". The same when a room closes with its pens. A room put back as it was has its doorways where they were then, in both rooms; one it did not have then goes in the other room too. Walk wDoorway.
- **4a12, rooms that moved over for a part of a wall stayed away when that part was gone.** They come back with Delete corner, with a corner or a whole wall dragged back, and with Fit to the pens, as far as the room leaves them space (`otherWalls`). Make it a rectangle keeps the room as wide as the part, so there they stay. Fit to the pens after it did nothing; it takes away the strip that was only there because of the part. A corner is not deleted when the wall would then stand in another room, and that is said. The line about rooms that moved over goes when the next drag of a wall begins. Walk wPartOut.
- **4a24, a lane across by the door of a new room shut the main door.** The usual 1.9 m behind the door come with the lane, or with a space put there, and go again with it (`ends[].wall0`). In a room with a set size it is what there is, shared with the walkway behind the lane, and nothing when there is no floor for it. The same for a second door in that wall. No walkway is added when no door is in that wall. Walk wDoorRow.
- **4a5, the first lane of a small room was drawn through its wall.** In a room narrower than 3.6 m or shorter than 3.9 m it takes the floor of its walkways and is shown inside. A pen type dragged onto it is taken there. Walk wSmallRoom.
- **4a30, a lane or space that was dragged and then deleted left its strip behind.** One rule: the room stays as wide as it was when it was opened, whether the lane was ever moved or not, and the walkway along the wall is what it was before the drag (`lane.drag`). A width typed after the drag stays. Walk wLaneGone.
- Brought up to date: the test M2 in r9_merge asked that a push along the wall of a neighbour takes their doorway apart. It stays whole now, and a push past the end of that wall takes it apart. Walk uC10: the copy stands across the corridor now, so rooms make way for it and the line says which.
## Round 44: lane

Lanes, groups of pens and their dots, devices and pens: eight points of the fourth look (4a). Tests in `r44_lane`; each of them fails on the build before.

- **4a20, Fill the gap took the floor under a lane across.** The wider pens ran into the lane across, that lane was pushed on, the room got longer, and the button was offered again and again. `flFillLen` ends in front of a lane across, at the back and by the door (`flRowPast`, `flLimit`), for all who ask it: the button, another kind of pens put in the place of a group, the pens of a new lane, Make the pens narrower. A full lane across kept too few pens when they got another width (6 of 3 m became 5 of 2.9 m): its length was counted from the wrong end. The button is no longer offered for a lane across that keeps the walkways beside it (`flFillWide`). Walk wdotacross.
- **4a23, after a change that joined two groups the next group was open.** The engine says which group the pens are in now (`mergeRuns`, for `set_pen_size`, `add_run`, `set_run`, `split_run`), and `flop` picks that one. Another kind of pens is one operation (`flSwap`), so a group in pairs that joins its neighbour halfway no longer hands the change on to the group behind it. Walk wuntouched.
- **4a25, the dots of a lane across ran away from the pointer** (hand 60 px, dot 111). A lane across stands in the middle of the room and grows to both sides, then to one side once the room grows with it. One rule for every dot now: a dot goes as far as the hand that holds it. `flDotWay` tries the sizes on the way on a copy of the farm and answers which one puts the edge under the pointer; `flRowWay` asks it for the walkway, the width of the pens and more pens, and `flWalkStart` for the walkways beside a lane. `flDotLine` is the line on the page such a dot goes along. The dots of a room (pens, walkways, walls, devices) and of the pen editor were measured, in 3D and Plan, in turned rooms and rooms with a size of their own.
- **Found by that measuring.** The dot of a walkway changed to the other edge while it was held, or was gone (`flWalkEdge` keeps its edge, `flWkT` its place). A walkway of 15 cm pulled narrower became 40 cm. The dot of a wall went to another place along the wall (`flWallGrip`). The view moved while a walkway was pulled; it follows when the dot is let go. In the pen editor a trough pulled longer went to the opposite wall when its own had no more room (`flEdPullTo`): it stops there.
- **4a26, Enter in the untouched width of a walkway of 15 cm said "At least 0.4 m, or 0 for none".** A number that is still the one that stood there when the cursor came into the field asks for nothing, by Enter and by leaving it, in every card (`flInSame`). All number fields of all cards were tried. The number of rooms in Duplicate room is as it was: there Enter is the dark button. Walk wuntouched.
- **4a28, "Make the pens 2.75 m wide" meant only the last group.** In a lane with more than one group the button names the pens: "Make A4–A6 2.75 m wide", "Make pen A3 3.25 m wide" (`flFitWide`, `of`). With one group the words are as before. Walk wuntouched.
- **4a31, a camera on a whole lane said "Middle" or "Door end" in Devices.** It is told by its lane, "Lane A", as a feed line is (`vdEnd`). A camera on a part of a lane keeps its words. Walk wdevoff.
- **4a32, a pen clicked onto a device by mistake could not be clicked off.** Where no dots stand to choose the pens (other pens lie between, or it is a lane across), a click on the last pen of a row it serves takes that pen off (`dvTap`). With one row left the dots are back, and a click on a served pen does nothing, as before. Walk wdevoff.
- **4a11, "Make this like another room" a second time said "is like ... now" and asked for the name again.** It says that the room is already the same (`twPickEnd`). Walk wliketwice.
## Round 44: label

- **4a8, the message lay on Delete of the card for several rooms.** That card is 400 px wide, the message kept clear of 352. How far the card reaches in is read from the card that is there (`gdCard`), for the messages, the line at the bottom, the line while rooms are placed and while rooms are made alike. Walk wMessage, test r44_label.
- **4a9, in Plan with chat and Room details the letters stood on the first pens although there was room past the wall.** A place counted as taken when a letter touched the wide box round a wall dot; now only the dot that is seen counts (`dvAside`, `onSeen`). Walk wMakeWay.
- **4a19, a lane had no letter in Farm view because a warning sign stood there.** When no common step is free for the whole row, the letter a sign still lies on goes on along its lane by itself (`vwRowAside`). Walk wEdgeName, test r44_label.
- **4a21, a picked lane named SOW showed only SOW1.** Which numbers are left out was worked out from the lanes that are hidden too; and the last number of a small pen had no place nearer than 24 px. It takes 10 or 16 px first (`flPenAside`), and beside a + it stays when only the edge one can touch reaches it. Walk wMakeWay.
- **4a22, one small space by the door sent all letters onto the pens and the first numbers onto the floor.** Only a row by the door that is longer than half of the room holds the letters back; beside a short one they stand past the wall. A letter keeps a hand's width from the first numbers, and a number that steps aside does not take the place of another one. Walk wMakeWay.
- **4a29, the name of a narrow space took away the number of the pen beside it.** The first and the last number of a row step aside from such a name, beside their own pen, in Edit layout and in Farm view (`vwSpaceNo`); if there is no place, all is as before. Walk wMakeWay, test r44_label.
- **4a34, "Main door" was put half over the edge of the map and then left out.** Places that are not wholly on the map are no places (`noPlace`). Walk wEdgeName.
- **Counted before and after** with `flow/tools/names_sheet.cjs` (new: counts what is wrong with names, letters and numbers view by view, and compares two builds): 792 views of the sample farm, farms 1, 11 and 17 of `planfarms`, and 16 rooms with odd things in them, in 3D and Plan, with and without chat, Edit layout, Room details and Farm view. Letters on their own pens 499, now 234; first or last number missing 1154, now 986; numbers beside their pen 176, now 148; names missing 84, now 77; letters missing 11, now 12 (the name of a space by the door in one small turned room: it stood outside the room before). Where single views have more numbers beside their pen, these are numbers that were missing before (45 of 50).
- Left as it is: in Plan with chat and Room details the letters of a narrow room (the nurseries) and of a room with its door at the right still stand on the first pens, as there is no free place between the wall and the card or the line.
## Round 44: ground

- **4a1, after a zone was removed with its rooms kept, the fence and the hedge ran between them, and with both zones gone the road, fence, hedge and silos all vanished.** What stands in no zone counts as a ground of its own (`siteLoose`): the fence, the hedge and the silos go round it, and the road stays where it was. Walk wfence, test r44_ground.
- **4a2, Undo after "Remove zone, keep its rooms" flew into a close-up.** The view for Undo is noted before the farm is shown. Every other place that changes the level (`goUp`, `goScope`, `goRoom`) was read: this was the only one that did it the wrong way round. Walk wfence.
- **4a3, "Add the first room" was pushed aside by a room that lay behind the eye.** A place behind the eye landed mirrored on the map. All that is looked up on the screen goes through `eyeSees`, and a room or a path is cut off where it goes behind the eye (`pathCut`). Found on the way: a long path whose other end lay behind the eye could not be clicked where it was seen. Walk wfirst, test r44_ground.
- **4a4, the ground of a section whose last room had left lay under that room.** After every step a section or a zone that has just become empty goes to the nearest free place, whichever way it became empty: dragged, set beside another room, deleted, by its card (`plcBares`). It belongs to the same Undo. Walk wbare, test r44_ground.
- **4a13, 4a14, a path between two rooms was made wider and could not be made narrow again.** Rooms that had never moved came along, and beyond 6 m none came back or the path lay over the rooms. The path remembers which rooms made way for it, and how far (`gave`): these alone come back, dragged or typed, and no further than to where they were. A room moved by hand since then stays. A gap of up to 20 m counts, so a wide path always makes the rooms give way. A zone that stepped aside comes back too. Tried on about 400 mixed farms with random widths from 0.5 to 20 m, typed and dragged, with turned rooms, Undo and Redo; one case is left: a path beside a room's corner, made 1.8 m wide, gets a small bend that lies 0.25 m over that corner. Walk wwide, test r44_ground.
- **4a15, the rooms that made way for a path were not named.** "Farrowing Room 2 to 4 moved over to make room", with Undo. Nothing is said when they come back. Walk wwide.
- **4a16, Suggest paths said "No new paths" when it had just laid the first path to a room.** A path that brings a room its first one counts as added, however short. Test r44_ground.
- **4a17, Suggest paths, pressed again after a path was changed by hand, took the link to the road away and laid another one.** It keeps the suggested paths that still serve and adds what is missing, as the farm does by itself after a change. Test r44_ground.
- **4a18, the ground of a section or a zone stayed lit after the mouse had left it.** It goes back at once, onto the grass, the top bar or the rail. Walk wlit.
- Older walks: 51 that touch zones, sections, paths, Suggest paths and names were run and hold; none had to be changed. Seen and left: a drawn path with free ends between two rooms gets a bend at both ends when the rooms beside it make way for another path.
## Round 45: wall

- **4b27, 4b28, pulling one wall moved lanes, doors and the other walls.** A pulled wall was only a new size of the room, and the room was then laid out anew. Now that wall alone moves: lanes, main door and devices stay where they are on the farm, the walkway along the wall takes what is new. Pulled in, that walkway goes first, then the lanes go along, then the other walkways. Pulled out again all is as it was. A typed size goes to one wall, the free one (`pullWalls`, `sizeSide`). The question whether the other rooms get that size too no longer speaks of devices that did not move. Test r45_wall, walk wwall.
- **Fit to the pens after the left wall was pulled out** kept the new wall, so the rooms that had made way stayed away. The wall goes back to the pens and the rooms come back. Test r45_wall, walk wrow.
- **4b31, a zone could be put on the yard road, and paths ran to the road under it.** A zone in the hand keeps off the road, as it does off another zone. A path takes the road only where no zone and no room in no zone lies on it (`pathRoads`). Test r45_wall2, walk wzones.
- **4b8, the drive under a room in no zone.** The drive went round such rooms already (round 44); what was left were paths that ended on a piece of road under one. Same repair.
- **4b21, after Done the picture stayed on the corner that the open card had left.** Done shows the whole farm again when a card was open or nobody had moved the view. A view somebody zoomed or moved stays. Walk wzones.
- **4b22, Group into zone took the whole section although one room was picked.** The picked rooms get a section of their own first and only that one goes into the zone. Rooms in the middle of a row are refused with the line that was there already. Test r45_wall2, walk wzones.
- **4b26, a zone was deleted and nothing said that its rooms went too.** "Production Zone 1 and its 10 rooms deleted". Test r45_wall2, walk wzones.
- **4b7, with several rooms changed at once the message named only the first that made way.** One line names all of them (`asideNames`). Test r45_wall2.
- **A dot pulled away and back** left steps in Undo that changed nothing. A pull that ends with the farm as it was leaves none (`flSameAgain`). Tried on all dots of ten rooms and lanes, four ways each. Test r45_wall.
- **A room dragged away and dropped where it was** stood up to 58 cm off. Within 25 cm of its place it is back exactly there, and there is no step. Test r45_wall2.
- **A zone that was dragged could leave a path through rooms that belong to no zone** but stand beside those of another one. A path of one group of buildings keeps off them as well. Test r45_wall2.
- **"There is no clear ground" was said and something was changed all the same.** The marks of grounds that touch (`meets`) were taken off before the move was tried. A refused move leaves everything as it was. Test r45_wall2.
- **A drawn path between two rooms got bends when the path beside it was made wider.** When the rooms on both sides of it go the same way it goes with them, straight, and comes back with them (`pathsCarried`). Test r45_wall2, walk wrow.
- **Duplicate room changed from "In a row" to "Across a corridor"** when a copy was dragged 3 m sideways. Copies beside the room stay in the row until they are half a room's length to the side. Test r45_wall2, walk wrow.
- **A room turned in a row that stands wall to wall** had its main door against the wall of its neighbour. The rooms that make way leave 2.6 m before that door; turned back, all stand as they stood. Rooms with a doorway between them stay together. Test r45_wall2.
- **A door in a side wall stayed behind a lane that was put right in front of it.** It steps aside along its wall, as doors in the front wall do, and that is said. Test r45_wall2, walk wsidedoor.
- Seen and left: the yard road is still drawn under a room that is put on it. A room that is dropped against others, which make way, and is then dragged back to its first place in a second drag does not bring those rooms back (Farrowing 4 of `cases/farms/h-farm.json` onto Gestation 2 and back; `flow/tools/fuzz.mjs` finds it in the build before as well).

## Round 45: look

- **4b19, a turned view swung back at the next step.** In Edit layout every step keeps the turn, on the farm, in a zone, a section, a room, a lane, in 3D and in Plan, also when one goes into a room or back out (`rfTo`). Only Fit and the buttons for 3D and Plan put the view straight. In Farm view a step to another level still opens straight, as before. Walk wturned, test r45_look.
- **4b20, turning by dragging pushed the pen or the room under its card.** The view turns round the middle of what is seen, the free part beside the card, everywhere (`viewOrbit`). A picture nobody moved is fitted again at every step of the turn, so a room stays whole beside its card. The refit after a new pen size keeps the turn too. Walk wturned, test r45_look.
- **4b24, the card of the picked rooms opened over the rooms.** Once the hand has been still for a moment the map makes room, and only when a picked room or the name of another room lies under the card (`selRoom`). While Shift is held it waits longer, so that a quick second click finds the room where it was. Letting go of the rooms brings the picture of before back, unless the map was moved in between. Walk wpicked.
- **4b23, the note under a room's name ran under a card.** It stays beside cards and bars, and goes above the name when the line at the bottom is in the way (`nmIn`). Walk wpicked.
- **4b29, numbers of crates under the mark of a device were gone.** Where every pen of a lane shows its number, one under a mark steps aside on its own pen; before, only the first and the last pen did. The ends of the lanes get their place first. Walk wcrates.
- **4b33, 'the back wall' was said of two walls.** One function gives a wall its word (`wallWord`): the wall with the main door is the door wall wherever that door stands, the one opposite the back wall. Cards of devices and walkways, the room's details and Farm view use it. The card of a door names no wall. Test r45_look.
- **4b6, drinkers hung in the air on a side without a wall.** Each stands on a post of its own there, as out on the floor, and its card says 'Left side', not 'Left wall'. Test r45_look.
- **A lane across jumped to other free floor while it was made smaller**, 14 m nearer the door in Gestation 1. It stays behind the lanes when its pens get narrower or fewer (`ends[].past`). One that stands beside a longer lane already may still go to another such place. Test r45_look.
- **Names under the Path card.** When Exact sizes is opened the card gets longer, and the names on the map are laid out again. Walk wcardname.
- **Numbers that step aside** take a place on their own pen first, then one within 24 px, then the others. Where a mark lies right on a small pen the number still stands 25 to 35 px off (F64 in Mixed 8, C1 in Gestation stalls 10 of farm 1).
- Brought up to date: walk uD34 said E1 stood 479 px from its pen. It read the places of the farm's data through `flScr`, which turns them once more in a room that is turned round. It measures from the pens as they are drawn now.

## Round 45: view

- **4b16, the card of a sow in Compare lay on the open room and on the sow that was clicked.** The map did not know about the second card. Opening and closing her card now frames the room beside both cards, in 3D and in Plan, with the chat and without: no pen lies under a card (46 of 52 did). Every other card of Farm view was measured too: only Search covers a few pens, and it goes with the choice. Her card scrolls without a bar, as the others do. Walk wCompare.
- **4b17, Esc closed the card of the sow and Compare at once.** Her card is a step of its own, for Esc and for the right button. Seen besides: after the X on her card a click on the same sow did nothing, because her pen was still picked; it lets go of the pen now. Walk wCompare, test r45_view.
- **Found by going through every card at random, 48 chains in Farm view and 100 in Edit layout.** Select on the card of a sow that lay over a batch lost the card of the batch, while the batch stayed on: its card is there again. A pen of weaners opened over a batch lost the batch, and Esc from one pig of it ended the batch unseen: Esc goes from the pig to the pen to the batch (`under` in `gpOpen`), and the X ends both. A right click with the menu of the view open shut the menu and the card. In Edit layout Esc ended a path that was being drawn before it shut the menu that lay over it, and one Esc was lost in a room that had just been made. Walk wPenBatch, test r45_view.
- **4b14, Undo of "pens no longer picked" took the open task or batch away.** The card that stood beside the picking and is still open stays (`ovBeside`); another one goes, as before.
- **4b13, the bar said 45 pens and the message 50.** Both count the pens with somebody in them. Undo brings all 50 back.
- **4b15, a room reached by Search ended Select.** It goes on in the new room, as with a click on the name of a room. A pen, a pig or a device ends it, as before.
- **4b18, Search did not find "pen 14".** A number beside the word pen, crate or stall is the number of the pen, before or after the word, with or without a room, and written together (pen14). "pen 3" gave every pen of every room 3: it gives the pens with the number 3. "crate 14" gives the crates and "stall 14" the stalls. "row B", "lane B 14", "gestation 2 14" and "pen 14 room 2" work too.
- **4b10, the Pigs card of an empty room was a heading over an empty strip.** It says "No pigs here", the words of the other cards. All cards were opened on farms without pigs, devices, pens and rooms: this was the only empty one.
- **4b11, the Log said "Treatment started" where the card counts no treatment.** The Log says it only where the card has a day of treatment. The test compares every sentence of the Log with the card of the same pig, over all pigs of the sample farm that have a card of their own: sign, day, treatment, note, litter, tasks, breeding, moves. It found one more: "Sow off feed, day 9" of pen B12 meant day 9 of lactation, the card gave no day and the Log said today. The sample says "Sow off feed", and card and Log both say Mon 2 Nov.
- **4b25, a floor that serves C1 to C12 spoke of lane C.** Its bar says "Moving floor · C1–C12", its button "Run 12 pens" and its page "Watching 12 pens"; with many pieces the bar says how many pens. A floor that serves whole lanes keeps its words. The tiles of feed lines that share a lane say C1–C12 and C13–C50, where both said Lane C.
- Older walks changed: uD17 asks for "Watching 12 pens" on the floor of Gestation 2. p02b: in a farm with a room named Crate house 9, "crate a7" gives the pen of that room first and then the crates A7 of the other rooms, where it gave the first one alone. zF22: a lane of 26 with one empty pen gives "25 pens no longer picked", as its bar says 25. f22b: feed line 3 of Gestation 2 says C1–C12, not Lane C. vg49: the sow off feed has "Since Mon 2 Nov" on her card and in the Log.

## Round 45: pen

- **4b2, a click on a refused spot took the part out of the hand.** It stays in the hand, with the reason on the line, also when only the drop itself refuses (`flEdNo`); the next click on a free spot puts it down. Esc still lays it away. Walk wPartHand.
- **4b30, the refusal was said before anything was pointed at.** With the part just taken from the list nothing is said until the pointer has been over the pen. Walk wPartHand.
- **4b1, a name or a code that is taken went through in full-width letters and digits.** One function tells whether two names read the same (`nameKey` in the engine: width, capitals and spaces do not count). Rooms, zones, sections, lanes, devices, pen types, paths and copies of a room all ask it.
- **4b3, two rows in Add pens that read the same.** Pens with the same name, size and number of pigs say where they stand: "lane A", "lanes A, B", or the pens when both kinds are in one lane. Walk wTwoRows.
- **4b5, four quarter turns did not give the pen back.** Each turn is worked out from the pen as it was before the first one, and after the last one the pen is that pen. The same for one part turned round, and for a room turned four times, where half centimetres added up. Undo and Redo go back and forth in it. A pen that has no room for the turn still says so. Walk wRound.
- **A copy made the pen longer and deleting it did not make it shorter.** A part that is put in or copied and taken out at once leaves the pen as it was (`ed.born`). Walk wRound.
- **A wrong number (99, 21, 999, 2.5) in every field of a pen, lane, room, door, walkway, path and copy.** Nothing to repair: each one says why or takes it as centimetres.
- **Undo after two groups had joined picked the wrong one.** The group that was changed is picked again (`F.joins`).
- **A pen set back to its old size stayed a group of its own.** It takes the kind its neighbours have and is one of them again (`flTypeTwin`).
- **+ on the pigs per pen that passed the number of the pens beside it took those along.** 5, 6, 7 beside pens with 6: at 6 the two are one group, at 7 only the picked pens go on (`flApart`).
- **"The door moved to the next walkway" in a small room, for a door nobody had put anywhere.** Nothing is said, by click or by drop. A door that was moved by hand is still named.
- **A new room that had closed round its second lane or a row by the door was half as wide after that was deleted.** It has the size it began with again (`flOpens`). And whatever is put in and deleted at once, a lane, a row, a space or a group of pens, leaves the room as it was, also one with a set size (`flTakeOut`). Of lanes that are alike the picked one goes. Walk wGiveBack.
- **+ + and then - - did not give the room back after a wall had been moved.** As many pens as before the first press give the room as before it, with its walkways, doors and place (`F.np0`). Walk wGiveBack.
- **A door pulled round the corner lost the suggested path of its room**, without a word, and it came back with the next door that was added. While something is pulled the farm is kept many times; what follows the pull was compared with the last of these. It is compared with the farm before the pull (`pathLone`). Walk wDoorPath.
- **Esc while a dot of the pens was held without having moved** closed the lane and gave an error on letting go, or left two steps in which nothing changed. It lets the dot go. Two fingers on such a dot do not add a pen any more.
- **A width typed larger and then typed back left the door or the pens beside their place** (a door, a walkway, a pen, a room). Typing the number that stood there before gives the room as it was before the first one (`flTyBack`).
- **"Lane B removed" and it was still there**, when the walkway beside it was so wide (24 m) that the gap would have been over 30 m. The gap ends at 30 m, and the word is only said when the lane is gone.
- **Rows turned in a room with a set size came to lie over its neighbour, and a full row of stalls had two places that look the same.** Found by the random tester, both repaired (`turn_rows`, `flEdPartSize`).
- **Random tester:** about 6,000 chains on the pen editor, Add pens and the cards. What it reported and is meant is taught to it in `flow/tools/rules.mjs` and `fuzz.mjs`.
- Tests: `r45_pen`. Brought up to date: `pen_steps.mjs` (its stand-in page has the names function), `r44_room` (each step of the test is a step of its own, as with the mouse). Walks uD6 and uPenBreak read the reason on the line, as the refused part is still in the hand.
- Left: a room dragged through others with its zone can take one into the zone.

## Round 45: after the merge

The repairs of rounds 44 and 45 were made by eight hands and put together without a conflict. One test had to read something else: the walkway by the door is measured as it lies in the room (`r43_rules`, "a wall is pulled in, a space added and deleted"), because the room may now be back to one that stores no number for it. Two walks were out of date since round 43: p03i clicked a fixed spot of the top bar, which is wider now that the typeface is loaded, and tPenClear2 took the trough that a twin crate comes with for one that stands in its way.

- **The edge of a zone could be pulled over the yard road**, where a new zone and one that is dragged keep off it. The edge stops at the road (`yardPull`). Found by walk e2. Test r45_wall2.
- Walks brought up to date: e2 draws its zone beside the drive, not on the road. f12, p03n and qS5 press Esc once in a room that was just made, where the first Esc was lost before. g36 takes a room that stands free, since a room skips the way round in which its main door would open on a neighbour's wall, and it finds out on which side of the lane the ring stands. qS8 reads the reason on the line while the refused stall is still in the hand. tB63 and tFull press Esc once, too. p11 expects the edge to stop at the road, and tries behind the farm, where there is no road, that two zones touch. tline drags a room by its name, since a point below it can lie on the name of the next room. wMessage picks rooms by their floor where the map is too small for all names, and with the chat it drops them on other rooms, so that there is something to say.
- The tools hold no paths of one computer any more: `PW` names the folder of Playwright.

## Round 46 (30 December): loose pigs on the open floor, and the view turns to fit

Three remarks of the owner on Farm view.

**"You shouldn't put pigs in pens that are free when I click into it. The free pigs are just free."**, and then **"loose but arranged. on the open floor"**. A click on a group pen lined its pigs up, and where the pen had stalls the line-up put everyone into them: in A1 of Gestation 3 all 20 sows stood in stalls that were half empty a moment before. In such a pen it means something who is in a stall and who is not.

- **Who is in a stall, or at the feeder, stays there** as she was, lying or on her feet (`fix`, `held`, `stay` in `gpLine`). **The loose ones line up on the open floor**, side by side and all one way, never in a stall (`lineAll` on the floor without the stalls and without the ones that stay). When they do not all stand in rows there (`tight` says so: `lineAll` also has ways to put them down one by one, which is no order), everyone stays as she is. Who eats at an ordinary feeder stays there too. The place behind a free stall for feeding only (its sides end at her shoulders) is closed for the line-up as well (`shut`): two loose sows stood there with their heads to the trough, in one row with the ones that were in.
- `lineAll` knows no stalls any more. Pens with an open floor line up as before (round 33).
- Next and previous go in the order one reads the pen on the screen, the ones that need a look first. The arrow keys go to the nearest pig that way, and the same arrow again and again now comes to every one: with some in stalls and some in rows it ran round four of nineteen.
- Tags where some lie as they like: each takes the place on her back where there is room (`each` in `gpTags`), first the ones that need a look, and those are never left out: where their backs have no room, the tag stands higher on its pin.
- `stock[room][pen].inStalls` says how many are in a stall now. Without it the example makes a number up.
- Over the 31 real pens with stalls: nobody in a stall moves, no loose one ends up in one or on another, all of them stand one way.

**"When I click into a pen, reorient it so that I see more. This view would change depending on how big the room is, dynamically."** Every room opened 0.36 radians round, whatever its shape. A room 15 m wide and 36 m long filled a third of a wide map.

- **A room opens turned the way it comes out largest** (`rmYaw`, `yawFor`): as it lies on the farm, or about a quarter turn on, a little askew. It turns when it is at least 8% larger that way. With the chat closed the long rooms of the sample farm come out about 60% larger, with the chat open 10 to 20%. From above it is a quarter turn or none.
- Its front, where the lanes begin, comes to the left (or to the bottom), so that A1 to A50 is read from left to right and the lanes from top to bottom.
- **Beside a card the free part has another shape** (`rmTurn`): with the chat and a card open it is narrow and high, and a long room lying along it was a quarter smaller than before this round. The room turns to the other way when that shows it more than a fifth larger, and stays there when the card closes (`yawC`), so that it does not swing with every card. Fit puts it back to how it opens. A room that is opened while a card is open is measured beside that card. When the card closes the room is framed without it, also after Plan, a turn or the chat in between (`vdKeep` keeps the framing the card was opened with).
- **A pen does the same when it is opened** (`gpYaw`), beside its card, when it is at least 14% nearer than as the room is turned; and when the chat opens or closes. 20 of the 92 real pens turn on. The line-up with the floor round it is never framed from further off than the whole pen: 46 of the 104 nursery pens came out smaller than before this round. The pen of one sow turns in the same way, and the room is as it was when she is closed.
- **Who turned it decides who turns it back.** What somebody turned (`turnAt`) stays turned until Fit or another place, in the view (3D or Plan) where it was turned. What turned by itself turns back by itself. Edit layout takes a room over as it is turned, for Fit and from above too, and lets go of it with the room (or at Fit, where the open chat leaves so little that the farm's own way shows it a fifth larger); a room opened in Edit layout lies as on the farm, as before.
- What somebody tilted by hand stays tilted when a card opens or closes (`tiltAt`). A Plan that was dragged a little out of the vertical is still Plan (`turnIs`).
- What is pressed while the view is on its way (Devices, Pigs, the zoom buttons) is judged from where the view is going (`vdRest`, `zoomBy`). The flight was cut off, and the room stayed half turned and half out of sight.
- From above, a very long room leaves the sign of its door a place beside the letters of the lanes.
- A turn takes 0.9 s, so that one sees which way it goes; with reduced motion there is none.
- Pigs are placed for the way their room is most often seen, worked out from its shape alone (`rmLies`): they stay where they are whatever the size of the window, and after Edit layout and Done.
- Pen numbers in a row that runs across the screen stand side by side and are wider than they are high: they keep one step to the far end (A5, A10, A15 …), where they were thinned out one by one. The step is reckoned from how wide the numbers of that row are. The letter of a lane is left out when it would stand on the pigs of the pen that is open.

Found on the way and repaired, old: the pigs given one by one (`stock … who`) were replaced by made-up ones; Search opened the pen of a sow that is not drawn, but not her card; a pen too small for one pig in line lost the one it showed; the line round a sow on her belly was open on the near side (it lay under the floor); Edit layout opened from an open pen stayed as near as the pen; a lane or a device found with Search while a pen was open left the view on that pen; the line round a sow found with Search waited at her place in the row while she was still on her way. A double click on Devices left the place framed for a card that was closed again. Fit pressed in Plan in Edit layout did not give up a turn made by hand in 3D.

The number of a pen with a warning sign could lie on the sign once the pen was open (A7 in Farrowing 2): it kept the place beside the sign that it had found from further off. It looks for its place anew when the sign comes to lie there (`vwSignNo`).

In Edit layout a suggested path to a door less than 1.5 m into a gap narrower than itself lay on the walls on both sides (`inPassage`): it is as narrow as the gap from its mouth on. The walk `wNarrow` failed now and then because of it, on the versions before as well.

Three rounds of testers found 43 faults in the first versions of this and in what lay round it; their repairs are in the text above.

Tests: `r46`, walk `v3`. The walks `f22` and `zturn` asked for the very same picture after a card closes; they now ask for the room framed without the card, and for the same picture after Fit. The line-up test of `r33` leaves out pens with stalls. `V.asFarm` in `viewhands.cjs` turns a room to the farm's way for walks that need it.
