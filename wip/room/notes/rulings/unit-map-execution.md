---
name: unit-map-execution
description: 8 Dec — the unit view is where work is done (only that room, no daily plan); rounds 1–4 of the unit map on the canvas Unit page and the owner's rulings on each
metadata:
  type: feedback
---

On 8 Dec the owner set the rule: the unit is where work gets done. Tapping a task on Home (or Go in on a room) opens the unit view. It draws only the room you went into: no other rooms and no daily plan. Pens and stalls appear only here, never on the Home map ([[home-map-and-plan]]).

Board `UnitMapHomeLook` is on canvas page `unit` (x 0, y 3200; note `unit-map-title` at y 2900). It is built by the scratchpad script `scripts/buildunit.py` from `unit.js` and `unit.css`, and uses Home round 14's look. It has seven phones:
- U1: Try it.
- U2: Go in with no task.
- U3: the C·D alley.
- U4: a group pen one level in.
- U5: a sow with three answers.
- U6: counting a loose pen.
- U7: later.

Ideas taken from Zhaoxu, not his look ([[zhaoxu-ideas-not-style]]):
- Pins only where there is work.
- Lane counts, with the next alley at the edge.
- Doors and alleys drawn.
- Progress to the target in the card.

Owner on round 1 (8 Dec): "I dont like this at all", "definitely not good". The page is for execution, so it must be clear and clean. His rulings:
- Liked in Zhaoxu's: the pins, the generous spacing and bigger pens, pens needing a check clearly marked with no explosion of colours, the overall cleanliness.
- Disliked in Zhaoxu's: search bar at the top and common actions like back at the top; in the aisle view, number tags everywhere, so it is not scannable.
- The map is for routing and navigation and for showing which pens need attention for the task. Recording happens in a drawer.
- A single stall: tap it and the check drawer opens directly with that pig and task. A group pen: you go in first, then the same tap.
- The aisle view stays (one aisle, pens both sides), with pens bigger.
- Base it on Home's design language; find a middle ground with Zhaoxu's version, don't deviate far.

Round 2 board `UnitMapClean` (page `unit`, y 4900; note `unit-map-2-title` at y 4600; scratchpad `scripts/buildunit2.py`, `unit2.js`, `unit2.css`; eight phones V1 to V8):
- One mark on the map: a white pin, "place | what waits" (B03 | 7, or C05 | 0685 for a single stall). Picked = dark pin + ink outline.
- A pen with nothing due is its code alone. Sows outside the task show no tag. Checked = pale green wash + tick.
- No blue anywhere on the map.
- The top only names the lanes and what is left in each.
- Search, scan and ··· sit in the drawer above the task card. Back and the other-aisle chip float above the drawer.
- The map stays where the worker walked to when the drawer changes.

Round 1 (`UnitMapHomeLook`) stays above it to compare.

Owner on round 2 (8 Dec): "a bit bland", and it missed the point of the zoom. His rulings:
- The zoom stays, and must be smooth. Zooming into the aisle brings up more detail, so a worker can read each sow while walking, without tapping her.
- Search sits on the map, not in the drawer (still at the bottom; he dislikes top search and top back).
- Only In heat and Signs get a mark. Not in heat needs no explicit mark.
- Under the ID show the most important fact for the heat check, not status and place (redundant).
- The walk arrows must be there so workers can traverse.
- He asked what Zhaoxu's look is called and wants a middle ground with ours. My answer: a drawn floor plan (indoor wayfinding map): plan conventions (door arcs, hatching, dotted aisle), floating pins with stems, sage monochrome with one dark accent, heavy numerals.

The built Android heat check (origin/main `android/features/heatcheck`, `model/Rules.kt`, `ui/Panel.kt`) already works this way: you stand at a sow; In heat and Signs are the only answer buttons; Next means "not in heat"; ↓ Back and ↑ Next step along the side; at the far end Next reads "Turn round" and the room turns with you; in a pen the last step reads "N loose". Check that code before redesigning the heat check's interaction.

Round 3 board `UnitMapWalk` (page `unit`, y 6600; note `unit-map-3-title` at y 6300; scratchpad `scripts/buildunit3.py`, `unit3.js`, `unit3.css`; eight phones W1 to W8):
- One map at three depths (room fits whole, aisle fills the width, group pen), one glide between them; detail fades in with the zoom.
- A stall still to check is white and lifted at every depth; In heat green, Signs amber; everything else flat.
- In the aisle a sow in the check shows her tag and one fact (days since weaning, service or last heat, or "Signs yesterday").
- Drawer while walking: ↓, tag with the fact under it, ↑; then In heat (green) and Signs. Task card shows the number left big and in heat against target.
- Back, search with scan, and ··· float on the map above the drawer.
- Plan-drawing touches on Home's colours: dotted aisle, door arcs, hatched loose pens, pins with stems.
- Not built in the prototype: the room turning at "Turn round" (it shows a note).

Rounds 1 and 2 stay above it.

Owner on round 3 (8 Dec), his rulings:
- No widest view that shows the whole room. Like Home's map, the zoom-out stops where pen numbers still read; the worker pans.
- I had deleted the built app's Stalls | Loose tabs for group pens with stalls. They stay (built: `ui/Headings.kt` PenHead, `ui/Panel.kt` Loose: loose sows as keys two to a row, tick then In heat / Signs, Identify | Count, the button passes the rest).
- The task itself is a hover (a floating card over the map), not a drawer.
- Workers switch between the room's tasks inside the unit, "like picking out from a todo list", without going back to Home. He asked for Mobbin research, flow mapping and a few versions.
- The top must show the unit/room they are in, so they can exit it.
- The back button beside search must read as "about the drawer and the map", never as back to Home.

