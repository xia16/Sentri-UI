# Farm layout document

One JSON document is the whole farm. It is the only thing saved and the only thing an agent writes.
Units are centimetres. Nothing in it is geometry you have to work out: say what is there and how big,
`layout.engine.js` derives every rectangle, aisle, code and patch, and the 3D page only draws that.

Page: `ActLayout3JS`. Engine (pure functions, no three.js): `layout.engine.js`.
`derive(doc)` gives pens with codes and rectangles, room shells, section and zone patches, totals by use, problems.
`applyOps(doc, ops)` returns `{ doc, changes, problems }`. An op that cannot apply is skipped and explained in plain words.

## Document

    { "name": "Island Acres", "types": [], "zones": [], "sections": [], "rooms": [] }

- **type** `{ id, name, uses: [..], perPen: { use: n }, w, l }`. `w` is the pen's size along the lane, `l` across it.
  `uses` are stages only: Gestation, Farrowing, Nursery, Finishing, Gilts, Boars, Sick. A group pen lists several
  and `perPen` says how many pigs it holds for each. Totals count it under every use it allows.
- **zone** `{ id, name, code, at? }` and **section** `{ id, name, code, zone, at? }`. They carry no geometry: they hug their rooms.
  One with nothing in it is a placeholder yard where it was put: `at {x, z}` is its middle in cm (a section pad is 24 x 16 m, a zone yard 48 x 32 m). `at` is ignored once there are rooms.
