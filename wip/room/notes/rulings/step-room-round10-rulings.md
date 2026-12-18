---
name: step-room-round10-rulings
description: "12 Dec owner rulings on the unit page inside a step, rounds 9 to 12 (green panels, Finish, primer with why/target/progress, tick vs › form, no pen number repeat, feed curve vs deviation in Monitor)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: d8fb9968-6b8a-49da-807c-68e937126750
  modified: 2026-12-11T16:55:09.839Z
---

Owner's feedback on round 9 (HomeStepRoom9), 12 Dec, his words condensed. "I think we are on the right direction."

- **Grey, not green** for tinted backgrounds (the Room walk box, the opened panel). Green only where it means something. Reference: his own Service 1 card (To do / To watch) on grey.
- **"Finish", not "Done"**: "users can choose to skip things".
- **Room walk needs little detail**: no "2 / 12 done", no progress bar on its card; "just a finish, and inside the finish we don't make them tick off anything".
- **Instructions live in the doing**: at the pen/pig the thing shows a clear instruction; tap it for details. Backfat and Feed change "might have more complex instructions". "How to do it" as a bare row in the overview: rethink.
- **Clear split of jobs** between the room list's Room walk box (what it carries) and the walk's opened card: they must not repeat each other.
- **Ending**: "Done means done this round or done today; there also needs to be a place to end the task; make this clear without explicitly saying done today / end the task". My reading: each view's button acts on what that view shows.
- **Heat check overview**: he missed the expected-in-heat timings, suggests a chart; the log shows only the most recent, tap for details; "think about what is the most important for users here".
- **Max height** on an opened card; past it the user swipes up and down.
- **Pen up/down arrows at the very bottom**, "always in the same spot regardless of task".
- **Some tasks are on a pen level**: flows must cover them.
- Process: he stopped the old loop, then asked to continue it over these points, mapping all user flows; subagents may split the work and do UI review ("either you review or you create and subagents review").

Round 10 as drawn (12 Dec, my calls, PNGs sent, then published as a NEW board HomeStepRoom10.dc.html on top of the canvas Home page at y -24626, note home-step10-title, canvas version 1797010459-51ab (republished once: the drawer no longer scrolls); round 9 kept; NOT yet agreed by the owner; work dir scratchpad u/reset/guide20): walk card = header + the room's ask as a note row + Finish; drawer = job rows (title, one how-line that opens numbered steps, button only where something is recorded), then back / where you stand / next at the foot; pen-level stop = the pen's own drawer ("A03, 7 pigs"); end of a lane on the walk = a button naming the next pen (no count); heat overview = "9 in heat / target 12", columns by day (found filled inside a dashed expected column, "4 expected" in words), signs line, box of last round + how it is done, End heat check in its own box ("3 rounds left") with a confirm card; Finish stays on the round's card. Heat drawer has no how-line (my call: it would repeat on every sow).

Owner's feedback on round 10, 12 Dec (his words condensed), and round 11 as drawn:

- **Green is back**: "I liked the green background for this before, let's use that" (the Room walk box); the grey panel under the chart "looks weird". The tinted panels (#eef3ec) are green again; this REVERSES the "grey, not green" line above. Buttons stay neutral grey.
- **Pop-up header**: the back button on the left with a centred title "looks weird, find out why". My finding: no other card has that header; a filled square top-left reads as the card's tile. Round 11: every pop-up has the Job header (tile, name, one description) with the close on the right.
- **Not how-to, but why**: "by instructions I don't literally mean how to do it"; how it is done / best practice "can be inside a ? ... a popup appears ... doesn't need to be that obvious", for everything. What matters at the pen: "backfat for what pigs ... why is this requested"; feed change too needs the reason.
- **Walk rows looked "really cramped"** (title, line and button side by side). Round 11: one block per thing = badge, name with a quiet ?, the reason line; its button full width under it; done = the line becomes the result.
- Round 11 also (my calls): the room's list says for which pigs ("5 first-litter sows"); the chart = tonal track for expected + one bar for found; no how row in the heat overview (the ? is at the sow); only the heat check opens into an overview.

Round 11 = NEW board HomeStepRoom11.dc.html on top (y -31742, note home-step11-title, canvas version 1797046216-22d9), PNGs sent first; rounds 9 and 10 kept; NOT yet agreed by the owner.

Owner's feedback on round 11, 12 Dec (his words condensed), and round 12 as drawn:

- **The room's list is a primer**: for a thing like Backfat he expects "not instructions but why we are doing it and if there are any targets"; "the progress 0/5 should still be there". "For the step we should give users an overview of what to expect inside that room. When they go inside the room it's just click and execute on pens because users have already been primed." The primer must be reopenable during the walk ("we need to find a place for that").
- **"This is a wall of text, you need to make this better"** (my first primer: three text lines per thing). Fix that stood: one row per thing = tile, name, count; one short reason; the target as a value chip; the manager's note as a message bubble.
- **No pen number under the tag** between the arrows ("D04, why shown again when users see it already"); the tag stays because it opens the profile. Don't crowd the top with repeats.
- **Tick vs form**: "for tasks that you can tick off we show the round thing, not the icon of the task"; "we use > so users can enter the form (not designed yet, placeholder)". "I really do not like that there are two massive buttons."
- **No manager's note on the walk card**: "users already should have read it inside the step".
- **Feed (same day, later message)**: a Feed change in the walk is almost always a feed-curve step (sows are not ad lib). A change for one pig (thin at weaning) is ad hoc via an action, a deviation from the plan; workers learn of it through Monitor ("when users open the monitor they see this pig is on a deviated feed plan"); no new step in the walk for it. He asked to think this flow through and research feed plans. Repo already has features/feed-plan (Adjust feed: -50 to +50 % of curve, end date, reason; "feed is guidance, not a task to tick off"): reconcile with a tick-off Feed change before building.
- **Blind comparison**: he asked for a blind run by GPT 6.3 Astra (flows, rules, colours; no screens) to compare, on its own board. Route used: dispatch with a scratch copy of the drive skill's policy holding a tier that names gpt-6.3-astra, on a scratch repo so no PR opens on Sentri-UI.

Round 12 = NEW board HomeStepRoom12.dc.html on top (y -38858, note home-step12-title, canvas version 1797059007-9e25), PNGs sent first (reports/round12/); rounds 9 to 11 kept; NOT yet agreed by the owner. As drawn (my calls): pass rows say what to expect ("6 expected in heat today"); walk card at rest = header + a strip naming what it carries + Finish, the strip opens the primer upward; "?" lives in the reopened primer and in the heat overview's header, never at the pen; pen drawer = 64px rows, round tick or icon + "›", look-only Monitor has neither; Monitor row carries the feed deviation ("Thin · day 3 · feed +15% of curve").

GPT 6.3 Astra blind version (12 Dec): 18 static phones in 12 min, board HomeStepRoom12Astra.dc.html beside round 12 (x 2048, y -38858, note home-step12-astra-title, canvas version 1797059884-9291), PNGs in reports/round12/astra-*.png. Brief pack kept in the session scratchpad only. Its ideas worth weighing (my reading, owner has not reacted): Finish as a small button in the card header so the arrows are always at the bottom; "N items still open · Reopen" plus a next-room button after a walk; the feed adjustment with its end date as its own line in the Monitor row; "Cancel the next 3 rounds?" as the end-check question. Its primer is three text lines per thing (the shape he called a wall of text in my first draft).

Round 13 (12 Dec, my calls after the feed message and the Astra comparison; the owner's stop hook said to keep making versions until the flow holds; NOT yet agreed): board HomeStepRoom13.dc.html on top (y -46082, h 6834, note home-step13-title, canvas version 1797068504-b7f4), PNGs in reports/round13/. Feed at three levels with no new mechanism: a batch's curve step = a line from the feed plan in the primer (the note row with a feed tile for an avatar, "Feed plan · Today"); a few pigs or pens on a curve of their own = stops with a round tick ("Thin-sow curve"); one pig off her curve (an action, earlier) = a value chip on her Monitor row ("+15% · 5 days left"). A walk finished with things skipped says "9 open ›" and stays a way in; the tick is only for a walk with nothing left. End-check copy: "the 3 rounds after it are cancelled". Not taken from Astra: Finish in the card header (two exits side by side for gloves), the room switcher in the card header, left/right arrows. My settling of the feed tick against features/feed-plan (feed is guidance, no completion event): the tick is the walk's own (this stop is dealt with) and writes nothing to the feed plan; whether a curve step arrives as a plan line or as stops is the farm's setup (hand-set feeders or not), so the phone design holds either way. I read all five click-through stories screen by screen before calling round 13 done.

Round 13 after a fresh-context review subagent (12 Dec; it found real defects my own read-through missed, so run one before calling a round done): once one heat answer is given the other steps back to its wash (two never look chosen); a check ended for the batch reads "Heat check / Batch 37 · Ended" with the flag, a finished round keeps the tick; a pass's row in the list carries the task's own description (batch + day, per [[task-description-rule]]; my "6 expected in heat today" line had broken that rule); the End pop-up has its description line; a pregnancy record shows its result ("Pregnant"), not "Checked". Review points I left as they are because the owner ruled them: Finish as a full-width button, up/down arrows, the far-stop button naming the next pen, Monitor counted by looking.

Owner rulings 12 Dec on round 13 (his words): "there might be multiple feed curve changes so for this component here we should allow multiple lines of descriptions if needed" (the primer's Feed change row: one line + target chip per curve change); "Monitor is just a number there is no completion" (no 0/3, no tick, never counted as open; built so that a pen to watch keeps its map mark all walk, and a walk that only looks ends on Finish alone); on the Rounds card (green number badges, reached from the opened heat check): "eww what are these colors ? how do we even get into this page what is it for" (I removed the page: the last round is one line in the opened check; do not bring back pages whose purpose he would have to ask about, and no coloured number badges). He also set a session goal: every screen beautiful, clean, intuitive to know where things are.
My calls in the same pass (not his words): heat answers are equal neutral buttons with their mark until one is given, the given one fills with a tick; the far-stop button is grey like the arrows, only Finish is dark; gate arc hidden inside a pen. Then, because his session goal was every screen clean, I changed the unit map too (my calls, not his words, he has not reacted): a door name gets a small arrow and is named from the room you are in; picking a task lays the map out again (marks centred where they fit on one screen, else from the door side; the room's foot clear of the search row); the count of marks off to the left sits beside the turn button; pen-level scale 2.1 to 2.5 so group-pen stalls are larger; heat strip reads '9 in heat · 2 signs' left, 'target 12' right. Still open, inherent to a scrolling map: cards half under the header or search row; a room wider than the screen cuts one lane; pen-level things in a pen off-screen are not counted by the side pills. A second fresh review had raised: the neighbouring room's door label reads like a title, off-screen count pill pointing left sits top right, stall status text small and two-line in the group-pen view, entering a mode leaves the marked lane at the screen edge, Pregnancy check card has no Finish (it ends by its records).

**Why:** he reviews on the canvas board; the round 9 opened cards went from raw text to "right direction" only after a hero panel and boxed rows.
**How to apply:** round 10 builds on [[today-walk-order]] round 9 and [[inventory-legacy-first]]; keep round 9 on the canvas ([[keep-earlier-versions]]).

**15 Dec, the room page inside a step (owner):**
- Room walk is NOT a task. It is never a line in a to-do list.
- The room page is the room's OVERVIEW. It shows only what Home and the step do not already show:
  - why the work is being done here;
  - which pigs are in the room, grouped.
- Never repeat the step's task list; the worker already knows the tasks from Home.
- Discuss the information first, then draw (screen 1 of the StepLofi1 board on the canvas page "Inside a step").

**15 Dec, room overview version G (owner):**
- Each task shows its count at the top right of its header.
- Each round (Morning, Afternoon) is its own swipe card with its own body and its own Mark done part.
- When all of a task's rounds are done, the task folds to one done line.
- The drawer has a max height, so the map always shows and a tap on the map leaves the drawer.
- Text and spacing must be compact.
- Lo-fi frames are drawn at a real 390 px width: a 300 px phone with real-size type looks bloated.
- Open: the owner asked what the flow is. The proposal is a round card leading into the round on the map, and closing the drawer leading to a free walk. Awaiting their answer.

**15 Dec later, the owner's pass model (proposed, being checked through scenarios):**
- Each sow or gilt has exactly one production task at a time, so there is ONE production pass, plus one walk pass for everything else.
- The stall card's status line always shows the production status, e.g. "Ready to breed", "2nd breed in 2 h", "Pregnant 96d".
- In the room, the passes sit at the bottom as filters:
  - a production pass per production job;
  - the walk, mixed and matched from Feed change, Monitor, Fix and the like.
- The overview and primer (batch cards plus the agent's notes) live on Home, not in the room.
- The owner circled the top right of the round card, probably to put the done circle there.

My open questions:
- Is there one pass per production TYPE, so batches with the same job merge into one pass?
- Does the walk have no "done" of its own?
- How does a pig with both a production job and a walk item show?

**15 Dec, owner answers on the pass model:**
- **Rule 3 replaced.** In a production pass, walk items do NOT show on the map, not even as a dot. They appear when the worker opens the pen or pig, as chips in that task's action drawer, e.g. "Watch · lame 25d", "Off feed 2d", "Feed change". The worker can act on them during the production pass with one extra tap.
- **Rules 1, 2 and 4 stand:**
  1. one pass per kind of production job;
  2. a pass shows only when its pigs have something to do today;
  4. Finish closes a round.
- **Group pens: noted, a dedicated pass later.** In group housing, equipment faults sit at the pen level, unless it is a free stall and the fault is marked on one stall. The same goes for watch and disease when the pigs have no ID. In a single pen, the fault shows in the pen/pig card. Group pens, free stalls and custom pens get their own design pass. Don't design them yet.

**15 Dec, board StepRoomPasses (H1 to H6), low fidelity, on the step page above the earlier lo-fi row:**
- H1, the production pass.
- H2, a sow's drawer: the task's actions, then the walk items as chips.
- H3, Finish the round.
- H4, the walk, with its mix-and-match filters.
- H5, a room with two jobs.
- H6, the primer from the room name.

The older 15 Dec boards are retitled as superseded. Awaiting the owner.

**15 Dec, owner on H1 to H6: separate views, never a hybrid.**
- Each production task in play is its own dedicated view, and the walk is its own view.
- The walk shows only walk things (fix, monitor, feed, treatment), with no production status or actions.
- **A production view's map shows that task's icon plus an expectation**, e.g. "Expected in heat today". It does not show raw data like "Weaned 4d".
- **Tapping into a pig shows the detail:** weaned 4d, plus the walk items lined up for that pig.
- **Pen cards already have set designs.** In lo-fi, keep them abstract and spend the effort on the UI structure: views, bar, drawers, flow.
- **The bar must not repeat the view name**: the chip "Service Morning" over the line "Service · Morning" was flagged.

**15 Dec, board StepRoomViews (J1 to J7), low fidelity, the structure. The proposal, awaiting the owner:**
- **Views and tabs.**
  - Views = production task kinds in play, plus Walk, as tabs at the very bottom.
  - Heat check and Breeding are separate views, matching Home's tasks. A sow found in heat moves to Breeding.
- **The strip above the tabs.** It holds what is left and the one action, and never repeats the view name.
  - Finish is outlined until everyone is marked, then dark.
  - The walk has no Finish: its filters are the strip.
- **Pig drawers.** A pig's drawer replaces the bar.
  - In a production view: facts, the two results, the walk chips, and ‹ › in walking order. It auto-advances after a result.
  - In the walk: only that pig's walk rows, each with its own action. ··· holds the ad hoc actions.
- **Naming.** Views are named by task. A room entered from Home opens the step's view.

**15 Dec (owner): a result reads as its meaning, not the observation.**
- Never "In heat 07:02".
- A sow found in heat becomes "Ready to breed" (with a tick) and moves to Breeding.
- A gilt that needs more heats counts the heat, e.g. "Gilt 35d · 2nd heat" with a tick.

**15 Dec, owner: "are you designing for web? explore more ways; think about what status to show in what view."**
- **Lesson:** a single structure with tabs, small chips and outlined text buttons reads as web. Explore several genuinely different phone structures at once.
- **Board StepRoomWays shows four structures**, in device chrome with edge-attached sheets and 56–64 px targets:
  - A, pages you swipe;
  - B, a camera-style mode dial plus a callout by the card;
  - C, guided sow by sow;
  - D, tap the card itself, where only in-heat sows need a tap and Finish records the rest.
- **The board also has a status-per-view table.** The line answers "what does this pig need from me in this view, and when". After a result it says the meaning. Raw facts stay in the sheet.
- Awaiting the owner's pick.

**16 Dec, the status chart (board StepRoomStatus, the latest).** It covers five views: Heat check, Breeding, Pregnancy check, Move, Walk. For each status it gives the card line, what the worker can do and what follows, plus a breeding timeline.

**Owner rules from this round:**
- Never block a check on a sow due later.
- Anchor on real farm ops from the repo docs:
  - heat-check.html, breeding.html (2 matings 24 h apart, a 3rd can be added), pregnancy-check.html, return-heat;
  - the Android heat check, on branch `android/heat-check`: answers In heat / Signs / No.
- Don't reinvent the pen map.

**Card budgets measured from the set unit map (UnitMapOne / UnitMapLook):**
- horizontal stall card 152×64: one 13 px line, about 110 px after the icon (≈14–15 chars);
- vertical stall card 67×160: 61 px at 11.5 px, centred, 2 lines max;
- group pens and free stalls: counts on the pen, a later pass.

**16 Dec, owner rulings (room overview + views):**
- **Two views only.**
  - Production view = ALL outstanding production tasks grouped by batch (heat check + breeding together; farrowing + piglet processing likewise), because a pig's status is linear.
  - Walk view = icons only on the map; details after a tap.
  - Filters only highlight, never hide.
- **Don't draw lo-fi pen maps:** hi-fi ones exist. Card display is mapped approximately only (chart v2, board StepRoomStatus2, copy tightened by a subagent).
- **Starting a pass:** bottom bar "Start a task", referencing the owner's Jobs drawer (Artboard-34z6 on the step page: "Jobs in this unit / By status / Actions", list-style unit view with search header).
- **Room overview = read-only**, no marking done, no interactions inside:
  - batches first (special batch style like B34), production status, what is outstanding;
  - less task detail;
  - rounds as small chips (Morning ✓ time · person · result);
  - readable sizes per the type law (row title 16, description 13, quiet ≥11, dock button 56).
- **Hi-fi board StepRoomOverview (A card per batch, B production line, C list rows, then Start a task)** published 16 Dec. Awaiting the owner's pick. Only after the overview is anchored do we work inside the unit.

**16 Dec later, owner on the hi-fi overview:**
- **The room overview lives ONLY on the farm map** (tap a room → drawer), never inside the unit / pen map. Don't copy the unit's search header.
- **Batches are widgets**, iOS-widget clean, side-scrolling when several, inside a drawer with a max height.
- **Heat check and breeding go hand in hand:** one figure, never split.
- **No production timeline:** every farmer knows the line.
- **One insight area only.** Batches and tasks are set as distinct inline tokens (ear-tag style B37, tinted task pill) so it is not a wall of text.
- **Footer:** ✕ to close + "Enter room".
- **Board RoomOverviewMap (A ring widgets, B medium widgets with the full AM chip, C "left today" hero)** published at the top of the step page. Awaiting the owner's pick.

**17 Dec, owner on Astra's blind room flow (board HomeFlowAstra on the canvas Home page):** "I like astras version… i think its better than our version"; use it as the reference and work one direction fully "until i can say that the components are good enough" (he plans to run it as a `/goal` loop; a goal needs an end the evaluator can read in the chat, so it ends at "ready for review", not at his approval).
- The room view (two rows of stalls either side of one alley, doors named at both ends) "in general it is good".
- **The ‹ › are the main control**: workers go pen to pen with them, "minimal tapping on the map itself". Astra's were too small to hit.
- **Statuses need colour and must say what they are**: "Mating 2 · 08:20" read as an unexplained waiting status; "Heat check" should be a due status ("Heat due today", "Heat due in 3d").
- **Two information overlays.** Production tasks: each pen says what is to do, or when the next to-do is. Walk: each pen shows the production status ("Weaned 5d ago", "Bred 1 day"), and non-production jobs appear as icons on the pens. (This replaces the 15 Dec line that the walk shows no production status.)
- **When a pen is open, the bottom "Production / + / Finish" row must not be there.**
- **A clicked pen has many cases** to work through one by one: feed change (exact amounts; the why lives on the room overview), fixing things, condition monitoring and so on, and what happens when there are several ("multi"; my reading: several jobs on one pen).
- Unsure about Astra's Walk and Finish controls. Asked what happens with two batches at different stages in one room.
- Bottom action drawers were "sloppy". R1 and R4 must not look like different designs (Astra drew tag-less stalls where it had no sample tags).
**How to apply:** case list = `docs/leaves.md` on branch `design/m1-leaves` (commit b908d753). Work component by component (stall, status words and colours, the two overlays, stepper, pen card per case, room bar, finish), options only for the parts he is unsure of. Group pens stay a later pass.

**17 Dec later, owner before starting the `/goal` loop (room components):**
- The room view "is good in general but still can use improvements": treat Astra's base as a start, not as settled.
- His feedback list is not the full list: "you should be looking and identifying what needs to be improved and iterate". Audit the design myself every round.
- "on canvas is fine you can land it here but i dont want to see iterations just the final version interactive": rounds stay in scratch with their reports in chat; only the final, interactive version goes on the canvas (my reading: this overrides the goal text's "a row per round, PNGs each round").

**17 Dec, room components goal (owner, viewing the Unit · room map page while round 1 was in review):** "the room map is a free pane its literally a map users touch it why we do need tab bars?" Ruling: no alley tabs (segment) in the room header. The room is one map of every alley that pans freely in both directions; the stepper pans it. My reading: pens keep reading size (earlier ruling: no whole-room view), so a wide room scrolls sideways.

**17 Dec, room bar at rest (owner, on my round 2 specimens):** "it looks really crammed and logic is not clear here. for the users." Round 2 had a view segment, a row per batch with figures, a tinted band, boxed key tiles, a two-line Next key and Finish all in one card.
**How to apply:** the bar at rest shows ONE job (name, batch + day, one figure of what is left), then a few named keys that never move, then ONE main key ("Start at B01" / "Continue at B05"). Two batches = still one job; its name opens the room's tasks. Never stack task rows, figures and controls in the bar. (Round 3 shape shown to the owner 17 Dec; reaction pending.)

**17 Dec, later (owner, mid round 4):** "return back to me when you have reached the next natural milestone i want to start going over things with you", then "yes land everything the final version you have so we can go back to working on it together."
**How to apply:** the autonomous rounds stop here; the room work continues together with the owner, on the landed version. Round 4 is on the phone canvas, page "Room: components" (page id `room`, right after "Unit · room map"): the live board `RoomTry.dc.html` first, then the two flows, then one sheet per component (`Room*.dc.html`). Each board carries the engine and styles inside it, so the canvas is the durable copy; the scratch build folder can vanish. New rounds go on as their own row above, earlier rows kept.

**18 Dec (owner cleared the /goal while round 6 was with the reviewers):** the owner then said "Land round 6". Round 6 (with three of its own regressions undone: no ring on chosen-kind pens, a faded dead arrow key, no second confirmation) is on the phone canvas, page "Room: components", as its own row above round 4 (boards `Room*6.dc.html`, y -10100, note `room-title-6`, version 1797568840-cd19); round 5 was never landed. Round 6 passes every mechanical check, but three blind reviewers still call about half their findings serious (99 findings, 49 serious; round 5: 99 and 50).
**Why (my reading, not the owner's words):** the loop plateaued. The same points flipped back and forth between rounds (two batches' fills, the look of a "no" result, the walk chips, the notice) because they are product calls or rulings in tension, not craft.
**How to apply:** when a blind-review fix reverses a fix from an earlier round, stop and take the question to the owner instead of trying a third variant. Open with the owner: a "seen" look for a pen stepped past (ruling 16), what Finish may record for pens never opened, which pens fill with two batches, how loud a "no" result is, the feed row's only key being "Couldn't", the eye for one pig's feed amount, ✕ at the top vs Back at the bottom of a sheet, what the bar's figure counts, when the map turns.


## Index summary (moved 18 Dec)
12 Dec, rounds 9 to 12: Finish not Done, green panels, arrows at the very bottom, max height; round 11 feedback: the room list is a PRIMER (why + target + 0/5, never a wall of text), reopenable in the walk; no pen number under the tag; round tick for tick-offs, › into a form, no two big buttons; no note on the walk card; Feed change = feed-curve step, a one-pig deviation is an action and shows in Monitor; round 12 + GPT 6.3 Astra blind board beside it, then round 13 (feed at three levels: feed-plan line, tick at pig/pen, deviation chip in Monitor; finished walk says N open) published 12 Dec; owner then ruled: Feed change = a line per curve change, Monitor = a number with no completion, Rounds page removed ("what is it for"); awaiting owner


## Index summary (moved 18 Dec)
12 Dec rounds 9–13: Finish not Done, room list is a primer, feed = a line per curve change, Monitor = a number, Rounds page removed; detail in file