Round 4 board `UnitMapFlows` (page `unit`, y 8300, 3210 x 2790; note `unit-map-4-title` at y 8000; scratchpad `scripts/buildunit4.py`, `unit4.js`, `unit3.css` + `unit4.css`, check script `scripts/clickunit4.cjs`; published as artifact version 1796715865-c1bf). What it draws (my design calls, awaiting the owner):
- Six flows on the board: in by a task, in by Go in, switch, come back (Continue), finish (Next here), leave.
- Top left: "‹ Gestation 2" names the room and leaves it; the only ‹ on the screen. Inside a pen the top is the pen's name with Stalls | Loose.
- The round button beside search never leaves the room: ✕ while a drawer is open, a zoom-out mark when zoomed in, absent at the widest view.
- Widest view at scale 0.68: every pen and stall number reads; lane headings dropped (duplicated the codes). Dark chips count work off the screen (up/down on the alley, left/right at the top right), after the built app's Beyond chips.
- Task switching, three versions: A the card opens into "Today here" (Home's list: Now, Continue, Start, Done; my recommendation), B named chips on one line, C swipe the card. Mobbin references: Spotify/Apple Music queue, DoorDash Dasher "Current task" rows, Uber Eats chips, Jobber visit cards.
- Tags are six digits here ([[tag-format-unknown]]).
- Not built: Room jobs and Pregnancy check only mark their pigs (a note says they have their own page); Turn round still a note.

Owner on round 4 (8 Dec): version A chosen (the card opens into the list). Corrections, made in place on the same board:
- A stall's card is laid out like the built app's: tag top left, pen number top right, status or description on its own full line under them. This leaves room for longer statuses.
- Cards get more height so they do not look crammed (stall pitch 58 to 72 in the fixture).
- Show the last four digits of a tag on cards and keys.
- Pins must sit centred in their pen (mine sat high: a hidden caption and the stem still took room). `scripts/clickunit4.cjs` now checks pin centring.
- My call: at the widest view the pen number sits in the middle of the stall so it still reads when the screen edge cuts a lane; it moves to the top right as you zoom in.

Owner on round 4, second pass (8 Dec), made in place on the same board:
- The drawer shows only the last four digits too: a tag may be 15 digits long. Tapping the number opens the pig's profile. Leave that as a placeholder; the profile is not ours to design yet.
- The walk's arrows are always a pair: left and right along a row of stalls in a pen, down and up along the alley. Never mixed, and never pointing down because the next pig is in another row (owner corrected my per-target arrows the same day).
- Say "pigs", never "sows", in counts and captions on the map: the unit does not show what type of pig is in a pen.
- No Loose pin or count inside a pen. The Stalls | Loose tabs already carry it, and a pen laid out in rows would have no room for it.
- Group pens are drawn tighter: the walkway between the two stall rows was taking too much space.
- Support a group pen with stalls in the middle as well as along the walls, and draw both kinds. The middle stalls stand parallel to the wall rows (two rows back to back). I first drew them turned sideways; the owner said that makes no sense and such a pen should not exist.
- Neighbouring group pens must read as separate pens at the widest view; a pen with many stall rows looked like one massive pen with its neighbours. Now: a wider gap between pens (24) than the walkway inside one (18), and a firmer pen outline.
- My call: every stall row is numbered left to right, so the right arrow moves right.

Owner on round 4, third pass (8 Dec): the dark count chips for work off the screen ("6 ›") stay as they are. The "2 more" task switcher is out. He asked for a plan and another round on the bottom task card:
- The task card shows the task's name with an ✕; ✕ brings up the room's to-do list. He suggested the list show just names.
- A task can be marked done for this unit from the card.
- The task overview is back: the card expands for more information, and the bottom may take more space.
- Tasks have sub-tasks (Morning check: monitor, treat, feed change), each with its own overlay on the map; switching between them must be easy and not confusing.

Round 5 board `UnitMapTask` (page `unit`, y 11690; note `unit-map-5-title` at y 11390; scratchpad `scripts/gen5.py` makes `unit5.js` from `unit4.js`, plus `unit5.css`, `scripts/buildunit5.py`, `scripts/clickunit5.cjs`; 14 phones). Awaiting the owner. What I drew:
- One white card at the bottom in three sizes: the to-do (no task open, names only, done ones ticked and sunk), the task card (name, ✕, one line of what is left), and the same card grown into its overview.
- Overview after Farrowing's Task overview and End task: one bar over the task's pigs, a row per answer (In heat with target, Signs, Not in heat, To check), then Done here.
- Done here with pigs left asks once. Drawn: Heat check passes them as not in heat (as Done does for loose pigs in the built app); Morning check leaves them not done. This is a product rule, flagged for the owner.
- Parts are a segment on the card (the Stalls | Loose control): Monitor | Treat | Feed with counts; ✕ always closes the whole task; the to-do lists Morning check once.
- Open: to-do as rows (my pick) or two across; what Done records for what is left.

Round 5 feedback (owner, 8 Dec): the tappable "38 to check" line that expands, the "38 not checked / Keep going / Done here" question, and the unlabeled "Amoxicillin, Meloxicam" line above the segment were "very strange". The owner's words, as rules for the task card:
- A task's jobs are chip toggles in a side-scrolling line: small icon + name + number. Tapping one changes what the map shows. Some jobs are only a look, some are work.
- Agents can add custom jobs there (measure a backfat sample; check water, which is only a text reminder).
- Marking done must be easy: tap the whole card, the details come up, tap Done, and it is done. No swipe needed, no question. The worker can come back and continue.
- The details close by swiping down or by the drawer's own ✕, which must not be confused with the task's ✕.

Round 6 board `UnitMapChips` (page `unit`, y 14640; note `unit-map-6-title` at y 14340; `scripts/gen6.py` makes `unit6.js` from `unit5.js`, plus `unit6.css`, `scripts/buildunit6.py`, `scripts/clickunit6.cjs`; 13 phones). Published 8 Dec, awaiting the owner. My calls in it (not yet agreed):
- Chips sit inside the card under the name; one on at a time, none on = every job's pigs; a ticked job's chip goes quiet.
- The card's line is the task's ("5 jobs to do") and does not repeat the chip; only a reminder's words replace it.
- The details are the same card grown into a full-width drawer; jobs are rows you tick; Done here is one tap; a done task reopens from the to-do and has "Mark not done".

Round 6 feedback (owner, 9 Dec), as rules:
- The unit view is only about unit interactions, not a task's own interaction. What a task shows in its details belongs to the task. Heat check's details = the archived Job KPIs board (I moved it from Archive to the Heat check page, y 3940, note `heat-kpis-title`).
- In the details, a job can be both selected (shown on the map) and marked done.
- A prescribed treatment is a task of its own, never a job inside Morning check; Treat inside the unit is ad hoc. The owner asked to reason from how farms run medication.
- "To do here" is liked ("clean"). Cap it at four rows; more scroll or swipe.
- Heat check does not ask the worker to mark every pig, so the app cannot know it is done: no "to check" count, no auto "All checked".
- A card that opens with a tap must not show the drag bar.
- Ad hoc actions were missing from the unit and are in its scope.

Round 7 board `UnitMapUnit` (page `unit`, y 17590, h 3760; note `unit-map-7-title` at y 17290; `scripts/gen7.py` makes `unit7.js` from `unit6.js`, plus `unit7.css`, `scripts/buildunit7.py`, `scripts/clickunit7.cjs` with `scripts/runs7.js`; 13 phones). Published 9 Dec, awaiting the owner. My calls in it (not yet agreed):
- To-do: vertical scroll with edge fades (pages of four with dots drawn as the alternative).
- Card: name + small arrow (as a pig's tag), no bar. Drawers keep the bar, tint + white cards + small labels.
- Details: job row = two targets (row shows it on the map and closes the drawer; ring ticks it).
- Done here is the worker's word; a task that records every pig ends itself on the last record.
- Treatment (doses due) and Transfer are their own to-do tasks; Morning check keeps Monitor, Feed and the agent's jobs.
- Actions: the round button beside the search; scope = where you stand. Room: sheet, pick the action, then "Which pigs" on the same map (tap to pick, Continue). At a pig: the sheet is for her, status actions greyed in place, the action opens for her and returns. An open task stays open under an action. Tiles (General: Treat, Move, Note, Death; by status: Heat, Mating, Abortion, Return) stand in for the Actions inventory.

**Round 7 feedback (owner, 9 Dec), rules going forward:**
- Actions: ··· is the action button in any task. A tap makes the bottom task card disappear and become the Actions drawer; no shade, the UI above stays exactly the same.
- Round 7's Actions sheet "looks terrible" and had far too few actions: it needs many more, and a much better design.
- After an action is tapped, the bottom becomes the selection card: guides when nothing is selected ("Select pigs for treatment", "Select pigs for move"), then says how many are selected.
- Orientation was missing: users must be able to turn the room 180°. They orient by the doors; a room may have two, so they choose which entrance to be oriented to.
- "Use a less noisy bold for the ID number" (said mid-round).

**Round 8** is board `UnitMapActions.dc.html` (Unit page, y 21650, under round 7; scratchpad `scripts/gen8.py` builds `unit8.js` from `unit7.js`, plus `unit8.css`, `scripts/mk8.py` → `scripts/buildunit8.py`, `scripts/clickunit8.cjs` with `scripts/runs8.js`; 14 phones). Published 9 Dec (version 1796789622-c248), awaiting the owner. My calls in it (not yet agreed):
- Actions drawer: docked, no shade, map still pans and zooms; closes by ✕, the button again, a swipe down, or a tap on a pig. Twenty inventory actions in five areas of four (Health, Pigs, Breeding, Measure, Loss), Home's area hues on the icons only; two areas show, the rest scroll.
- One flow: an action always asks which pigs; scope is always the room; the pig you stood at comes in already picked if the action fits her (no greyed tiles, no separate pig sheet). Only pigs the action fits lift.
- Selection card: line 1 "Select pigs" then "3 selected", line 2 what for ("for treatment"); Continue grey until one is picked. Open: picking a whole pen in one tap.
- Doors: named for where they lead, drawn at the end they are on; door button beside the room's name (not by the thumb: it covered stalls there) asks "Which door are you at?"; a door at the other end turns the room half a circle (lanes swap sides, walk order and arrows follow); "Turn round" at the far end of a walk turns it too. One-door rooms have no button.
- ID number: Plus Jakarta Sans 600 with tabular figures instead of IBM Plex Mono 600 (Plex 500 looked the same as before).

Round 8 feedback (owner, 9 Dec, later): likes the icon + word tile layout. But a section can hold more than four actions (health), the list is big and grows (bulk marks by production status: Abortion for pregnant pigs, "mark as breeder"), and **every possible action is shown**, because the action is picked before the pigs. Asked for "a few versions just on actions itself". On orientation: not sure "which door are you at" is how workers orient; think, then TALK (no drawing until agreed, see [[discuss-means-talk]]).

Round 9 (board UnitMapOrder, Unit page x 0, y 25710, w 1394, h 3912; note unit-map-9-title; canvas v 1796796628-69e3; scratchpad gen9.py, unit9.css, mk9.py, runs9.js). Awaiting the owner's pick:
- List now follows the inventory and earlier rulings: 19 actions (Health 5, Pigs 3, Breeding 5, Measure 3, Leaving 3). Round 8 wrongly listed Pregnancy, Mating, Feed and Batch (task-only or not actions).
- A (my pick): one list, cards four across with fixed columns (5 = 4 + 1), a bar of area names that jumps the list and follows the scroll; no labels in the list (the bar says each area once). B: the bar as tabs, one area at a time, no scroll. C: "Any pig" first, then "Only some pigs" with a who-line under each name.
- My call in all three: an action no pig in the room can take is grey in place (greyed-actions ruling). Open: Temperature in Health or Measure; Count with Pigs; grey vs live.
- Orientation thoughts sent in words (a plain turn-round button, map already follows the walk, remember per person per room, doors as landmarks). Nothing drawn.

Round 9 feedback (owner, 9 Dec): **orientation RULED** — a turn the user makes (plain button, no "which door" question), the turn happens by itself when walking, doors are landmarks; rooms can be connected in series, so a door is named for where it leads. **Actions**: two groups, General (daily general actions: equipment faults, feed adjustments, notes...) and a production-gated one that needs a better name; gated actions grey when no pig in the room fits, and when pressed only pigs in that status can be chosen. To-dos saved in [[actions-redesign]] (Count = location recalibration, Identity).

Round 10 (board UnitMapTurn, Unit page x 0, y 29922, w 2302, h 2704; note unit-map-10-title; canvas v 1796797966-c635; scratchpad gen10.py, unit10.css, mk10.py, runs10.js). Awaiting the owner:
- Actions: 22 tiles, one list with the jump bar (round 9's A mechanics; the owner has not said A/B/C in words). Two groups (my pick, the owner's idea): General 14 (health first) | "By stage" 8 with a who-line (Open, Bred, Pregnant, Lactating, Growing, Sows). Alternative shown: three groups (General 9 | Health 5 | By stage 8). Fault, Count, Identity only show a "not designed" note.
- Turning: turn button (U-turn icon) beside the room's name replaces the door button; what you looked at stays in the middle; Next at a lane's end turns the room by itself (no "Turn round" word button); doors Corridor / Gestation 1 / Gestation 3 drawn as quiet names.
- A round 11 would go at y 32926 (29922 + 2704 + 300).

Round 10 feedback (owner, 9 Dec): **"By stage" is a bad name**; put the actions in **one big list, with the special (status-gated) ones in another box with a subtitle** (no bar, no groups). Backfat and Condition did not belong with the gated ones; "Condition" was unclear (the app says "condition" for a health finding) and so was "Care". Names must say what the action is. Nothing said against the turn button, the self-turning walk or the door names.

Round 11 (board UnitMapList, Unit page x 0, y 32926, w 1394, h 1717; note unit-map-11-title; canvas v 1796799241-a7cd; scratchpad gen11.py, unit11.css, mk11.py, runs11.js). Awaiting the owner:
- One list of 17 (health, routine, measuring, leaving by hue; Death last), then subtitle "Only for some pigs" over a box of 5 (Heat, Returned, Abortion, Foster, Breeder) with the status under each name. Drawer 396 tall (three rows and a half).
- Renamed: Condition -> Body score, Care -> Care level. Backfat, Body score and Cull moved to the main list (sows-only is a kind of pig, not a status).
- Open: the subtitle's wording; whether Care level needs its own tile (Symptom already asks the care level).
- A round 12 would go at y 34943 (32926 + 1717 + 300).

Round 11 feedback (owner, 9 Dec): **no big Continue button on the "Select pigs" card.** Once pigs are selected the card gets an arrow; tap the card to go into the action's form, ✕ to exit. (No answer yet on Care level or the subtitle.)

Round 12 (board UnitMapGo, Unit page x 0, y 34943, w 1394, h 1654; note unit-map-12-title; canvas v 1796800040-b714; scratchpad gen12.py, unit12.css, mk12.py, runs12.js). Awaiting the owner:
- The card is one line (72 high, the task card's parts). None picked: "Select pigs / what for", not tappable. One or more: "N selected", a dark 44px circle with an arrow before the ✕, and the whole card opens the form. My call: a dark circle rather than the small mark beside a task's name, since it replaces the main button.
- A round 13 would go at y 36897 (34943 + 1654 + 300).

Round 12 feedback (owner, 9 Dec): the dark arrow circle beside the ✕ "looks weird", apps don't do that; **the arrow belongs next to the text**, or the ✕ sits by "2 selected". Also asked, as a question to think through (words only, nothing drawn): how door landmarks stay visible from the middle of the room, and whether a door can ever be on the left or right of the screen ("I think only top and bottom because our app presents it as you walk in").

Round 13 (board UnitMapCard, Unit page x 0, y 36897, w 1848, h 1601; note unit-map-13-title; canvas v 1796802237-4b12; scratchpad gen13.py, unit13.css, mk13.py, runs13.js). Awaiting the owner:
- A (my pick): the task card's anatomy. Tile, "2 selected" with the same small chevron a task's name has, sub-line, ✕ at the right; the whole card opens the form.
- B: a selection bar. ✕ at the left by the count, arrow in a quiet 48px rounded square at the far right; no action icon.
- My answer on doors, given in chat, not drawn: the map is locked to the aisles (two views, a half turn apart), so a door in an end wall is top or bottom, but a door in a side wall (rooms in series through the long wall) would be left or right. Proposed for mid-room: a quiet tag pinned to the screen edge the door lies towards, which becomes the door's own name when it scrolls into view. Needs the owner's yes before any drawing.
- A round 14 would go at y 38798 (36897 + 1601 + 300).

Round 13 feedback (owner, 9 Dec): **A, but the title is the action ("Treatment") with "2 selected" as the description, and the › centred on the card, not attached to the title line.** (No answer yet on drawing the door tags.)

Round 14 (board UnitMapName, Unit page x 0, y 38798, w 1848, h 1602; note unit-map-14-title; canvas v 1796803870-f410; scratchpad gen14.py, unit14.css, mk14.py, runs14.js). Awaiting the owner:
- Card: tile, action name as title, under it "Select pigs" then "N selected" (bold number, as the task card's line), ✕ right. Picked: one quiet chevron beside the words, centred on the card's height; the card opens the form.
- My calls: the tile "Treat" renamed "Treatment" so tile and card say one word; phone 4 asks whether the task's own card (Heat check ›, arrow on the name today) should centre its arrow the same way. Not applied to the task card elsewhere.
- A round 15 would go at y 40700 (38798 + 1602 + 300).

Round 14 feedback (owner, 9 Dec, on the "Heat check" card of phone 4): "Is this the ad hoc heat check or the task heat check? These are completely separate things. The task heat check would not look like this, and the ad hoc heat check will also not look like this." So the round 6-8 task card is NOT an agreed look, and must not be used as the pattern other cards match. What each should look like is not yet said; I asked. My reading (unconfirmed): ad hoc heat is a walk with an answer per pig, not select-then-form.

Owner, 9 Dec (later), asking to consolidate and redraw the task side: not satisfied with (1) the heat check detail page, (2) the bottom bar for tasks, "it looks too much like the actions right now", (3) Morning check's toggles that overlay different information on the map, (4) how Morning check gets completed: users won't know to open the details, tick everything and press Done here. Facts he gave: workers most likely come in from Home's daily tasks and land in the task's view immediately; the tabs just show the different things to be done; in the daily plan a user can tick off the entire room as morning check done. "Think about all the user interactions and flows. Plan this out and redraw."

Round 15 (board UnitMapTasks, Unit page x 0, y 40700, w 2756, h 3883; note unit-map-15-title; canvas v 1796806095-139b; scratchpad gen15.py + scripts/p15/*.js|css, buildunit15.py, runs15.js, asm15.py; 13 phones). Awaiting the owner. My calls in it (not yet agreed):
- One mark for done, a ring (as Home's plan has): on each to-do row, on a task, on each job. Tap = done, tap a full ring = back to what was ticked before. It fills as pigs are recorded. Dashed = fills only by records, not tappable (Backfat job; Pregnancy check, Treatment, Transfer).
- Task bar = head (small tile, name › opens the task's page, status "1 of 4 done" / "Day 2 of 3", ✕ to the to-do) + rows that each end in a ring. Morning check: its jobs are the rows (tap a row = only its pigs on the map, again = all; ring ticks it); the last ring ends the task and the to-do comes back. Heat check: one row ("3 in heat / target 5 · 2 signs"), ring = this round done here.
- No details drawer, no Done here button, no chips in A. The task's details are its own page pushed in from the right (Back): hero figure with target bar, rooms this round, About (How to do it, Runs, Last check), "End heat check…" → End task placeholder.
- To do here keeps the plan's order; done tasks keep their place with a full ring (no sinking).
- B, drawn to compare: jobs as tabs (All first) and one row for the tab that is on. Costs named on the board: A's checklist is 270 high (about five stall rows of map left).
- A round 16 would go at y 44883 (40700 + 3883 + 300).

Round 15 feedback (owner, 9 Dec): **"we've been approaching this incorrectly."** Morning check is one walk over the map, not a toggle between Feed / Monitor / Backfat / Water.
- The map only shows THAT a pen needs a look, never which kind of job is linked to it.
- The worker taps the pen; inside the pen we show the details of what to do there. While walking they use Actions for anything ad hoc.
- Three kinds, to be told apart cleanly: (1) know-about (Monitor): nothing necessarily to do or record; (2) requests that return data (Backfat measurement): filled in explicitly, marked done automatically when filled; (3) a room-wide ask (Water): one check for the room, never a tap per pen ("too tedious").
- To complete the task the worker marks things off as done; the ones that need feedback mark themselves.
- Said as "let's think about the user experience": I answered in words with a proposal (a pen's mark clears when opened, a request's when filled; room asks on the bar; one ring for the whole check) and asked before drawing. Round 15's job rows/tabs and per-job rings are therefore superseded for Morning check.

Round 16 (owner said "Yes, draw it" to the proposal; board UnitMapLook.dc.html — NOT UnitMapWalk, that name is round 3's board — Unit page x 0, y 44883, w 2756, h 2682; note unit-map-16-title; canvas v 1796809296-7c26; scratchpad gen16.py + scripts/p16/*, mk16.py → buildunit16.py, runs16.js, asm16.py; 11 phones). Awaiting the owner. My calls in it (not yet agreed):
- Map: a pen with anything waiting is white and lifted (Heat check's "waits" look) with tag + her status line; never the kind. A looked-at pen lies flat, tag stays, still opens.
- Pen drawer (no Next arrows: map is the way to the next pen): tag › profile + status, pen code chip, then rows. Note = icon, name, words, nothing to press. Request = name + dark "Measure ›" button; filled → "17 mm ✓".
- A notes-only pen clears when opened; a request's pen when its value is in. Tapping a group pen goes in with the first waiting pig's drawer up.
- Bar (176 high): head (name › page, ✕), row "N pens to look at" + the one ring (arc fills as pens clear; never auto-finishes), then plain lines: the room ask ("Check every drinker in C and D") and each request's progress ("Backfat 2 of 5 measured", green tick at 5 of 5). "From the agent" tag only on the task page.
- Ring tapped with requests open: nothing blocks; toast "Morning check is done here. 4 backfat not measured". Where open requests go next = owner's call (asked on the board).
- Task page gains "In this room today": every part by kind (3 pens / 0 of 5 measured / Whole room).
- Assumed: a feed change is a note. Check the board height by building tall first (a too-small H squeezes the flex column and labels overlap captions).
- A round 17 would go at y 47865 (44883 + 2682 + 300).

Round 16 feedback (owner, 9 Dec): the bar (name row, "10 pens to look at" + ring, two small lines) is "not visually readable... what is up with all this hierarchy". New working mode: [[png-first-one-part]]. Rulings and corrections:
- "To do here" (the room's list of tasks) exists ONLY when the worker does a room-by-room task. Coming from Home into a specific task: they see that task, tap Done, and Done takes them BACK TO HOME (not to a to-do).
- First map every entrance; assign what shows where ("we're showing everything everywhere"). Home, tapping a unit: a really high-level overview, few details. The unit (execution) page: the bottom shows MORE detail, "maybe more like round 15, where we list out all the things users need to be wary of".
- REVERSES round 15 feedback's "never which kind": the map SHOULD mark where each thing is and what it is (a monitor pen, a feed-change pen, a backfat pen), so that walking the pens the worker knows "I need to open this pen up and do this".
- Focus now: Home → a specific task (Morning check) → what the unit page shows.

Round 17 (PNG only, NOT on the canvas; scratchpad gen17.py + scripts/p17/, mk17.py -> buildunit17.py, proto/UnitSolo.dc.html, out/morning-check-panel.png; start codes solo, solo:near, solo:some, solo:open). Morning check in from Home, one part = the bottom panel + pen marks, built from [[old-job-header-reference]] after a Mobbin search. Awaiting the owner. My calls:
- Panel = the old job card at the bottom (126 high): green tile, bold name, ONE description line that carries the room-wide ask ("Check drinkers in C and D"), Done button (green, where the old ✕ was; Done -> back to Home). Under it one sage strip counting what is left per kind: "3 Monitor · 3 Feed · 5 Backfat" with each kind's hue icon; counts fall as pens are seen/filled. A tap opens the strip into three rows with the words (242 high).
- Pens carry the same hue icons: far view = small icon tiles left of the pen code; aisle = icon + the specific words (Lame · day 2 / 2.5 to 3.0 kg / Measure backfat), two kinds = both icons + "2 things"; seen pens lie flat with muted icons.
- Hues reuse Actions' kinds: health (Monitor), routine (Feed), measure (Backfat).
- Entrances as I mapped them for him: Home plan -> a task in a unit (this panel; Done -> Home); Home -> tap a unit (high-level overview on Home, no details); room-by-room work (only there: "To do here"); Actions (ad hoc).

Round 17 feedback (owner, 9 Dec): "this seems better". But: no greenish (sage) background inside the card; a pen with several things shows ICONS ONLY, all of them, capped ("say six") then "+2"; "why is Morning check at the bottom?"; the description "Check drinkers in C and D" was not understood ("what is that?"); the expand chevron sat in the Monitor row and read as "expand Monitor" - "very confusing". Asked for a few versions.

Round 18 (PNG only: out/morning-check-three-versions.png; gen18.py + scripts/p18/, mk18.py -> buildunit18.py, proto/UnitSolo3.dc.html; start codes solo[:near][:many]:V1|V2|V3). Awaiting his pick. All white with hairlines, nothing opens or shuts, the drinkers ask is a kind of its own ("C, D / Drinkers" tile, or a "Water / Check every drinker in C and D / Whole room" row):
- A (V1, my pick): the top-left chip says "Morning check" over "Gestation 2"; bottom card = four tiles (icon, number left, word) + full-width Done (144 high).
- B (V2): bottom job card = tile + name + Done, then the four tiles (148 high).
- C (V3): bottom job card + four rows with the words (277 high).
- Pen marks: one thing = icon + its words; several = icons only at 20px, five at most close up (4 + "+n" beyond; six would need smaller icons - told him), two at most from far (1 + "+n"); the pen number stays near the middle from far because the screen edge cuts the lane.

Round 18 feedback (owner, 9 Dec) = RULING for a task entered from Home: "done > opens up the check list users can look at the list and complete as a whole. the bottom section should act as a legend for users browsing." So the bottom card is a LEGEND (the marks and their words, no counts, no progress), and Done opens a checklist that is read and then completed in one press (no per-row ticks).

Round 19 (PNG only: out/morning-check-legend-checklist.png; gen19.py + scripts/p19/, mk19.py -> buildunit19.py, proto/UnitLegend.dc.html; start codes solo[:some]:L[:check]). Awaiting his reaction. My calls: task name on the top-left chip over the room (version A); legend = Monitor, Feed, Backfat, Drinkers (icon + word, 112 high with the full-width Done); checklist = drawer on the tint, title + room, one white card of four read-only rows (icon, name, one line, right: "3 pens" / "0 of 5 measured" / "Whole room"), one green "Mark done"; same names in legend and checklist. Open: Drinkers is in the legend but has no mark on the map; whether unmeasured backfat blocks Mark done.

Round 19 feedback (owner, 9 Dec, pointing at version B's card): the card must still show the task ("Morning check") with Done, and Done carries a › because it opens the checklist. And: never design for a fixed number of things - "what if there is 6, what if there is only 1, what if there is none and users are just doing the walk". Apply to every panel: show the 0 / 1 / usual / many cases before sending.

Round 20 (PNG only: out/morning-check-any-number.png; gen20.py + scripts/p20/, mk20.py -> buildunit20.py, proto/UnitLegend2.dc.html; start codes solo[:some]:M[:k0|k1|k6][:check]). Awaiting his reaction. Card = tile + "Morning check" + green "Done ›" (top chip is the room again); under a hairline the legend names only the kinds this room has today: 1-3 left-aligned, 4 spread on one line, 5-8 split over two lines (6 = 3+3); none = no legend, card is the head alone (72 high) and a plain Done (no arrow) ends the walk and returns Home. Checklist grows a row per kind (six = 538 high).

Round 20 feedback (owner, 9 Dec) = RULING for the checklist: things whose completion we track (data comes back: backfat, score, weight) show their count as "0/5"; things we do not track (monitor, feed change, drinkers) are ticked off by the worker, one at a time, in the list that Done opens. (This replaces "no per-row ticks".)

Round 21 (PNG only: out/morning-check-checklist-ticks.png; gen21.py + scripts/p21/, mk21.py -> buildunit21.py, proto/UnitChecklist.dc.html; start codes solo:M[:k6][:mid]:check). Awaiting his reaction. Tracked row = read-only, bold count "2/5", a small green tick before it when full; untracked row = the whole row is the button, a 28px ring on the right that fills green; the pen count moved into the row's line ("3 pens · lame, off feed, thin"). Mark done stays enabled whatever is ticked (my call, not ruled).

Round 21 feedback (owner, 9 Dec): "marking done is only for those tasks that do not explicitly need to be completed" - Mark all done ticks only the untracked things; asked how to deal with tracked ones not completed. And: copy the colour choices of Archive "MAIN · Unit: walking a unit and doing a job" (UnitMain.dc.html) and how it draws drawers (title in the middle, background colour).

Old Unit main look (sampled from its screens): page and drawer #f6f7f1; white cards with a hairline (#e6e9e0), dividers #ebede7; labels #657060 small sentence case over the cards; main button and ticks INK #20291f (not green); square ticks radius 8 ("no circles or capsules"; radii controls 12, floating 16, cards 18); drawer = handle, then a white bordered square close mark on the left, title centred 17px, confirm on the right; scrim neutral ~30%; job tile #dcebd3, close mark square #eef1e7.

Round 22 (PNG only: out/morning-check-old-look.png; gen22.py + scripts/p22/, mk22.py -> buildunit22.py, proto/UnitOldLook.dc.html; start codes solo:N[:k6][:rec|mid][:alltick|onlyw|full][:check]). Awaiting his reaction. My proposal for unfinished tracked things: they simply stay open. Checklist has two groups, "To record" (count; an unfinished row has a chevron and opens the map on only its pens, card = kind + "2 left" + close mark) and "To tick off" (square ticks) with "Mark all done" under it. Mark all done ticks the untracked; if something counted is still open the drawer closes and the legend and map show only what is left (legend lists open things only, counted ones with n/m; legend max three across, 4 = 2+2); the check ends only when nothing is left, then the card is the name + a plain Done that returns Home. Not ruled: a pig that cannot be measured (no skip designed); whether Home shows the check as still open.

Round 22 feedback (owner, 9 Dec): if the counted entry has a number in the legend, give every entry a number; a line holds TWO entries and more things add lines, the card growing upwards; he sees no real case of 8 things but asked to try a lot. (No objection to the old-board colours, the drawer frame, or the stay-open proposal; the skip question went unanswered - do not re-ask.)

Round 23 (PNG only: out/morning-check-legend-numbers.png; gen23.py, mk23.py -> buildunit23.py, proto/UnitLegendN.dc.html; start code adds k8). Legend = two columns, each entry icon + word + bold number: counted "2/5", uncounted the number of pens ("3"), the room-wide ask its lanes ("C, D"). Card heights 159 (4 things), 195 (6), 231 (8); the eight-thing checklist is 730 high and still fits the phone.

Round 23 feedback (owner, 9 Dec) = RULINGS on what Morning check holds: (1) there is no "Drinkers" kind; it is a CUSTOM ASK, normally just a block of text, and the worker must be able to tap into it to read it. (2) Custom asks have no targeted pen. (3) Counted requests are the same: backfat, score are almost always "sample 5 pigs" - no targeted pens, the worker picks the pigs. So only know-about things (monitor, feed change) sit on pens.

Round 25 (PNG only: out/morning-check-requests.png; gen24.py + gen25.py, scripts/p24 + p25, mk25.py -> buildunit25.py, proto/UnitRequests.dc.html; start codes solo:N[:rec][:near:pick|ask|check|k6|a2|a0|m2]). Awaiting his reaction. Card = head (Morning check, Done) + one 48px line per request (counted: icon, "Backfat · any pigs", 2/5, chevron -> the existing Select pigs card, picks count towards it; custom ask: icon, its text on one line, chevron -> a drawer with the whole text, who and when, Mark done) + a legend only for what is marked on pens (Monitor 3, Feed 3). Checklist: To record = counted requests, To tick off = marks and asks. Ask wording and sender ("M. Jansen") are made up.

**Round 25 feedback (owner, 9 Dec):** pointing at the request lines on the Morning check card (Backfat 2/5, the ask, Weight 1/3): "lets beutify this a bit". No structural objection to requests as lines.

**Round 26 (9 Dec, PNG only, awaiting owner):** three looks for the request lines, engine `unit26.js` (`st.rv` A/B/C, start tokens `rvA`/`rvB`/`rvC`), board `proto/UnitLines.dc.html`, PNGs `out/request-lines-close-up.png` and `out/request-lines-three-looks.png`. A = two-line rows (name + "Any pigs", count on the right; ask = its text + who and when), 32px tile under the task tile, text aligned with the task name, dividers inset. B = same rows with marks (pips) instead of the number. C = tiles on one scrolling line (card height fixed). My pick is A (my judgement, not the owner's).

**Round 26 ruling (owner, 10 Dec): "Lets go with A".** Request lines on the Morning check card = two-line rows: counted request = name + "Any pigs", count n/m on the right, ›; custom ask = its text on one line + "who · when" under it, ›. A is now the default in the engine (`unit27.js`, `rv0` gives the round 25 look); whole part re-rendered with A: `proto/UnitRequestsA.dc.html`, `out/morning-check-requests-look-a.png`. POSTED 10 Dec on the owner's "post it to the canvas": Unit page, board `UnitMapRequests.dc.html` at y 47865 (1394×2046), title note `unit-map-27-title`, canvas version `1796882767-861a`. Next free row on the Unit page: y 50211.

**Round 27 feedback (owner, 10 Dec, after it was posted):** flows are missing because we only thought of entering from Home. A worker who enters the room in free flow and starts a task must be able to close it, and to minimise it; asked whether that differs by entry. Then ruled: the checklist drawer ("Morning check / To record / To tick off / Mark all done") IS the details; minimised it should be "just icons and number", "that way the separation of feature is clean so we dont try to [do] everything everywhere". So the request lines on the card (look A, round 26/27) are superseded: nothing but icons and numbers when minimised.

**Round 28 (10 Dec, PNG only, awaiting owner):** engine `unit28.js` (`st.sv`, token `S`; `min` = minimised, `room` = picked in the room; start `sroom` / `sroom:fin` = the room's to-do), board `proto/UnitDetails.dc.html`, PNG `out/morning-check-details-and-strip.png`. Details head = square X left (closes the task), title centred, square arrow right (minimises), as the Home ruling "arrow folds, X leaves". Minimised = one strip, icon + number per open thing (requests n/m, notes = pens, asks = how many), an up arrow, the whole strip opens the details; past four it grows upwards split evenly; nothing special = the task tile and name. The ask is a row in "To tick off" (its text, who and when): the row opens the whole text (Back returns), the box ticks it. My calls, NOT yet ruled: the task opens on its details; X leaves you in the room's to-do from both entries; Mark all done returns to where the task was picked (Home, or the room's to-do); the place label still leaves the room.

**Round 28 feedback (owner, 10 Dec):** minimised must show icon + NAME of the things, like a legend (icons and numbers alone were not enough); the user closes it on the LEFT side, and closing turns the task bar card into a "to do in this unit" bar; coming from Home the top left must NOT say "Gestation 2", it should say back to tasks ("or something, work on copy").

**Round 29 (10 Dec, PNG only, awaiting owner):** engine `unit29.js` (`st.via` = where the task was picked, `st.lmin` = to-do minimised; starts `sroom`, `sroom:home:bar`, `sroom:fin`), board `proto/UnitBar.dc.html`, PNG `out/morning-check-bar-and-todo.png`. One head for bar and drawer: square X left, name centred, square arrow right (up when minimised, down when open). Minimised = head + legend (icon, name, number; two per line, grows upwards). X = task bar becomes the "To do here" bar (same head, no X; arrow opens the list). From Home the top-left pill reads "‹ Today" and the room name sits under the title ("Morning check / Gestation 2"); walked in, the pill stays "‹ Gestation 2" and there is no sub-line. My calls, not ruled: the word "Today"; room under the title; walked-in pill unchanged; opens on details; Mark all done returns to where the task was picked.

**Round 29 feedback (owner, 10 Dec):** comparing the open drawer (tint) with the minimised bar (white) and with the old Actions drawer (sage, title left, X right) and Select pigs card: "why is the color different. this breaks immersion or not? how do other apps do this, is the open drawer always the same color or we should adjust? also we need to unify the headers here. I want you to consolidate all the designs. and move any archived one into a unit archived page."

**Round 30 (10 Dec, POSTED on that instruction, awaiting owner's reaction):** engine `unit30.js` (token `S` = unified; `room` = walked in), board `proto/UnitOne.dc.html` → canvas `UnitMapOne.dc.html`, the ONLY board on the Unit page (x 0, y 0, 1394×4902), canvas version `1796886915-260e`. New canvas page "Unit archived" (id `unit-archive`, right after Unit) holds the 19 earlier Unit rounds and their 37 notes at their old coordinates; the general Archive page was left alone. Mobbin check (Apple Maps, AllTrails, Citi Bike, Klook, Airbnb, Wolt, ClassPass): a bottom sheet keeps ONE surface colour folded and open. My calls, not yet ruled: every bottom surface of the unit is the same docked sheet (tint #f6f7f1, handle, white cards inside), so minimised and open differ only in height; one head everywhere = square on the left (X, or Back one level down), name centred (+ room under it when entered from Today), square on the right only to minimise/open; applies to the to-do, a task (Morning check; Heat check and others get the head over their old rows), Actions, and the pick-pigs card (name, "1 selected >" under it, the middle is the way on). Next free row on Unit: y 5022.

**Round 30 feedback (owner, 10 Dec), REJECTED:** shown the docked strip with the centred head ("Backfat / 1 selected >", X left) next to the old floating cards (tile, name, "n selected >", X right; old Morning check card): "no sneak peak i liked the old one this looks better. dont post onto canvas anything that i havent decided on. you show me first then we update". My reading: no docked strip peeking up from the bottom; small states stay the old floating white card. Posting round 30 was a mistake, see [[png-first-one-part]]. The round 30 board is STILL on the canvas Unit page (not touched since); canvas changes wait for the owner's decision.

**More round 30 feedback (owner, 10 Dec, same sitting):** on the "Heat / 1 selected >" strip: "this i dont like"; on the minimised Morning check (X left, name centred, arrow, legend): "this design i do like"; on the pig/pen drawers (tint sheet, white card, buttons inside): "i dont like card on card style we need to think of a way to unify our conventions. we dont have sneak peak style its just always card click on it we show details". Also asked "why did you change this too?" about the pen view: it was not changed (the old board showed the pick-pigs state, white cards; the new one the Heat check state, grey = not checked; engine output byte-identical before and after round 30).

**Round 32 (10 Dec, PNG in chat only, awaiting owner; round 31 was built but never shown):** engine `unit32.js` built from unit29 (not 30), board `proto/UnitOneCard.dc.html`, CSS root class `w1`. My proposal for the convention, not ruled: the bottom of the unit is ALWAYS one white floating card; no handle, no docked strip, no tint drawer, nothing boxed inside the card (rows flat with hairlines, buttons sit straight on it); a tap opens the same card taller. Head = tile, name, arrow by the text (right = opens, down = folds), X on the right; one level in (an ask) = Back square + centred name. Pick-pigs card and Heat check bar unchanged from before round 30; Actions back to title left + X right. One alternative shown: the minimised head the owner liked on the canvas (X left, name centred, arrow right). This drops the tint drawer of [[surfaces-rule]] for the unit's bottom card; owner has not confirmed that.

**Round 32 feedback (owner, 10 Dec):** pointing at the round 32 alternative head (X left, name centred, arrow right, legend under it) and the archived Job header board (tile, name, description, X; a sage strip with progress): "lets see if we can create a middle ground between these two versions. centered Task name and use the bottom color to display the legend or the status". Also asked why the pen page background differs between old and new boards: the map page went from sage #e4ebdb to off-white #f6f7f1 in round 22, when I copied the old Unit main colours at his request (my reading that the page colour was part of that); he has not said whether the sage should return.

**Round 33 (10 Dec, PNG in chat only, awaiting owner):** engine `unit33.js` (from unit29), board `proto/UnitStrip.dc.html`, out/task-card-centred-strip.png. Task card = white floating card; head X square (tinted) left, task name centred (room and/or "Day 2 of 3" under it), arrow right only where the card opens; bottom = sage strip (#eef1e7, radius 14, inset 10) carrying the legend (Morning check, grows upwards) or the status row with its ring (Heat check, Pregnancy check). Opened = the same white card with the same head. Pick-pigs card, Actions, to-do, pig/pen controls not reshown in this round.

**Round 33 feedback (owner, 10 Dec):** shown next to the archived Job header board (JobHeaders.dc.html): "this is not on the same level of design as [the job header]. make a few more variants, really try to design this well". The job header is the craft bar for task cards: its measurements are card radius 18, head 50px with a 40px tile (r12), name 18/22 bold, description 13/16 #4f5852, X in a 44px #eef0ea square (r12), strip 42px r12 #eef3ec inset 14-16px, number IBM Plex Mono 17 bold + 13px words, 6px bar #d6e0d0 / #3f7a4c, amber #9a5b12 only for a problem.

**Round 34 (10 Dec, PNGs in chat only, awaiting owner's pick):** static study `proto/TaskCardVariants.html` (not the engine), out/task-card-four-variants.png + close-up sheet. Same head on all (X square, name centred 18 bold, one line under, arrow square). A Ledger (two columns, numbers on one edge), B Bars and marks (counted things get the job header's bar, looked-at things share one line), C Figures first (number over name, four across, six = 3+3), D Two tones (card foot is the colour edge to edge, tile beside the name). Heat check: "3 in heat, bar, 2 signs, ring", target in the description. Nothing in the engine or on the canvas yet.

**Why:** the owner corrected two of my mistakes. I put pens on Home, and I published the unit work on the Home page with the daily plan still showing.
**How to apply:**
- Publish execution screens on the Unit page.
- Never show the plan or other rooms inside a unit.
- When merging canvas.json, re-read the live copy first; the Mobile Main session publishes too.


## Index summary (moved 18 Dec)
8 Dec: a tapped task opens the unit view (only that room, no plan); rounds 1–3 rejected/corrected; round 4 UnitMapFlows: no whole-room view (pen numbers always read), room name at top = exit, task is a floating card, Stalls | Loose tabs kept, switch tasks inside the unit: A (card opens into the list) CHOSEN; stall card = tag top left, pen number top right, status line under, last 4 digits, taller; drawer = last 4 only + profile placeholder, arrows always a pair (left/right in a pen row, up/down in the alley), pens visibly apart, say "pigs", no Loose pin in a pen, middle stalls parallel to the wall rows; round 5 UnitMapTask (task card: ✕ to the to-do, overview, Done here, parts as a segment) awaiting owner; round 5 rejected as strange; round 6 UnitMapChips corrected 9 Dec (unit = unit interactions only; prescribed treatment is its own task; heat check has no "checked"; no bar on a tap card; to-do caps at four); round 7 feedback 9 Dec (··· swaps the bottom card for a no-shade Actions drawer with many more actions; "Select pigs for…" card; orient by doors, turn 180°; calmer ID bold); round 8 feedback: show every action, sections can exceed four, orientation to be talked through; round 9 feedback: orientation ruled (turn button, walk turns itself, doors = landmarks named for where they lead), Actions = General + a stage-gated group; round 10 feedback: 'By stage' is a bad name, one big list with the special ones in a box under a subtitle, clearer action names; round 11 feedback: no Continue button, the Select pigs card gets an arrow and is the way into the form; round 12 feedback: arrow next to the text, not a circle by the ✕; round 13 feedback: A, action name as title, count as description, › centred on the card; round 14 feedback: task card was never agreed, tasks and actions looked alike; owner asked to consolidate the task side (bar, Morning check jobs, completing, heat details); round 15 feedback: Morning check = ONE walk, map shows only that a pen needs a look, details inside the pen; three kinds (know-about, data request auto-done, room-wide ask); round 16 rejected (bar unreadable); now: Home → specific task → Done returns to Home, To do here only for room-by-room, map marks each kind, bottom lists the details; door tags: talk first


## Index summary (moved 18 Dec)
8–9 Dec: tapped task opens the unit view; rounds 1–16 feedback (stall card, Actions drawer, orientation, task card); now Home → task → Done back to Home; detail in file