- **room** `{ id, name, section, num, at, rot, doors, aLeft, aisle, outline, lanes, ends, pens, devices }`
  - `at {x, z}` where the room's footprint starts on the site. `rot` is 0, 90, 180 or 270 (the door faces south, east, north, west).
  - `doors [{ wall, offset, main }]`: any number of doors, exactly one `main`. `wall` is `front`, `right`, `back` or `left` (the room's own sides; for a drawn outline, the number of the wall, counted from corner 0).
    `offset` is cm along that wall from its first corner (front: from the left as you walk in; right: from the front corner; back: from the right; left: from the back corner). A door opening is 1.6 m.
    **The main door numbers the pens**, as the phone's pen map does: pens are counted from the end of the lanes nearest it (A1 is the first one you reach), and lane A is the lane on your left as you come in.
    A main door on a side wall counts from the nearer end, and lane A is the one nearest the door (`aLeft: false`: the farthest). The other doors are openings people and pigs use (loading, cleaning, between rooms).
    Old documents have `door { offset? }` instead: it is the main door on the front wall (default: the aisle nearest the middle). It is read as before, and rewritten as `doors` the first time a door op touches the room.
  - `aLeft` true (default): lane A is on the left as you walk in. `aisle` is a number, or `{ wall, between }`.
    Default 120. Pens that stand against the walls use `wall: 0`.
  - `outline` optional wall polygon `[[across, along], ..]` in cm, measured from the door wall's left corner. Without it the room is a rectangle fitted to its lanes.
  - `lanes [{ runs: [{ type, n }] }]`: lanes run away from the door, lettered A, B, C. A lane is one or more runs
    of one pen type each, in order from the door. Pens are numbered along the lane: A1, A2 ...
  - `ends [{ at, runs: [{ type, n }] }]` end rows: a row of pens **across** the room, side by side, at the far end
    (`at: "far"`, the default) or by the main door (`at: "door"`). An end row is a lane turned across the room: a pen type's `w`
    runs along the row, its `l` is how deep the pen stands. The row is centred across the room, which grows deeper to hold it
    (and wider, with the lanes then in the middle, when the row is wider than they are). Pens are counted from the side lane A is on.
    End rows are lettered after the lanes in list order (lanes A, B, then end row C, 1 pen: C1). Several rows at one end stack away from the lanes.
  - `pens [{ type, polygon }]` optional pens of any shape, polygon `[[across, along], ..]`. The page draws them and keeps them
    (a document that came with them), but nothing in it creates them any more: use an end row. One that stands at the far
    end of one lane carries on that lane's numbers; any other gets the next free letter.

## Ops

`set_farm` `add_pen_type` `set_pen_type` `add_zone` `add_section` `add_room` `set_room` `set_lanes` `add_end_row` `set_end_row` `remove_end_row` `add_door` `move_door` `remove_door` `set_main_door` `set_outline`
`draw_pen` (reads and writes drawn pens for imported documents; the page no longer offers it) `move_room` `move_zone` `move_section` `copy_room` `rename` `group` `ungroup` `remove` `auto_layout`

- `add_room { name, section, at {x,z} | near { room, side, gap } , door, aisle, lanes, ends, outline, pens }`; `at: "auto"` waits for `auto_layout`. `door { wall: "south", offset }` here is the old way: it turns the room so its main door faces that side of the site.
- `add_zone { name, at? }` and `add_section { name, zone, at? }`: `at` is where an empty one stands.
- `add_door { room, wall, offset? }` puts another door on a wall (the middle, or the nearest free spot). `move_door { room, door, wall?, offset? }` slides a door (`door` is its place in the room's list, or `"main"`), round corners onto another wall.
  `remove_door { room, door }` (never the main door: make another main first). `set_main_door { room, door }` renumbers the pens from that door. Two doors never stand within 2 m of each other on a wall.
- `add_end_row { room, at, type, n }` (or `runs`) puts a row of pens across the room. `set_end_row { room, end, runs?, at? }` changes one (`end` is its place in the room's list: 0 is the first, lettered after the last lane). `remove_end_row { room, end }` takes one away; the letters after it move up. `remove { room, pen: "C3" }` takes a pen out of an end row like a lane's.
- `add_device { room, kind, pens | wall, offset | u, v }` puts a device in a room (a capability preview: nothing reads from it yet). A kind serves the **room** (climate, fan: on a wall), a **spot** (temp, nh3: hung anywhere, described as near the closest pen) or **pens** (feeder, water, heat, camera, floor, scale: `pens: ["A1", ...]`). A pens device has no position of its own: derive gives it a floor `route` ({ segs: [[u1, v1, u2, v2], ...], u, v } in cm) that runs from the cross aisle by the door up the aisles beside its lanes, with a stub to each pen, never through a pen; the marker stands beside the middle of its pens. `set_device_pens { room, device, pens }` changes them. Any device may carry `code` (the code on its label that binds it to the real device) and `model`: `add_device` takes them, `set_device { room, device, code, model }` changes them (an empty value removes it). A room kind hangs anywhere too, not only on a wall. An old `{ pen }` reads as one pen. `move_device { room, device, ... }` and `remove_device { room, device }` take the device's `id`. In the app a lane is called a Lane and an end row a Row (the ops keep the old names).
- `move_zone { zone, dx, dz }` and `move_section { section, dx, dz, zone? }` move everything inside by cm. `zone` on a section puts it into that zone (`""`: no zone); its codes follow. Rooms and patches never overlap: a move that would land on one goes on to the nearest clear spot and the change says how far.
- `copy_room { room, times, side, gap }` numbers the names (Farrowing 2, 3 ...). Rooms never overlap: one that would is moved to the nearest free spot and the change says so.
- `remove` takes one of: `room`/`rooms`, `section`, `zone`, `{ room, lane }`, `{ room, lane, run }`, `{ room, end }`, `{ room, pen: "C5" }`, `{ room, corner }`, `{ type, replaceWith }`.
- `group { rooms, as: "section", name }` or `{ sections, as: "zone", name }`.

## Rows: corridors, facing, one pen that differs, pillars (17 Dec)

- A lane may carry `gap` (the corridor in front of it, from the lane before it; 0 = back to back; missing = the room's `aisle.between`), `name` (1 to 3 letters; other lanes keep their letters by place), `flip` (turn the lane), `pattern` (`same` or `mirror-pairs`), `gapKind` (`feed`, `dung` or `handling`, a label only) and `pens: { "<number>": { flip?, w?, gap? } }` for one pen that differs. End rows take `flip`, `pattern` and `pens` too.
- By default a lane's pens face its wider corridor. Pens line up on that front (the trough side), so a lane is as deep as its deepest pen and no pen reaches a corridor.
- `room.pillars [{ u, v, s? }]` in the room's own frame (cm across, cm away from the door wall), `s` the side (default 40). Lane pens in a pillar's way move along past it.
- Ops: `add_lane { room, after|before, runs, gap?, name? }` (with `after`, back to back by default); `set_lane { room, lane, name?, gap?, flip?, pattern?, gapKind? }` (`lane` is its place or its name; a rename moves device pen codes); `set_pen { room, pen: "C6", type?, flip?, w?, gap? }` (`type` splits the run round that pen; `gap` is a cross alley before it); `add_pillar { room, u, v, size? }`, `set_pillar { room, pillar, u?, v?, size? }`, `remove_pillar { room, pillar }`; `set_room_size { room, w, l }` (it writes a rectangle `outline` that stays put when lanes come or go; `w: null` lets the room fit its pens again).
- A device that serves pens draws its line in the corridor the troughs face, a drop to each trough; a turned pen branches to the corridor behind its lane. With no corridor (under 40 cm) in front of the troughs no drop is drawn and the lane panel says so.

## One example

    [ { "op": "add_pen_type", "id": "crate", "name": "Farrowing crate", "uses": ["Farrowing"], "per": 1, "w": 180, "l": 260 },
      { "op": "add_zone", "name": "Island Acres" },
      { "op": "add_section", "name": "Farrowing house", "code": "FAR", "zone": "Island Acres" },
      { "op": "add_room", "name": "Farrowing 1", "section": "Farrowing house", "at": { "x": 0, "z": 0 }, "door": { "wall": "south" },
        "aisle": { "wall": 0, "between": 222 }, "lanes": [ { "runs": [ { "type": "crate", "n": 20 } ] }, { "runs": [ { "type": "crate", "n": 20 } ] } ] },
      { "op": "copy_room", "room": "Farrowing 1", "times": 10, "side": "east", "gap": 0 } ]

The group-gestation barn is two lanes of ten group pens and an end row of 24 stalls (`add_end_row`), which makes the plan's 53.85 m. Four real farms built this way are in `farms/<id>.ops.json` (what the agent sends) and `farms/<id>.json` (the result).

## Edit layout, joined flow (new fields and ops)

Old documents load unchanged. All of this is optional.

Room: `base {w, l}` keeps an auto-sized room at least that size (a new empty room is 900 x 2400 cm). A room sized by hand (`set_room_size`, an `outline`) never grows; pens past a wall are `outside` and `fit_room {room}` makes the outline long enough.

Lane: `runs: []` is a lane waiting for pens (nominal 240 cm deep, 1800 cm long). `inline {of, gap}` stands in the same column straight on after lane `of`, `gap` cm further on (default 120). `cont {gap}` means "carry on this lane": the next run starts a new segment after a walkway of `gap` cm. Lane names are pinned when lanes are added, so letters never shift.

Run: `gap` cm of floor before the run. A gap of 40 cm or more (`WALK`) is a walkway: the run starts a new segment and does not merge with the run before it. `pattern`: `same` (default) or `mirror-pairs`, per run (a lane's `pattern` still works).

Ops (all through `applyOps`, results carry `info`):
- `place_lane {room, beside, side:'left'|'right' | inline, gap?, continue? | end, name?}` info `{lane, name}`; with `continue` info `{lane, name, cont:true}`.
- `add_run {room, lane, type, n, at?, gap?}` `at` is the index to insert before (default: the end). info `{lane, name, run, n, first}`.
- `set_run {room, lane, run, n?, gap?, pattern?, type?}`; `n: 0` removes the run. `remove_run {room, lane, run}`.
- `remove_lane {room, lane}` takes a lane out with its pens (the others keep their letters). `set_cont {room, lane, gap}` changes the walkway of a lane that was told to carry on and has no pens after it yet.
- `move_lane {room, lane, by}` moves a lane sideways by `by` cm (the corridors on both sides give and take; clamped at 0).
- `move_run {room, lane, run, to}` puts a run at place `to` of its lane (0 is first). A gap stays with its place; runs of one type that meet join. info `{lane, name, run}` (where the run is now).
- `push: true` on an op that makes an open room grow (and on `set_room_size` with `clear`): the rooms in the way move over by as much as it grew on that side, and the rooms beyond them too, so the gaps stay. Refused, with nothing moved, when a moved room would stand on another. Without it a room still never grows into another.
- `fit_room {room}` grows a hand-sized rectangle to hold every pen.
- `add_pen_type` also keeps `preset`, `mine`, `hidden`, `spec` (the pen editor's model, used in part B).

## Edit layout, joined flow, part B (pen editor)
A pen type may keep its parts, so the editor can open it again:
- `parts`: `[{ kind, at, pos?, turn?, n?, opt? }]`. `kind` is one of `feeder drinker lamp mat box gate stalls crate` (engine export `PART_KINDS`; where each may sit is `PART_AT`). Feeder, drinker, gate and stalls snap to a wall (`front back left right`; feeder, drinker and stalls also `middle`); lamp, mat and box to a corner (`fl fr bl br`: front or back, left or right); crate to `left center right`. `pos` is 0..100 along the wall. `turn` is 0, 45, 90, 180 or 270. `n` (1..40) is the number of stalls in a bank. `opt` carries the model's own options (feeder type, lamp shared, and so on).
- `base`: the preset the type started from (picks the pen kind: stall, farrow or group). Old types without `parts` or `base` keep working; their parts are read from the preset.
- `from`: the id of the type this one was copied from. `hidden: true` types are edited copies that belong to a run; the tray never lists them. `mine: true` types are the farm's own and are listed under "Your pen types".
- A heat spot is one spot: lamp, mat and box all share one `at`. A box replaces the lamp and the mat.
- Round 9: `wallH` (cm, 30..250) is the pen's wall height; for a stall pen it is the stall's height. Missing = the preset's.
- Round 9: `pair: true` makes a pair type: two pens built together, the second the mirror of the first, so the wall between them carries the shared parts (a two-sided feeder or drinker on pen 1's right wall). A run of a pair type mirrors its pens in pairs from its first pen (the run's `pattern` does not apply); a lane adds and takes them two at a time. Pens are still counted one by one (12 pens = A1..A12).
- Round 9: part sizes live in `opt` (cm): `w`, `l`, `h`. Stalls: each stall's width, length, height. Crate: width, length, height. Feeder: trough length along its wall (`l`), width out from it (`w`), height (`h`); a dry hopper `l` and `h`. Drinker: drinking height `h`. Lamp: hanging height `h`. Mat: `w`, `l`. Box: `bw`, `bl` and height `h`. Gate: `w`, `h`. Missing = the model's own; the model holds each to what fits the pen.

Ops:
- `add_pen_type` and `set_pen_type` accept `base`, `parts`, `hidden`, `mine`. Parts are checked; a bad part gives a plain message and nothing changes.
- `copy_pen_type { type, id?, name?, hidden?, w?, l?, uses?, perPen?, parts? }` makes an edited copy. The original never changes. A hidden copy may share the name of the original; a kept copy needs a name no visible type has. Result `info { type, name }`.
- `split_run { room, lane, run, at, n = 1, type }` cuts a run into before / middle / after and gives the middle `n` pens the `type`. Pens keep their numbers. Mirrored runs keep their parity through `phase` (run field, 0 or 1). Result `info { lane, name, run, n, first }`. Refused: pens not in that run; the type is already that one.
- Runs that carry a `pattern` also carry `phase`; runs join again only when the phase fits.

## Doors that know their other side, rooms side by side, paths you draw (round 9)

Old documents load unchanged: none of this is needed.

Door: `{ wall, offset, main, id?, to? }`.
- `id` names the door inside its room (`d1`, `d2` ...). A door gets one the first time it is linked to a door of another room.
- `to` says what is on its other side:
  - `{ kind: 'room', id: 'r2', door: 'd2' }`: a doorway into another room. That room keeps its own door entry with its own role (it may be its main door) and says the same back: `{ kind: 'room', id: 'r1', door: 'd1' }`.
  - `{ kind: 'path', id: 'p3' }`: it opens onto a path.
  - `{ kind: 'out' }`: the outside (the yard). No `to`: nothing recorded; it reads as the outside.
  - `auto: true` marks a doorway the engine filled in by itself. A link the farmer chose has no `auto` and is kept while it can still be true (the other door is still across the wall, the path still exists).
- Doorways fill themselves in after every op that moves, makes or takes away rooms, doors or paths: two doors on touching walls (outside faces within 40 cm, facing each other, middles within 80 cm along the wall) become one doorway, both sides written; a link that no longer holds is taken off.
- A door with nothing recorded opens onto the path that reaches it (within 1 m, or half the path's width and 40 cm), else the outside. That is worked out when it is asked (`doorTo`), not written, so drawing or dragging a path rewrites no room, and an old room without a list of doors keeps its door where its pens put it.
- A doorway moves and goes as one. `move_door` on either side slides the other side with it (along the same wall only; it stops where either wall ends). `remove_door` takes both sides out, and is refused when the other side is its room's main door (make another door its main door first). `add_door` on a wall that stands against another room's wall adds the other side too. A copy of a room (`copy_room`) starts with no links. A removed room's links come off its neighbours' doors.
- Nothing in animal records changes: this is layout data only.

Rooms side by side: two rooms may touch, wall against wall. In Edit layout a room is moved by pressing and holding it, then dragging; within 1.5 m of another room it snaps against it and slides along so a door of each lines up (within 3 m), or else their ends line up (within 1.5 m).

Path: `{ id, pts: [[x, z], ...], w?, auto? }`. `w` is its width in cm (default 120, 60 to 600).

Ops:
- `set_path { id, pts?, by?: { x, z }, w? }` reshapes a path (`pts`), moves all its points (`by`, cm) or sets its width (`w: null` gives back 1.2 m). A suggested path that is changed becomes the farmer's own (`auto` goes).
- `add_path` also takes `w`.
- `set_door_to { room, door, to }` is the farmer's choice. `to` is `{ kind: 'room', room, door }` (that room's door, by its place in the list or its id; it must be across the wall), `{ kind: 'path', id }`, `{ kind: 'out' }`, or `null` to let the engine work it out again. Choosing something else for one side of a doorway unlinks the other side too.
- `link_doors {}` works the links out again (the page sends it after rooms are dragged).
- Exports: `doorSites(doc, roomIds?)`: every door's outside middle, its way out (`nx, nz`) and along its wall (`tx, tz`) in site cm, with its `id` and recorded `to`. `doorTo(doc, room, k)`: where door `k` leads (recorded, or the path that reaches it, or null). `doorOptions(doc, room, k)`: what it could lead to (the door across the wall, the paths that reach it, the outside).
