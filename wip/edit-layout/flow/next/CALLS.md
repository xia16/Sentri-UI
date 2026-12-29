# Design calls beyond the brief (one line each)
- A walkway is a gap of 40 cm or more between two runs; smaller is a join. Runs dragged in are contiguous (0 cm); old documents keep their 30 cm.
- An auto-size room starts 24 m long (room.base) and still grows with its lanes; "what fits" counts to that wall.
- An empty lane is drawn 2.4 m wide and as long as the room; an empty in-line lane 6 m.
- Every lane gets its letter pinned the first time a lane is added, so lanes never rename themselves.
- Add lane in an empty room shows one dashed spot, not an immediate lane.
- Drop target of an empty lane is the whole body; of a lane with pens the lane end and each join (a dashed ring with +).
- Count popover opens under the end of the run (not beside), default = what fits to the wall (min 1), live as you type.
- Gap pill shows only for walkways (40 cm or more); drag snaps to 10 cm; under 40 it joins.
- A click on a pen picks its run; on a lane letter picks the lane; first click on empty floor lets go, a second one goes up to the farm.
- Pens in the picked room are one pale sage (selected run darker); other rooms are one grey, with no labels or fittings; a code on every 5th pen.
- Tray shows doc types that match no preset under "Your pen types".
- Held states for the board are starts (lay*), each a wrapper W_lay_<state>.dc.html.

## Round 2 (after the farmer and skeptic walks)

Cuts taken
- Empty-room card lost its Add lane button; the tray's Add lane is the one way in.
- "Pick a spot" bar shows only when there is more than one spot.
- "After lane D" header removed from the choice card; options now read "Continue lane D / Walkway, then D11 on" and "New lane E / Starts at E1".
- "Enter to keep, Esc to remove" hint removed; a check Keep button replaces it.
- Rename button merged into the lane title ("Lane A" with a pencil).
- Range slider hidden for a 1-pen run.
- Hint card hidden while a lane toolbar shows.
- Typing and stepper changes merge into one undo step (key fl:n:lane:run:sel).
- A lone lane never starts a move; the "nothing to move against" text is gone.

New calls
- A run is at most 100 pens; typing is not clamped, the message shows on keep.
- room.base is set once on the first edit so an auto-sized room never shrinks under the farmer.
- Run toolbar and lane toolbar dock at bottom centre, above the 3D/Plan control, so they never jump.
- Count popover keeps the side it first opened on; it picks free floor clear of pens and letters.
- Gap pill: 1 px = 1 cm, snaps to 10; below 40 cm it holds at 40 and joins on release ("Joined: no walkway").
- New ops: remove_lane, set_cont (gap on a lane that carries on), both tested.
- Pens are flat tiles at farm and room level; real PenKit models appear within about 3 pens of the camera or on a selected run.
- Back from a room goes to the farm; a Home button goes to the farm from anywhere.
- Esc on the count popover reverts to the state before the drop and clears Redo.
- Delete run and Delete lane show a toast with Undo.
- In the flow the device lines are hidden (they were a stray rail on lane C).
- End-row spot sits 120 cm past the last pen so it clears the letter chip.

Declined
- Hide the tray subtitle once the room has pens: it is the only cue in a room that already has pens.
- Farm and zone bars (Add zone, More): belong to the farm editor, outside this flow.

Part B
- [OWNER] An edited pen is stored as a copy of its type (hidden, shares the name) on the run; the original type and every other run or room that uses it never change.
- [OWNER] Apply to all always makes a copy for the run; it never edits the original type in place.
- [OWNER] Edit pen on a run of one pen asks no question and saves a hidden copy straight away.
- [OWNER] The heat spot is one spot: a lamp, a mat and a box share one corner; moving one moves the spot; the box replaces the lamp and mat.
- Save as a pen type is a tick plus name inside the Apply question, so the question stays one card.
- Only C4 splits the run in three (3 + 1 + the rest) and selects the new single pen.
- The crate swaps sides when the heat spot is dropped on its side, and the other way round.
- Turn moves a wall part to the next wall clockwise, a corner part to the next corner, a bank to the next wall (then the middle), a crate between straight and 45 degrees.
- A new stall bank has 6 stalls (fewer if the wall is shorter); the pen grows to hold a bank or two rows.
- Corner snap for a bank is when the pointer is near a wall end; middle is two rows back to back.
- A bank holds up to what the wall fits; + at the limit says "The pen is not long enough for more stalls".
- The fade is a veil in the ground colour, not a true fade of the room.
- Esc steps back one thing (question, drag, pick, then the editor); undo and redo inside the editor are their own list.
- Size steppers move 10 cm and can be typed; width at least 50, length at least 80.
- A single stall only offers feeder and drinker, on its front wall.
- Parts tray order is fixed: Feeder, Drinker, Heat lamp, Heat mat, Creep box, Gate, Stalls (and Crate for farrowing).
- New pen type is a two-column picker of the same thumbnails and names as the tray.
- A saved new type is highlighted with "Drag it onto a lane" until it is dragged.
- Group pen with stalls starts with one bank of 6 on the left wall and drinkers on the right.

## Round 3 (after the three walks)
Cuts taken (each simplifies, none drops a brief ruling):
- The room is hand-sized from the first edit; no silent growth. The size chip, "Make the room longer" and "Make the room wider" are the only ways it grows, and all three refuse with "The room next to it is in the way" if they would reach a neighbour. [OWNER] changes what is recorded about a farm.
- Count prefill is the last typed count above 1, else 10 (1 for pens at least 3 m wide), with "up to N fit" under it. Changes D4. [OWNER] a farmer sees a different number in the box.
- The tray is the picker for a new pen type (no second left panel); "Your pen types" and the footer button hide while picking.
- Cut: "Back to the pen" link in the ask card (the veil cancels), right-panel titles, the Parts hint line, the pigs label duplicate, the pattern switch on a one-pen run, the "Edit layout" words in the top bar, the lane-only level on Back from a run (Back goes to the room), the pill while its own field is open.
- Remove lane keeps the lanes after it where they were (gap carried). [OWNER] changes the recorded layout of a farm.
- Own room's pen types come first in the tray.
- Spots never lie over a lane; "Pick a spot" only when there is a real choice; no free spot gives "No room for another lane" + "Make the room wider".
- Crate pens: a moved feeder or drinker is drawn on its wall; the crate head keeps one of each. Stall banks cannot overlap; a crate turned to 45 degrees makes the pen wide enough. A drop counts only within 40 cm of a wall. The part bar sits beside its part.
- Done rebuilds rooms at normal height (FLOWMODE no longer leaks into the plain view); pen height, labels, dev lines and Up use flEd() (edit view only).
- The piglet bowl picks the heat spot (not a part of its own).
- Undo toast stays until the next action; pills are hidden out of view; pen labels thin out instead of piling.
Declined: Add room on the farm and the room labels on the farm are the farm editor, not this flow. Farm and room top bars sharing one layout: different jobs. Creep box lid colour: would change the plain view.
