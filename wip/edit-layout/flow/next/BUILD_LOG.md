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
