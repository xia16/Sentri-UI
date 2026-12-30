# Farm layout document

One JSON document is the whole farm. It is the only thing saved and the only thing an agent writes.
Units are centimetres. Nothing in it is geometry you have to work out: say what is there and how big,
`layout.engine.js` derives every rectangle, aisle, code and patch, and the 3D page only draws that.

Page: `ActLayout3JS`. Engine (pure functions, no three.js): `layout.engine.js`.
`derive(doc)` gives pens with codes and rectangles, room shells, section and zone patches, totals by use, problems.
`applyOps(doc, ops)` returns `{ doc, changes, problems }`. An op that cannot apply is skipped and explained in plain words.

## Use it on its own

    import { applyOps, derive, emptyDoc } from './layout.engine.js';
    const { doc, problems } = applyOps(emptyDoc(), ops);        // ops: see "One example" below
    derive(doc).rooms[0].pens.map((p) => p.code);               // [ 'A1', 'A2', ... ]

`derive(doc)` returns `{ types, type, rooms, room, sections, section, zones, zone, totals, problems }`. The plural is a list, the singular the same things by id: `rooms[0]`, `room['f1']`.

- **a room**: `id`, `name`, `code` ("Z1-FAR-1"), `section`, `zone`, `pens`, `places` (how many pigs it holds), `byType` (pens per pen type), `outline` (its corners), `doors`, `devices`, `overlaps` and `outside` (how many pens are in the way of another, or stick out), `fp` (`{ x0, z0, x1, z1 }`: the box it takes up on the farm, in cm) and `geom` (sizes and lanes: `geom.dW` across and `geom.dL` deep, `geom.lanes[i]` with `name`, `x0`, `x1`, `len`, `n`, `runs`).
- **a pen**: `code` ("A1", the number everybody uses), `lane`, `run`, `type`, `u` and `v` (its middle), `su` and `sv` (its size as drawn, some cm less than the real one so that neighbours do not touch), `front` and `along` (directions as `[u, v]`: to its front, and along the lane), `mirror`, `overlap`, `outside`.
- **`u` and `v`** are cm in the room's own frame: `u` across the room, `v` away from the wall with the door. **`x` and `z`** are cm on the farm. `worldAt(room, geom, u, v)` turns the first into the second (`room` from the document, `geom` from derive).
- **`totals`**: `{ rooms, places, byUse: [{ use, n }] }`. **`problems`**: sentences to show as they are.

## Document

    { "name": "Island Acres", "types": [], "zones": [], "sections": [], "rooms": [] }

- **type** `{ id, name, uses: [..], perPen: { use: n }, w, l }`. `w` is the pen's size along the lane, `l` across it.
  `uses` are stages only: Gestation, Farrowing, Nursery, Finishing, Gilts, Boars, Sick. A group pen lists several
  and `perPen` says how many pigs it holds for each. Totals count it under every use it allows.
- **zone** `{ id, name, code, at? }` and **section** `{ id, name, code, zone, at? }`. They carry no geometry: they hug their rooms.
  One with nothing in it is a placeholder yard where it was put: `at {x, z}` is its middle in cm (a section pad is 24 x 16 m, a zone yard 48 x 32 m). `at` is ignored once there are rooms.
