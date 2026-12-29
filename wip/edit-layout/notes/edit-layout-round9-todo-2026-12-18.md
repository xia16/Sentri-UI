# Edit layout, round 9: one consolidated round

The owner listed the issues on 18 Dec, partly typed with four screenshots and partly on a voice call. Their brief was: "I'm just telling you what the issues are... You need to figure this out yourself and what feels like the most intuitive way for users to do this. Because right now we have quite plenty of different interaction methods. So we need to do some unification... consolidate everything. And then we can start."

So this is one round, with one check pass at the end. It is built on the working copy behind the canvas page "Try it: one screen" (Home › Farm view › Edit layout).

## 1. The unified way of working (applies at every level)

Today each level has its own habits: a standing list panel in a room, cards opening behind panels, Farm next to Back, paths you can't pick, sizes in some places only. Round 9 gives every level the same seven rules:

1. **Levels.** Farm › Zone › Room › Lane › Pen type (editor).
   - Inside a level, everything outside it is greyed out.
   - A click on the greyed area goes up one level, and so does Back.
   - You never jump straight to a sibling (from room to room); you go up a level and then into the other one.
2. **Top bar.** It always reads, in this order: Back · name ✎ · size · the level's Add buttons · Undo, Redo · Done.
   - ✎ opens the details of the thing you are in: name, size and settings.
   - There is one Back and no separate Farm button.
3. **One card, only when you pick something.** There are no standing lists, because the map already shows the lanes, pens and doors.
   - Picking something on the map (a lane, a group of pens, a door, a path, a device, a part) opens its card in the side panel.
   - There is one card at a time and never a card behind another.
   - The card's Back closes it.
4. **Add.** It is a button in the level's top bar: Add zone, Add room and Add path at the farm level; Add lane, Add door and Add device in a room; Add pens in a lane.
   - Pressing it shows where things can go, as spots or a ghost in 3D.
   - A click on a spot places it, or you drag the ghost there. Esc cancels.
   - Spots never sit across a wall or on top of a tag.
5. **Move.** Drag it in 3D, using the held 3D drag from round 8.
   - Rooms snap next to each other, door to door.
   - Groups of pens reorder along their lane.
   - Doors slide along their wall.
   - Devices, parts and the points of a path move freely.
6. **Delete.** It sits at the bottom of the thing's card (Delete key too), and Undo always brings it back.
7. **Size.** It is set as numbers in the card: cm for parts and pens, m for rooms.
   - A container grows to fit what is in it unless you set its size.
   - A pen grows with its stalls, and a room grows with its lanes, lengthways and sideways.

## 2. The work, by surface

**A. Levels and the top bar**
- A1. A click outside a room goes up one level, never straight into the next room. (10)
- A2. One Back; Farm is gone wherever it does the same thing. (23)
- A3. ✎ next to the room's name opens the room's details: name, size and other settings. (24)
- A4. The room's actions (Add lane, Add door, Add device) go in its top bar, and the standing Lanes panel goes. (12)
- A5. Changing a count or adding pens never refreshes or jumps the view: pens appear or go away in place. (2)

**B. In a room**
- B1. Add lane offers a spot alongside the last lane (lane C beside B in Farrowing Room 2) as well as at the ends, and the room grows sideways to fit. First, find why Room 2 offers no side spot today. (11)
- B2. Add lane spots stay inside the room or on its growing edge, clear of the tags. (8)
- B3. A door's card takes the panel's place. Doors can be added and moved along a wall, and the card says what the door leads to. (6, with E2)
- B4. Devices are back: Add device places the IoT devices (sensors, cameras, fans and so on), each with its own card. They are kept apart from the parts inside pens. (7)

**C. A lane's card (picking a lane)**
- C1. "Add pens at the end" becomes "Add pens". (3)
- C2. Each group of pens is one row: pen type and codes, − n +, Edit and Delete. There is no collapse or expand. (4, 5)
- C3. Groups are reordered by dragging, in the card by a handle or in 3D, and the codes follow the new order. (19)

