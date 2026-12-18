# Edit layout: one joined flow (agreed on the call, 18 Dec)

**The problem today.** The room (with its lanes) and the 3D pen-type picker are two separate boards. The pen-type board opens on one pen, and Back only closes its panel. Too much of the work is forms, and too little is done on the map.

**What we capture.** Rooms, their lanes, each lane's runs (pen type, how many, mirrored pairs or the same each time), and each pen type's key parts. It's abstract, not a one-for-one copy of the barn.

## 1. Farm to room
- Clicking a room greys out everything else, so you only see that room. Clicking empty space takes you back up one level.
- It looks like the non-edit farm view, with a little more detail: no solid colour blocks, and no pen-type labels, because the shape tells you the type.
- Detail grows as you zoom in. Zoomed right into a pen, you see its fittings.

## 2. Lanes
- Only **Add lane** makes a lane. A lane is as long as its pens, so there's nothing to resize.
- When you place a lane, you're shown the spots it can drop into: beside another lane, or straight on from the end of one (F after D). Lanes don't have to be parallel.
- **A gap inside a lane:** add a second segment with the same name (D) and drag it to set the spacing. Pen numbers carry on across both segments (D1 to D10, then D11 onwards).
- **No corridor tool:** any empty space is a walkway.

## 3. Pens in a lane (in the room, with no separate lane page)
- Drag a pen type from a side panel onto a lane, then type how many you want (say 10), and the pens fill in. To add or remove pens, you change the number; you never drag pens in one by one.
- **A different pen:** drag another type in after the run. One odd pen in the middle is three runs: 10 of type 1, 1 of type 2, then 10 of type 1.
- **Click a run:** the camera moves in close enough to show a few pens in detail. A small toolbar sits beside it: Mirrored pairs or Same each time, and the count. Clicking empty space zooms back out.

## 4. Pen types
- The presets do about 90% of the work. To make your own, use **New pen type**: start from a preset, open it in 3D, customise it, then drag it into a lane like any other.
- **Customising is dragging parts**, not filling in a long form. You drag parts on and move them around: feeder, drinker, heat mat or lamp, covered creep box, gate, a bank of free-access stalls.
  - Details that don't matter go: bar or solid dividers, and materials such as cast iron or plastic.
  - The few choices that matter stay, such as Mirrored pairs or Same each time.
- **Edit pen:** click a placed pen and choose Edit pen. When you're done, either save it as a preset or apply it in place. Applying changes only that pen, then asks once: "Apply to the other 9 in this run?"

## 5. Preset fixes
- Farrowing crates must look like farrowing crates. Right now they look like single stalls.
- **Add free-access stalls inside a group pen.** Banks of stalls are dropped into the group pen: along the walls, in a corner, or two rows back to back in the middle. "Stalls with alley" is the starting preset.

## Not discussed yet
- Where the drawing upload ("start from a drawing") fits in this flow.
- What the side panel of pen types looks like.