- **room** `{ id, name, section, num, at, rot, doors, aLeft, aisle, outline, lanes, ends, pens, devices }`
  - `at {x, z}` where the room's footprint starts on the site. `rot` is 0, 90, 180 or 270 (the door faces south, east, north, west).
  - `doors [{ wall, offset, main, w? }]`: any number of doors, exactly one `main`. `wall` is `front`, `right`, `back` or `left` (the room's own sides; for a drawn outline, the number of the wall, counted from corner 0).
    `offset` is cm along that wall from its first corner (front: from the left as you walk in; right: from the front corner; back: from the right; left: from the back corner). `w` is how wide the opening is in cm (60 to 1200); without it 160, and never wider than its wall less 10 cm at each end.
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

`set_farm` `add_pen_type` `set_pen_type` `add_zone` `add_section` `add_room` `set_room` `set_lanes` `add_end_row` `set_end_row` `remove_end_row` `add_door` `move_door` `remove_door` `set_door` `set_main_door` `set_outline`
`draw_pen` (reads and writes drawn pens for imported documents; the page no longer offers it) `move_room` `move_zone` `move_section` `copy_room` `rename` `group` `ungroup` `remove` `auto_layout`

- `add_room { name, section, at {x,z} | near { room, side, gap } , door, aisle, lanes, ends, outline, pens }`; `at: "auto"` waits for `auto_layout`. `door { wall: "south", offset }` here is the old way: it turns the room so its main door faces that side of the site.
- `add_zone { name, at? }` and `add_section { name, zone, at? }`: `at` is where an empty one stands.
- `add_door { room, wall, offset?, w? }` puts another door on a wall (the middle, or the nearest free spot). `move_door { room, door, wall?, offset? }` slides a door (`door` is its place in the room's list, or `"main"`), round corners onto another wall.
  `remove_door { room, door }` (never the main door: make another main first). `set_main_door { room, door }` renumbers the pens from that door. `set_door { room, door, w }` sets how wide a door is; both sides of a doorway get it. A door keeps 10 cm from a corner, and 40 cm of wall stands between two doors.
- `add_end_row { room, at, type, n }` (or `runs`) puts a row of pens across the room. `set_end_row { room, end, runs?, at? }` changes one (`end` is its place in the room's list: 0 is the first, lettered after the last lane). `remove_end_row { room, end }` takes one away; the letters after it move up. `remove { room, pen: "C3" }` takes a pen out of an end row like a lane's.
- `add_device { room, kind, pens | wall, offset | u, v }` puts a device in a room (a capability preview: nothing reads from it yet). A kind serves the **room** (climate, fan: on a wall), a **spot** (temp, nh3: hung anywhere, described as near the closest pen) or **pens** (feeder, water, heat, camera, floor, scale: `pens: ["A1", ...]`). A pens device has no position of its own: derive gives it a floor `route` ({ segs: [[u1, v1, u2, v2], ...], u, v } in cm) that runs from the cross aisle by the door up the aisles beside its lanes, with a stub to each pen, never through a pen; the marker stands beside the middle of its pens. A line with several branches also has `bar` ([from u, to u, v, the way to the wall beside it: -1 or 1]), the piece that joins them: its mark stands there in Farm view. `set_device_pens { room, device, pens }` changes them. Any device may carry `code` (the code on its label that binds it to the real device) and `model`: `add_device` takes them, `set_device { room, device, code, model }` changes them (an empty value removes it). A room kind hangs anywhere too, not only on a wall. An old `{ pen }` reads as one pen. `move_device { room, device, ... }` and `remove_device { room, device }` take the device's `id`. In the app a lane is called a Lane and an end row a Row (the ops keep the old names).
- `move_zone { zone, dx, dz }` and `move_section { section, dx, dz, zone? }` move everything inside by cm. `zone` on a section puts it into that zone (`""`: no zone); its codes follow. Rooms and patches never overlap: a move that would land on one goes on to the nearest clear spot and the change says how far.
- `pens` of a device lists only pens that are there: every op takes the ones that are gone out of it. `away` on the device keeps their numbers when their lane is there and has no such pens at the moment, and they are back in `pens` as soon as the lane has them again. It is not to be read for what a device serves.
- `copy_room`: the devices of a copy have ids of their own and no `code`: a label belongs to one device, and what is read by it (a stopped feed line, a reading) must not show up in the copy.
- `add_device`, `set_device`: a `code` that another device of the farm has (capitals do not matter) is refused, with the room it is in.
- `copy_room { ..., end: true }` starts at the end of the row of rooms with the same name in that direction (Farrowing 3 of 5 copied: Farrowing 6 stands after 5).
- `copy_room { room, times, side, gap }` numbers the names as the first one is written (Farrowing 2, 3; N13; 1-10; 7b). Rooms never overlap: one that would is moved to the nearest free spot and the change says so.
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

Room: `base {w, l}` keeps an auto-sized room at least that size (a new empty room is 900 x 2400 cm; one with a `base` is as large as that, also when it is smaller, and an empty lane put in it fits inside). A room sized by hand (`set_room_size`, an `outline`) never grows; pens past a wall are `outside` and `fit_room {room}` makes the outline long enough. `set_room { zone }` puts a room in a zone; `zone: ''` takes it out. A result carries `slid {x, z}` when a room that changed width was moved on the farm to hold on to a wall it shares, or that is in line with one nearby.

Room: `aside {by, was, at, from, to}` is written on a room that another one (`by`) moved over by growing: where it stood (`was`), where it was put (`at`), and the grown room's box before and after. When that room gets smaller again the others come back; a room moved by hand since is left alone. Nothing else reads it, and it can be deleted safely. A zone or a section that moved over with its rooms, because the ground of the zone beside it grew, carries `aside` too.

Lane: `runs: []` is a lane waiting for pens (nominal 240 cm deep, 1800 cm long). `inline {of, gap}` stands in the same column straight on after lane `of`, `gap` cm further on (default 120). `kept {d, l}` on an empty lane is the ground its pens had (it goes when pens are put in). `cont {gap}` means "carry on this lane": the next run starts a new segment after a walkway of `gap` cm. Lane names are pinned when lanes are added, so letters never shift.

Lane: `pigsFrom` is written when pens are taken out of a lane, or put in, before other pens of it: for each pen of today the number it had first, 0 for a new pen. Pen numbers are counted, so without it the pigs of the pens that stay would be found under the wrong number. It is not there while every pen has the number it had; only Farm view reads it (`pensMoved`), and it can be deleted safely.

Lane: `pigsLane` is the letter the lane had first, written when it has another one now; room: `pigsGone` lists the first letters of lanes that are gone. A new lane that gets a letter that was used remembers `A+` as its first letter: it is another lane, without the pigs of the old one. Together with `pigsFrom` they say for every pen of today which pen it was at first, so a pig stays in her pen when lanes are renamed, deleted or change letters. Only Farm view reads them, and they can be deleted safely.

Run: `gap` cm of floor before the run. A gap of 40 cm or more (`WALK`) is a walkway: the run starts a new segment and does not merge with the run before it. `pattern`: `same` (default) or `mirror-pairs`, per run (a lane's `pattern` still works). `cross`: the number of the walkway across that this gap is a piece of; the same number in several lanes is one walkway. It goes when the gap does.

Ops (all through `applyOps`, results carry `info`):
- `place_lane {room, beside, side:'left'|'right' | inline, gap?, continue? | end, name?}` info `{lane, name}`; with `continue` info `{lane, name, cont:true}`.
- `add_run {room, lane, type, n, at?, gap?}` `at` is the index to insert before (default: the end). info `{lane, name, run, n, first}`.
- `set_run {.., n, at | front: true}`: which pens go when a group gets shorter: the one at `at` in the group, or the first ones. Without either they are the last ones.
- `set_run {room, lane, run, n?, gap?, pattern?, type?}`; `n: 0` removes the run. `remove_run {room, lane, run}`.
- `remove_lane {room, lane}` takes a lane out with its pens (the others keep their letters). `set_cont {room, lane, gap}` changes the walkway of a lane that was told to carry on and has no pens after it yet (gap null: it ends after its last pen again).
- `move_lane {room, lane, by}` moves a lane sideways by `by` cm (the corridors on both sides give and take; clamped at 0).
- `fill_lane {room, lane, like}` gives an empty lane the groups of another lane: types, numbers, the walkways between them, mirrored pairs, and where its first pen starts. With `over: true` the lane may have pens already: they are replaced.
- `set_walkway {room, lane, side: 'left'|'right'|'front'|'back'|'lanes', to}` sets the walkway between a lane and what stands on that side (a wall, the next lane, the door wall, the back wall; `lanes` is the walkway between a row across the room and the lanes) to `to` cm. A room that grows changes size to suit; in a room with a set size the lane moves instead (`back` is refused there).
- `set_pen_size {room, lane, run, w, l, parts?, per?}` sizes the pens of one group. A pen type of that size is used if there is one; else the type is copied under the same name and the copy is `hidden` (kept out of the list of pen types).
- `turn_room {room, by: 90|180|270}` turns a whole room on the spot with its doors, lanes and devices. With `push`, rooms in the way move over; refused when there is no space.
- `turn_rows {room}` lets the lanes run the other way and leaves the walls where they are.
- `like_room {room, from, push?, doors?, devices?}` puts into `room` what is in `from`: lanes, rows, pillars, size, devices. It keeps its name, place, way round and doors (`doors: true` takes those over too). A device both rooms have keeps the id, label and model it has here, also when it stands in another place there: devices are paired one to one, first those in the same place, then the nearest of the same kind, those with a label first. The others get ids of their own and no label; labels are never copied. `devices: false` leaves the devices alone, `devices: 'keep'` also keeps the kinds the other room does not have. With `push`, rooms in the way move over.
- `room_back {room, was}` makes a room what it was: `was` is the whole room as it stood then. When something stands on its old place by now it stays where it is, and rooms in the way move over; a name that is in use by now is not taken. A label that is on a device of another room by now stays there, and the change says so; one typed since then stays with its device.
- `seat_room {room, with}` lets two rooms change places; `seat_room {room, by, after?}` puts a room into the row of `by`, before or after it. The room faces the way that place does and stands with its door on the same line; the gaps of the row stay, and the rooms behind move along as far as they must.
- `set_zone_edge {zone, side, at}` moves one edge of a zone (`side`: `x0`, `x1`, `z0` or `z1`, `at` in cm on the farm); refused when another zone stands there. A zone or section with `size {w, h}` keeps the ground it was drawn with; it still grows when a room in it needs more.
- `move_zone` takes along the rooms that stand on the zone, also those that are not in it.
- `remove_lane` leaves the floor of the lane free: nothing behind it moves up.
- `add_end_row` takes `gap` (cm): the walkway between the new row and what stands before it.
- `face_room {room, to: 0|1|2|3}` gives an empty room its main door on another side of the farm (0 lower, 1 right, 2 upper, 3 left); its walls stay where they are.
- Fields these use: `aisle {wall, between, left?, right?, front?, back?}` (a side left out takes `wall`, or the usual front and back), `lane.start` (cm between the usual start and this lane's first pen), `ends[].gap` (the walkway between a row and the lanes; rows from before have none and keep 15 cm).
- `move_run {room, lane, run, to}` puts a run at place `to` of its lane (0 is first). A gap stays with its place; runs of one type that meet join. info `{lane, name, run}` (where the run is now).
- `push: true` on an op that makes an open room grow (and on `set_room_size` with `clear`): the rooms in the way move over by as much as it grew on that side, and the rooms beyond them too, so the gaps stay. Refused, with nothing moved, when a moved room would stand on another. Without it a room still never grows into another.
- `fit_room {room}` grows a hand-sized rectangle to hold every pen.
- `add_pen_type` also keeps `preset`, `mine`, `hidden`, `spec` (the pen editor's model, used in part B).

### Real rooms (22 Dec, rounds 13 and 14)

- **Not a pen**: a type with `space: true` (made with `add_pen_type { name, space: true, w, l }`) is a storeroom, wash area or feed room in a lane; the editor calls it a space ("Add space"). It takes its place in the run order, has a name, no number and no pigs. `derive().room[id].spaces` lists them; `pens` does not. One that stands past the walls of a room with a set size has `outside: true`, as a pen has.
- **Limits**: a pen is up to 6000 cm each way. `stalls` parts hold 1 to 80 stalls.
- **Rows across** (`ends[]`): `at: 'far'` rows stand one behind the other, up to 6. A row longer than the lanes with their side walkways runs from wall to wall. A short one stands behind the lanes it reaches across, or wholly beside a longer lane when it fits there. `gap` is the walkway in front of the row (missing = 15 cm, as in older documents). `past: true`: it was put behind all lanes and stays there, however short it is.
- **`fit_walkways { room, out?, hold?, soft? }`**: for a room with a set size (a 4-corner `outline`). Makes the walkways fill the room exactly. Order: widths nobody gave, by one share; then given ones, only to make the pens fit; the one named in `hold` last. `out: true` uses up the back walkway first. Changes nothing when the pens alone do not fit. `soft: true` leaves every given width alone (pens past the wall are then reported, not squeezed in); the flow uses it after every edit but a typed room size. Across a narrow room the walkways along the side walls give way first; when a walkway would get narrower than 60 cm, the first and last lane stand against the walls and the alleys share what is left. `set_walkway` calls it by itself; the flow calls it after every other edit in such a room except `move_lane`.
- **Widths nobody gave** are remembered as `lane.gapAuto`, `ends[].gapAuto` and `aisle.auto { left, right, front, back }`. Each counts only while it equals the width itself, so an older writer that changes the width makes it a given one. `lane.gapOver` marks floor that a deleted lane left behind in the same way: it gives way first when the room gets narrower. `ends[].apart: true`: a row by the door that went onto free floor in front of lanes far from the door; its `gap` is that floor, and when the row is deleted the lanes stay where they stand (`aisle.front` takes it back). `ends[].wall0`: `aisle.front` before this row by the door brought the walkway behind the door with it (the lanes began at the door wall); when the row is deleted and nobody gave that walkway another width, it is that again. `lane.drag { left, right }`: a lane at a side wall was dragged, which changed the walkway along that wall to `to`; `was { cm, kept, auto }` is what `aisle` said there before (empty: nothing). When the lane is deleted while the walkway is still `to`, it is that again.
- **A wall that is pulled** (`set_room_size { side }`, `side` one of `x0 x1 z0 z1` as the farm lies, two of them for a corner): only that wall moves. Lanes, main door and devices stay where they are on the farm, and the walkway along the wall takes what is new. A size that is typed goes to one wall as well: `sizeSide(doc, room, k)` says which (`k` 0 across the room, 1 along it). What it writes on the room:
  - `aisle.kept { left, right, front, back }`: the width the pulled wall gave that walkway. It counts only while it equals the width itself, and is not squeezed as a width nobody gave.
  - `aisle.pulled { left, right, front, back }`: what that width was, whose it was and what was kept before the wall was pulled. "Fit to the pens" and pulling the wall back use it.
  - `ends[].off`: cm that a row across stands beside its usual place, so that it stays with the lanes when a side wall goes.
  - `lanes[].keep`, `ends[].keep` (`front` or `back`): the side of its lane that shallower pens keep to, where it is no longer the one the walkways would give.
  - `room.tight`: the widths and places from before a wall was pulled in so far that lanes had to go along. While nothing else in the room was changed, the wall pulled out again brings them back.
  All of these can be deleted safely: the room is then laid out by the usual rules.
- **What made way**: `placesOf(doc)` notes where everything stands, `asideNames(doc, places)` names the rooms and zones that moved over since. Several ops in one `applyOps` say it in one line. `turn_room` keeps 2.6 m free before the main door when a room without a doorway to it would stand right there.
- **Part `area`** `{ kind: 'area', at: 'floor', opt: { w, l, x, z, name?, fence?: 'all' | 'open' | 'none', side?, n? } }`, group pens only: a piece of the pen's floor. `x`, `z` are cm from the pen's middle (x along the lane, z toward its front), `n` the bays side by side, `side` the open side when `fence` is `open` (`front` when left out). `along` (`x` or `z`) is the way the bays follow each other when it cannot be read from `side` or the longer size. Not a place for animals: nothing reads it but the drawing.
- **`split_lane { room, lane, after, gap, all? }`** puts a walkway across after pen number `after` of the lane; `all: true` puts it at the same place along the room in every lane it reaches (each lane is cut at the nearest pen joint) and gives the pieces one number (`cross`). Pens keep their numbers.
- **`facings(room, types)`** (export): which way every lane faces, `{ A: 1, B: -1 }`. The flow compares it before and after each op and sets `flip` back, so a row only turns when the farmer turns it.
- **Main door**: `auto: true` on it means nobody placed it: it stays in its wall and opens on the walkway nearest to where it was when a lane comes to stand in front. `set_main_door` and `move_door` to another wall leave every lane, walkway and end row where it stands; only the numbers are counted from the new door.

### Every kind of pen (23 Dec, rounds 15 and 16)

Checked against 112 real pens from plan drawings, handbooks and studies. Everything below is optional: a pen type without it reads as before.

- **Floor of the whole pen**: `type.floor { kind, at?, d? }`. `kind` is `slats`, `part`, `mesh` (woven wire), `solid`, `bed` or `raised`. `part` is one slatted strip: `at` says where (`back front left right middle ends`), `d` how deep in cm.
- **Walls**: `type.walls { front, back, left, right }`, each `bars`, `solid` or `open` (no wall at all). `wallH` stays the one height.
- **Free parts**: stalls, feeders, drinkers, gates, lamps and mats may stand at `middle` with `opt.x`, `opt.z` (cm from the pen's middle, x to the right, z toward the front) and `opt.side` (`front back left right`: which way they face). `pos` along a wall is kept to 0.1 %.
- **Stalls**: `opt.rows` rows behind each other with `opt.gap` between them; at `middle` two rows stand heads together unless `opt.single`. `opt.rear` is `none`, `flap` or `lock`; `opt.trough` is `long`, `none`, or missing (one each).
- **Drinkers**: `opt.type` is `nipple`, `bowl`, `swing`, `infeed` or `tank`. A `tank` is a water trough: `opt.l` and `opt.w` are its length and width (100 × 35 without them), `opt.slant` its slant when it stands on the floor. `opt.rev` (also on a station with `exit: 'ahead'`): the other way round, as Swap left and right leaves it, where nothing else says left or right.
- **Feeders**: `opt.type` also `spaces` (a trough with dividers, `n` places), `tube` (round), `liquid`, `drop` and `esf` (a feeding station; `opt.exit` is `left`, `right` or `ahead`). `opt.n` is the places of a trough with dividers or of a dry hopper (on each side), and how many drop feeders or stations. `opt.l` and `opt.w` are the length and the width (over both sides when two-sided) of every feeder on the floor or a wall; a station without them is 250 × 60. A free feeder's `x` and `z` are its middle.
- **Crate**: `turn` is any angle; `opt.x` and `opt.z` are its middle, both kept when it is turned. A twin crate with `opt.nest: 'none'` has no box of its own between the two sows. `opt.swing` (hinged sides) or `opt.open` (no sides); `opt.one` (`left` or `right`) when only that side does; `opt.hinge` is `rear` or `front`. A creep box's `opt.shape` is `tri` or `cut` for a corner box that is not a rectangle.
- **Gate**: `opt.kind` is `bars`, `solid`, `pop` (a low hole with a curtain) or `open` (just an opening). At `middle` on the line of an inner wall or an area's fence it opens that wall.
- **Area**: `opt.floor` is `bed`, `slats`, `solid`, `mat` or `out`. `out` is a corner that is not part of the pen, for a pen that is not a rectangle. `up` raises it (a step, or a deck on legs from 60 cm), `cover` puts a lid on it at `ch`, `bars` makes its fence bars.
- **Wall** `{ kind: 'wall', at: 'floor', opt: { x, z, w, l, h, bars?, slant? } }`: a wall inside the pen; it runs the way of the longer of `w` and `l`.
- **Thing** `{ kind: 'thing', at: 'floor', opt: { name, x, z, w, l, h, up?, shape?, side?, slant? } }`: anything the list does not have. `shape` is `box`, `round`, `basket`, `rail`, `rack` or `slope`. Nothing reads it but the drawing.
- **Gate**: `opt.leaves` is 1 or 2; without it a gate from 180 cm has two. `opt.hinge` is the end a one-leaf gate hinges at when it is not the usual one: `left` or `right` for a gate that runs across the pen, `back` or `front` for one along it. **Feeder**: `opt.w` is how deep a trough or a dry hopper is (over both sides when it is two-sided); a hopper out on the floor with `opt.one` is one-sided. `pos` along a wall has two decimals.
- `slant` turns a wall, a rail or a thing by up to 89 degrees either way.
- **Mirrored pairs** are offered for every pen whose left and right sides differ, not only for crates.

## Edit layout, joined flow, part B (pen editor)
A pen type may keep its parts, so the editor can open it again:
- `parts`: `[{ kind, at, pos?, turn?, n?, opt? }]`. `kind` is one of `feeder drinker lamp mat box gate stalls crate` (engine export `PART_KINDS`; where each may sit is `PART_AT`). Feeder, drinker, gate and stalls snap to a wall (`front back left right`; feeder, drinker and stalls also `middle`); lamp, mat and box to a corner (`fl fr bl br`: front or back, left or right); crate to `left center right`. `pos` is 0..100 along the wall. `turn` is 0, 45, 90, 180 or 270. `n` (1..80) is the number of stalls in a bank. `opt` carries the model's own options (feeder type, lamp shared, and so on).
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
- A door with nothing recorded opens onto the path that reaches it (its edge within 70 cm of the door), else the outside. That is worked out when it is asked (`doorTo`), not written, so drawing or dragging a path rewrites no room, and an old room without a list of doors keeps its door where its pens put it.
- A doorway moves and goes as one. `move_door` on either side slides the other side with it (along the same wall only; it stops where either wall ends). `remove_door` takes both sides out, and is refused when the other side is its room's main door (make another door its main door first). `add_door` on a wall that stands against another room's wall adds the other side too. A copy of a room (`copy_room`) starts with no links. A removed room's links come off its neighbours' doors.
- Nothing in animal records changes: this is layout data only.

Whole farms (23 Dec, round 16), all in the page (`flow.net.js`, `flow.paths.js`), nothing new in the document but two fields:
- `copy_room { ..., across, back?, pairs? }` puts the copies on both sides of a corridor `across` cm wide (60 to 2000), main doors facing each other. The numbers go along the room's own side and then the other; `pairs: true` numbers to and fro over the corridor; `back: true` builds to the left (or up) instead of to the right (or down).
- `move_room { ..., squeeze: true }` is a room dropped by hand: into a gap up to 50 cm too narrow on either side it goes all the same, and the rooms beside it give way by just that much. Where they cannot, it goes to the nearest free spot, as without it.
- `doors[].lim` (worked out by the engine, not to be written by hand): how wide a door without its own `w` can be, when the other doors in its wall or the wall itself leave less than 1.6 m. Doors share a short wall down to 60 cm each; `add_door` is refused only when that does not fit either. A doorway is as wide as the narrower of its two sides leaves room for.
- `doors[].auto` on a room without pens: nobody placed that door. Suggest paths may slide it along its wall to where the way comes; `move_door` by hand takes the mark off. A door boxed in by a neighbour opens into that room (`join_door`).
- Zones whose rooms stand within 8 m of each other are wings of one building and share one network. A zone further off has its own, and its way keeps 3 m clear of every building that is not its own.
- A gap up to 3.2 m that two or more rooms open on is a corridor, and the path fills it. A wider one, up to 6 m, only when rooms line both sides of it. Rooms in a row share one way along their fronts.
- Two rows of rooms that face each other across 1 to 3.2 m share one straight corridor also when one row stands further along than the other, up to 12 m, as long as nothing stands in between.
- A path with doors along one side only keeps to that wall when its width changes.

Rooms side by side: two rooms may touch, wall against wall. In Edit layout a room is moved by pressing and holding it, then dragging; within 1.5 m of another room it snaps against it and slides along so a door of each lines up (within 3 m), or else their ends line up (within 1.5 m).

Path: `{ id, pts: [[x, z], ...], w?, auto?, led? }`. `led: { from, now }` is there while a drawn path has gone along with a door or round a room: `from` is the way it was drawn, `now` the way it was laid (the same as `pts`). The page works every further move out from `from`; when `pts` was changed in another way, `led` says nothing any more. `w` is its width in cm (default 120, 60 to 2000). `pathsOff: [{ pts }]` on the document: ways that were deleted, so that no suggestion lays them again by itself; `clear_auto_paths { all: true }` (Suggest paths) forgets them. While paths are drawn or changed by hand the suggested ones that still serve keep their points; only missing ones are added. A path with `join: true` is a joining piece: a few steps from a door that a drawn path ran past, laid by themselves when the room or that path is moved and the door is on no path any more, from the door (its first point) to the nearest path. Joining pieces are laid anew after every change and go when the door is back on a path; `clear_auto_paths { joins: true }` takes them off. One that is changed by hand, or that a drawn path ends on, loses the mark and is a path like the others. Where paths are suggested (`auto`) there are none: the suggested ones do it.

Paths as a net to walk on: the walking order of people will be worked out from the paths, so a path is data and not a picture, and all of it can be read from the document. The stops are the doors (`doorSites`, all but the ones whose `to` is another room) and the places where paths meet; a length is the way along `pts`, in cm. A door is on every path whose middle line passes within half the path's width and 70 cm of it (or half the door's own width and 20 cm, when that is more), at the place on the line nearest to the door; that need not be an end of the path, so a corridor has all the doors along it. The end of a path is joined to another path when it is no further from that one's middle line than half its width, at the place on the line nearest to that end. Two paths whose middle lines cross are joined where they cross. A door whose `to` is `{ kind: 'room' }` joins two rooms without a path, and the doors of one room are joined through that room, if people may walk through it. An end that is at no door and on no path leads outside: to a road that is not drawn, or to nothing. What Edit layout does to rooms, doors and paths keeps these joints: an end that is on a door or on another path follows it, and a door that a path only runs past stays joined to it by a joining piece. No end is left a few centimetres short, and none needs to be guessed: after each change an end within 85 cm of a door stands at that door, and one on the ground of another path stands on its middle line (`pathSeal`). When a room is deleted, a drawn path that led to it stays and its end is free. When a door is deleted, or no way leads to the new place of a door any more, the end goes to a door of the room that stands there, if no path comes to that room yet or that door is near; else it is free where it was, and the message names a room that has lost its path. `tests/_pathnet.mjs` is a short reader that follows these rules, and `tests/r36_paths.test.mjs` runs it after every change a hand can make. On the sample farm the yard road is scenery and not in the document; on a farm of one's own the roads are paths like the others. Suggest paths gives each building one net; a building further off, and quarantine always, has a net of its own, so between two such doors there is no way until a path is drawn that joins them; without a road one lone door out there gets no path at all. A door that opens on a gap narrower than a path can be is on no path at all. After Suggest paths the message names the rooms that are on none.

Ops:
- `set_path { id, pts?, by?: { x, z }, w? }` reshapes a path (`pts`), moves all its points (`by`, cm) or sets its width (`w: null` gives back 1.2 m). A suggested path that is changed becomes the farmer's own (`auto` goes). `keep: true` is for a path that only follows another one: a suggested one is still suggested.
- `add_path` also takes `w`.
- `add_door` on a wall that stands against another room makes the doorway in both. When that room has no pens and only the door it came with, that door becomes the doorway; deleted again, the first door is back.
- `set_door_to { room, door, to }` is the farmer's choice. `to` is `{ kind: 'room', room, door }` (that room's door, by its place in the list or its id; it must be across the wall), `{ kind: 'path', id }`, `{ kind: 'out' }`, or `null` to let the engine work it out again. Choosing something else for one side of a doorway unlinks the other side too.
- `link_doors {}` works the links out again (the page sends it after rooms are dragged).
- Exports: `doorSites(doc, roomIds?)`: every door's outside middle, its way out (`nx, nz`) and along its wall (`tx, tz`) in site cm, with its `id` and recorded `to`. `doorTo(doc, room, k)`: where door `k` leads (recorded, or the path that reaches it, or null). `doorOptions(doc, room, k)`: what it could lead to (the door across the wall, the paths that reach it, the outside).

## Whose ground (28 Dec, round 39)

The ground of a section reaches 2 m past its rooms, the ground of a zone 3 m past that. No two zones lie over each other, and a room belongs to the zone it stands on. Every way to put a room down ends in one function of the page, `plcSettle` (`flow.paths.js`): Add room on the farm, in a zone or in a section, Add the first room, Duplicate, a drag of one or of several.

1. **A new room** belongs to the ground its middle stands on; on the grass to the zone or section that is open; with none open to the ground it stands on in part; else to none. A copy belongs where its first one does, and a copy of a room in no zone goes by the ground, too.
2. **A dragged room** keeps its zone, over the grass as well. It changes zone when its middle is let go on the ground of another one, or when a part of it stands there and coming in moves it less than staying clear.
3. **When the ground of its zone would then lie over another zone**, the room steps aside, if up to 5 m is enough. If not, the zones in the way move over as a whole (`make_way`): any of them for a room that stands on its own zone's ground, else only those with no more rooms than its own, and up to 34 m. If that does not work, the room steps further aside, up to 34 m. After that a new room is in no zone; for a dragged one the zones in the way go as far as needed, or it goes back to where it was. All of it is said. A copy never steps aside, so that rows stay in line.
4. **When the ground of a zone grows over a room or a section of no zone**, that one belongs to it now (`plcTake`). This holds for a room made larger (also when it is the one of no zone that grows), rooms made like another, a section added or dragged, a zone made larger by its dot, and all of the above. An empty zone or section takes rooms in like any other.
5. **Rooms that are grouped or clicked in and out stay where they stand.** Between the rooms of another zone or section that is refused, and the line says so.
   A zone or section grouped where its ground would lie on another one's gets `meets: [ids]`, the grounds it only touches: between two of them each ground ends half way between the rooms that face each other, at 2 m from them at most. It goes when that zone or section is moved or its rooms are grouped anew. A room that is clicked out at the edge is named in it too, as `room:` and its id: the ground ends half way to that room, as long as it is in no zone (or section) and stands where it stood.

Each of these is one step for Undo, and whatever moved or changed its zone is named in one line. `make_way { zone, from, small?, most? }`: the ground of `zone` was `from` (cm) and has grown; the zones it came to lie on move over by as much, and on with them what they would stand on. `small`: not the ones with more rooms than `zone`; `most`: no further than this (cm). All of it or nothing.

A room with a set size counts by its walls: pens that stand out past them make no ground larger.

## Who lives in the pens (27 Dec, round 33)

Optional, read by View only: `stock[roomId][penCode] = { kind, n?, tag?, batch?, litter?, mode?, flag?, inStalls?, who? }`. A room that has an entry here shows exactly these pigs; without one the example farm fills its pens with the pigs they are made for.

- `kind`: `sow` (one in her stall), `sows` (a group), `litter`, `dry`, `gilts`, `boar`, `sick`, `weaners`, `growers`, `finishers`. `n` is how many (1 when left out), `litter` the number of piglets, `mode` `suck`, `heap` or `mixed`.
- `flag { lvl: 'urgent' | 'watch', why, pig?, n? }`: something is the matter; `n` pigs of the pen (1 when left out), `pig` what one of them has when `why` speaks of the pen.
- `inStalls`: for a group in a pen with stalls, how many of them are in one now; the others are drawn loose. Made up when left out. Who is in a stall stays there when the pen is clicked; the loose ones line up on the open floor, never in a stall (30 Dec).
- `who [{ i, id, st, why, r }]`: the pigs one by one: her ID, `st` `urgent`, `look` or empty, and `why`. What is left out is made up, for one pig or for all. `flag` still says it for the pen (its sign in the room, the count under the room's name).