**D. Pen types and the pen editor**
- D1. Walls and stalls come down to real heights: about 1.0 m for crates and stalls, about 1.0–1.2 m for pen walls, checked type by type. The height is a number in the pen type. (1)
- D2. "New pen type" becomes "Custom pen type" everywhere. (13)
- D3. **Pair types.** A custom pen type can be made as a pair: 2 pens built together that share parts across the divider, such as a two-sided feeder. The editor shows both pens. In a lane a pair type goes in by 2, shown clearly in the picker, in Add pens and on the stepper. Pens are counted as pens (the owner's ruling): 12 pens is A1–A12. "Mirrored pairs" folds into this if it then says the same thing twice. (14)
- D4. Each part opens its own card in place of the pen type card, with Back, Cancel and Save, and undo still works. The pen type card keeps the pen size, "Lives here" and the list of parts. (15)
- D5. Every part has a size: width, length and height in cm where they apply, never larger than its pen. This is a first pass, and the owner will do another round on parts. (16)
- D6. The name field at the top of the editor gets fixed. Reproduce the problem first: empty, typing, focus, a long name. (17)
- D7. **Group pens with stalls inside.** The pen grows to fit its stalls, so you never set its width. Each stall is numbered 1 to X within its pen, and the pen keeps its code (A3). The numbers show in the room view, not in the editor: they run from the lane's A1 end along the feeding side, a second row carries on, and when zoomed out only every fifth number shows. (18)
- D8. The farm level's old Pen types screen goes. Pen types are made and changed through Add pens › Custom pen type and a group's Edit. If the farm needs a place to look after its own types, it uses the new editor and never the old screen. (20)

**E. The farm level**
- E1. **Paths rework.** You draw a path freely, point by point. Any path, including ones already there, can be picked, moved, reshaped (drag its points) or deleted, and it has its own card (width). Fix the gaps and the misplaced pieces. (21)
- E2. **Rooms in sequence (a data change).** Rooms are dragged next to each other. A door records what is on its other side: another room, a path, or the outside.
  - The proposal, written into layout.schema.md before it is built:
    - A door gets `to: {kind: 'room', id} | {kind: 'path', id} | {kind: 'out'}`.
    - It is filled in by itself when two doors face each other across touching walls, or when a door opens onto a path.
    - The door's card shows "Leads to" and lets you change it.
  - **A door between two rooms has two sides** (voice, 18 Dec). When two rooms are in sequence, the same doorway can be the way into Room 2 for Room 1 and Room 2's main entrance. Both are tracked. Each room keeps its own door entry with its own role (Room 1: "To Room 2"; Room 2: Main door), and the two entries are linked: `to: {kind: 'room', id: 'r2', door: 'd2'}` on one side and the matching link back on the other. Moving or deleting the doorway changes both sides together.
  - It is kept as layout data only, and nothing in animal records changes. (22)

**F. One check pass at the end**
- Tests, every scenario, and a walk through the one screen as a farmer.
- The screens are checked the way the owner sees them, including the darker look in their screenshots.
- One canvas version is published.

**V. The view, not only Edit layout** (owner, 18 Dec, with a screenshot of Gestation 2 zoomed out)
- V1. Labels when zoomed out. In the screenshot, lane letters A–D sit on top of each other, "Main door" is cut off and the pen codes crowd together. Labels that can't be read or don't fit aren't shown; they come back as you zoom in. This applies in View and in Edit layout.
- V2. View gets the new models. The new pen models (crates, stalls, parts, heights) exist in Edit layout only, and the normal Farm view still draws the old ones. View uses the same models.
- V3. A new pig model in View, in keeping with the new pens. Pigs never show in setup.

## 3. Calls that still need the owner (none block the build)
- Whether a stall number inside a pen ever becomes a place where an animal is recorded. This round shows the numbers only.
