# inspection: headers, information budget

Scope: the headers only (the shared Headers change). Bodies keep their own budgets.

## Inventory

- The task, the last record (time, hand), the unit, counts of pigs and pens, pen codes, the walk's recorder.

## Questions

1. Which unit am I walking? (the body's first row) 2. Can I trust the list (last record)? 3. What needs me? (the lens)

## Levels

- Header line: the unit and last record (time and author). The History button opens This walk. End walk and check-in were removed on 2026-11-03 (#314). Counts, pens and the unit are cut from every drawer: the selection bar and the list say them.

## Headers (2026-10-13)

The header line of every surface of this feature, decided by the Headers law (`ux/design-system/README.md#headers-law-owner-2026-10-13`, owner 2026-10-13). The default is no line; each kept fact names its question and passes the Back test.

| Surface | Hub or action | Header line | The worker's question it answers there | Back test |
|---|---|---|---|---|
| Walk (task page) | hub | `Unit 7 · last record 06:40 · G.H`; History at right | Which unit am I walking? Who last worked here? | Back reaches the originating Home unit or attention list |
| Pen sheet (title `Pen C1`), Pen log, Pen note, Filter pigs, Go to pen, Find or scan, Selected, This walk | action | none | | Back reaches the walk, or the pen sheet that names the pen |
| More actions for one pig, and the pig's surfaces | see `features/pig-profile/budget.md` | route on the hubs her forms come back to | | walked on the real chain (crit round 1) |

Crit round 2: the first design (unit as a grey label beside Log and a dark End walk in a new row) read as a stray label and a floating button; the unit is the header line and End walk is a quiet text action in the check-in row.

Chains walked on the real Back path after this change (crit round 1): no surface here writes to or is about one animal without showing it on screen or one Back away; no line changed.

## Earlier check-in design (2026-10-14, superseded by #314)

| Fact | Level | Question it answers | Change |
|---|---|---|---|
| `Check in again` (EN) / `再次签到` (ZH), the check-in row's action once the unit is checked in | action, quiet text | Can I record another check-in for this unit? | kept; Chinese copy added, nothing else drawn |
| `Check in to Unit 7` / `7单元签到`, the End walk sheet's primary | Act now (the primary) | What does this tap record, and for which unit? | kept; Chinese copy added |

### Corner actions and titles (2026-10-14)

By the Headers law → Corner actions and Title length (`ux/design-system/README.md`, owner ruling C, 2026-10-14; PR #165). Room at a true 360, as `scripts/check-headers.mjs` (workflow/header-checks) measures it: a drawer title has 360 − 2 × (18 + 48 + 12) = 204px (a missing corner counts as the room it would take); a page title has 216px beside Back. Titles measured at their own face (sheet 500 20px, page 500 22px), EN and ZH.

| Surface | Corner action (top right) | Present while | Title | Fits at 360 (EN · ZH) |
|---|---|---|---|---|
| Filter pigs | Reset | a facet is off its default | unchanged | 89px |
| Selected | Clear | always (an empty selection closes) | unchanged | 84px |
| Report fault (choose one pen) | none | | **`Report fault`** (was `Report equipment fault`, 213px): the pen sheet's own row and Farrowing's drawer already call it a fault; `equipment` is what every fault is here | 108px |

## Pen page (2026-10-19)

Owner ruling, 2026-10-19: the pen is a door, not a tick. The pen header's `›` opens the pen page, and everything done to the pen as a whole happens there, for that one pen. Ticking pigs gives pig actions only. No multi-pen actions (`feed-plan.bulk` is already an earlier design, 2026-10-18). `Tick all` on the pen page ticks the pen's pigs for the pig Actions.

| Fact | Level | Question it answers | Change |
|---|---|---|---|
| `Pen C1`, line `3 pigs · Unit 7` | header | Which pen, how many pigs? | kept |
| Pen verbs: Note, Feed, Observe, Fault, Tick all | Act now (one grid, Row tile) | What can I do to this pen? | verbs move to the top; their explanatory second lines are cut |
| Open equipment fault (`Drinker · leaking`, its description) | Needs someone | Is something broken here? | new on this page (today one tap away, in the pen's fault list) |
| Pen note (its text, who and when) | Needs someone | What did the last person leave me? | kept as its card (same weight as on main), under the faults |
| Feed today (`7.6 kg`, the formula) | Now | What does this pen eat today? | new on the page (was the second line of Feed guidance) |
| Pigs (`3`, `2 without tags`) | Now | How many are here, tagged or not? | new on the page |
| Looked (`Huddling`) | Now | How did the pen look last? | new on the page (was the second line of How the pen looks); left out when nothing is recorded |
| Pen log | door | What has happened here? | kept as one row at the end: a preview repeated the note, which is already on the page |

Cut: the `Pen information` heading; the verb rows' second lines; the pen header's checkbox on the walk (it ticked the pen and its pigs; `Tick all` does that from the pen page). Count (`Set count`) is not a verb Inspection has today, so it is not drawn.

# Find a pig and Scan ear tags (2026-10-20)

The walk's Search and Scan ear tag open the design system's Lookup pages (owner decisions 2026-10-12 and 2026-10-20), as Farrowing's do.

## Inventory

- Find: the typed text, the hint, every unit's matches, each match's tag, pen, stage, conditions and unit, the count of matches, the no-match line.
- Scan: each pig read, her tag, stage and days in it, conditions with their care level, her pen and unit, the order of reading, the reader's state, what is ticked, the walk's Actions.

## Questions

1. Find: is this the pig whose tag I am reading? Where is she? 2. Scan: which pigs have I read? Does any of them need me? Which do I act on?

## Levels

| Fact | Find | Scan |
|---|---|---|
| Tag | settled, the typed part in ink and the rest muted | settled (mono, the row's lead) |
| Pen | settled, right ("Pen C2"): the answer to "where is she" | cut: the worker is at the pig when the reader reads her; her record (one tap) has the pen |
| Unit | the card's heading, this unit first | the card's heading |
| Stage and days | cut: not the question when looking a tag up | settled context line, as on the walk |
| Conditions | cut: shown on her record, one tap | the walk's roster tags, the most urgent first (act / watch / ongoing levels) |
| Reader state | n/a | the footer's Stop / Resume scanning, nothing else |
| Ticks | n/a | the tick box; the footer becomes "N pigs selected" and Actions |

## Cut list

- The old drawer's "7 pigs found" count and the whole unit listed before typing (a browse list is not a search).
- The header's unit line: Find covers every unit.
- "Camera scanning is not connected in this prototype" and "Try sample tag 000306": the reader always listens; the prototype's own Simulate scan sits outside the phone.
- The search field's label above the field: the placeholder names it (Lookup's field).

# Pen map (2026-10-22)

The walk's Go to pen moves onto the design system's PenMap, as Farrowing's Pen map ([its budget](../farrowing/budget.md#farrowing-pen-map-information-budget-2026-10-14)). The dock's entry is the framed Pen map button and the sheet is titled Pen map, as in Farrowing's room.

## Inventory

- Header: the title, `Pen map`, and the colour key as its one line: the pens that need the worker, with the amber swatch.
- The Entrance band and one tile per pen with its code and status colour. The room shape follows the [pen-map contract](../../ux/model/pen-map-contract.md): uniform lanes keep column letters and row numbers; mixed sizes change tile heights and omit the row-number column; rows across the room appear where the worker meets them, and lane A can be on either side.
- Peek (hold a tile): the pen code and its pig count, then the pen's rows as the walk draws them: ID over the stage line, condition tags; the group of pigs without tags after the struck tag.
- Footer: Back; Whole room appears beside it when the map is more than two screens tall. It groups neighbouring pens of one run into shared tiles with a status mark per pen; a tap returns to pen by pen at that group. A room with one pen or no pens has no Pen map entry.
- Could have shown and does not: the old fact line in every cell (`2 health`, `3 pigs`, `Not in unit`, `No matches`); the intro `Tap a pen to go to its pigs. Hold to peek.`; the note `Pen layout · only pens matching this view can be opened.`; the unit name under the title; the ring on the current pen; the current pen on the dock button (`C1 / Go to pen`); the peek's feed line, `Formula change due`, the manual-feed count, `Pen note available` and the open fault; a checked mark per pen; a blue level.

## Questions

1. Where am I in the unit, and which end is the door? (the Entrance band, the letters and numbers, the map opening on the pen at the top of the walk.)
2. Which pens need me now? (the amber tiles, the key.)
3. Which pens have pigs I can go to, and which are empty or hidden by my lens or filter? (white against the quiet tiles.)
4. Which pen is this, so I can tap it? (the code.)
5. Who is in it, and what do they have, before I go? (hold: the peek.)
6. Have I been through this pen yet? Not a map question: see Checked and not checked.

## Levels

| Fact | Level | Question it answers there |
|---|---|---|
| Header line, the key (`1 needs you`, `2 need you`) | **Watch** | Where does anything need me, and what does amber mean? A count of 0 is not drawn; with none the sheet has no header line. |
| Tile fill, amber | **Act now** | Which pens hold a pig to treat or move now (the roster's red `!` tag). The only loud thing. |
| White tile with a line | **Settled** | Which pens have pigs shown under the current lens and filter. |
| Quiet tile (disabled) | **Settled** | Which pens have nothing to go to, or nothing this lens or filter shows. |
| Pen code (`C2`) | **Settled** | Which pen is this? The tile's only text. |
| `Entrance` band, letters and row numbers when sizes align | **Settled** | Which end is the door, which lane and row. In a mixed-size room the pen codes carry the numbers and the row-number column goes. |
| Whole room / Pen by pen | **Watch** | Where are the pens in a room more than two screens tall? One zoom out, then back to individual pens. |
| Peek: pen code and pig count (`D4 · 16 pigs`) | **Settled** | Which pen, how many pigs. |
| Peek: the rows (`000306 · Gestation`, `! Fever`, `Appetite`) | the roster's own levels | Who is in it and does anyone need me: the same ID, stage line and tags as the walk, most urgent first. |
| Peek: `+3 more` | **Settled** | Are there more pigs than the card shows? Only past four rows (a pen of 30). |

## Pen colours: the mapping table

The rule is [PenMap's](../../ux/design-system/components/PenMap/README.md#the-colour-rule-every-tasks-pen-map): a pen shows the loudest level among the rows the walk list shows in it. The roster's tag levels (`rowConditionTags`) sit on the rungs so:

| Rung | Row level | Row states |
|---|---|---|
| Needs you (amber) | `act` | a shown pig, or the pen's group of pigs without tags, with a Treat in place or Hospital pen condition, or a reportable disease (the red `!` tag) |
| In progress (blue) | none | Inspection has no in-progress state: the map is never blue |
| Has animals (white) | every other shown row | Monitor (outlined tag), ongoing (plain name), no condition |
| Empty / filtered out (quiet, disabled) | none | no pen or no pigs there, or every pig hidden by the lens or the filter |

Pen facts that are not animals (feed, formula due, a note, an open fault) do not colour a tile: they are on the pen's header in the walk and on the pen page, one tap from the tile.

## Checked and not checked

Decision: a pen the walk has been through and one it has not take the same face. The map draws no checked state.

- What the walk can know. A pen leaves a trace only when something is recorded on it or its pigs. A pen the worker looked at and found fine leaves none. History records the work done. There is no End walk, unit check-in or per-pen check to show.
- Why not mark recorded pens. A tick or a dimmed face from records would call every healthy pen the worker did look at "not checked": the wrong answer on exactly the pens with nothing wrong, pushing a second walk. It would also be a second channel in a tile that the colour rule keeps to one (one pen, one colour; a tile says its code only).
- Why not blue. Blue is In progress; nothing on the walk is in progress.
- Where "where was I" is answered. The walk list is in walking order and the map opens centred on the pen at the top of the list, so the pen the worker stopped at is in view and the pens still ahead follow it. What was recorded this walk is in the walk's Log.

## Cut list

The fact line in every cell and its second vocabulary (`N health`, which also counted ongoing conditions); `Not in unit` and `No matches` (the quiet tile says both); the intro and layout notes; the unit name under the title (the walk's header has it); the current-pen ring and the pen number on the dock button; the peek's feed, formula, manual-feed, note and fault lines (the pen page has them, one tap away); a checked mark.

## Scan scope, transfer decision and destination

| Where | First question | Information and controls |
| --- | --- | --- |
| Scan / Find | Which pig did I read, and where is it recorded? | One row under its recorded unit and pen. Outside the scope, replace the selection box with a door and a short location cue. |
| Outside pig sheet | Can I see the record, move it, or also select it? | Ear tag, recorded location; View pig record, Move only, Move and select. No duplicate action beside the result. |
| Destination | Which registered pen will receive it? | Current unit and one pinned search over a scrolling catalogue. No transfer action on selecting a line. |
| Confirm / result | Is this where the pig belongs, and did it move? | Ear tag and source → destination on confirmation; destination and selection outcome on the receipt. |

Cut: the repeated Move into this … text below each result, a long stack of radio rows in a drawer, and numbers that restate the list's row count. A rejected or uncertain move retains the selection and does not announce a completed transfer.

## Recount · 2026-11-27

- Inventory and questions: where am I (unit, pen); have I entered the physical total (Stepper); which tagged pigs are confirmed (search or reader, identity row, last known pen when different); which pens are staged (map tiles with observed or recorded number); what will change (observed vs on record, identity differences, unconfirmed tags, unresolved untagged delta); where is the record (pen log).
- Levels: act now = count and search, Done/Finish/Save at their stage; watch = an unexpected placement or missing tag; settled = staged pen tiles and matching counts; audit = origin, destination and log evidence.
- Cut: transfer task details, arrival progress, cause selection, and any inferred disposition for animals not observed. Show just the unresolved count when the rule for an unobserved pen is blocked.

- Pen entry fits the reference's four reads in this order: current headcount, confirmed ear tags, recent stock history, and the live untagged tally by Done. The untouched ear-tag panel prompts the worker to scan and shows the number of expected tagged pigs. The history uses a sample record in the preview.

- Read the unit map in order: occupied-pen progress, the counted colour key, physical pen positions and observed or recorded numbers, then the remaining recorded stock beside Finish. Once the occupied pens are counted, the same footer position shows the observed total.

---

# Milestone 1 node card (the new phone app, canvas)

## Research: the gestation room walk (Discover, milestone 1, 12 Dec 2026)

**S** = sourced, **I** = inferred.

1. **Twice a day:** a thorough morning walk after the feed drop, a lighter afternoon walk (comfort, feed, water, air). S: [Levis, The Pig Site](https://thepigsite.com/articles/daily-walking-swine-breedinggestation-and-farrowing-barns).
2. **The feed-drop window:** about 30 minutes after feeding before sows lie down; a sow that does not get up gets a card with the reason and a second look the same day. S: [National Hog Farmer](https://nationalhogfarmer.com/livestock-management/take-a-practical-approach-to-reduce-sow-mortality).
3. **What is looked at:** full ration eaten, up at feeding, condition, vulva discharge, shoulder sores, lameness, panting; in groups: lesions, bullying, riding, loners; the barn: thermometers at several places, fans, inlets, drinker flow. S: Levis.
4. **Backfat:** weekly, the sows bred the week before, at the last rib; the value sets the feed level from a table; at about week 7 the visibly thin (10–15%) are rescanned. Targets: farrowing 16–18 or 18–21 mm; TN70 14–16 mm (parity 1–2). S: [K-State MF2302](https://bookstore.ksre.ksu.edu/pubs/MF2302.pdf), [Topigs Norsvin TN70](https://topigsnorsvin.com/files/downloads/Open-access_GNFRS_Manual-TN70-pages.pdf).
5. **Feed curves:** three phases (days 0–35, 35–84, 84–115) by parity, with thin and fat variants; a phase step moves a whole batch on one day (day 85, day 100); +2 lb a day from day 100. S: TN70, K-State.
6. **Handover:** coloured cards over stalls, sow cards, a whiteboard where staff gather. S: [Pig333](https://www.3tres3.com/en/articles/sow-card-accurate-record-keeping-is-essential-to-improve-performance_21297/), [Pipestone](https://www.pipestone.com/resources/boosting-team-communication-the-power-of-a-whiteboard/).
7. **Sows to watch:** about 1–5% of a room carry a card; over 10% in an outbreak. I.

## Node: Room walk

Status: in design · Milestone: 1 · Canvas: [Home page](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28) (rounds 9–13)

### The moment
The morning walk after the feed drop, gloved, sometimes with an ultrasound scanner for backfat or a scoop for feed. Every pen passed once, pausing where a job is. 10–25 minutes a room.

### Stories
| # | As a … I want … so that … | Share | S/I |
|---|---|---|---|
| 1 | As a worker I want to know before I enter which jobs this room carries and their targets | every room | S: owner, 12 Dec; research 3 |
| 2 | As a worker I want the map to show which pens need a look, and the details only when I stop at one | every room | S: owner, 9 Dec (round 15) |
| 3 | As a worker I want to record a backfat reading for each sow on the list, in mm | weekly, 5–15 sows | S: research 4 |
| 4 | As a worker I want to see each feed curve step today and tick the pens I have set | a few days a week | S: owner, 12 Dec; research 5 |
| 5 | As a worker I want to see the pigs to watch and why, without having to "complete" them | daily | S: owner, 12 Dec |
| 6 | As a worker I want to read a room temperature against its limit | daily | S: research 3 |
| 7 | As a worker I want to read an ask another worker left for this room, and see what is still open | most days | S: owner, 11 Dec |
| 8 | As a worker I want to Finish with jobs left, and see "3 open" afterwards | some rooms | S: owner, 12 Dec |
| – | Not supported: adjusting one pig's feed on the walk (an Action); scoring body condition 1–5 (not asked) | | S: owner, 12 Dec |

### Questions, in order
1. Which jobs does this room have, and where are they?
2. At this pen: what do I do, for whom?
3. What is still open?

### Facts
| Fact | Answers question | Level | Shown as | Typical value | Rare value |
|---|---|---|---|---|---|
| Job name | 1 | L1 in the list | words + icon | Backfat, Feed change, Monitor | 5 jobs and an ask |
| Why the job is here | 1 | L3 | one line per reason | "First litter, weekly" | three curve steps, one line each |
| Target | 1 | L3 | value | 16 to 18 mm; 3.0 kg a pig | three targets |
| Progress | 3 | L2 | n/n for jobs with a completion | 0/5 | 0/15 |
| Monitor | 1 | L2 | a number only | 3 | 20 |
| At a pen: what to do there | 2 | L1 on the card | a row per job here | "Backfat · 2542" | a pen with backfat, a curve step and two to watch |
| A reading | 2 | L2 | figure with unit; the field clears for the next sow | 15 mm | 28 mm (out of range) |
| A feed step at a pen | 2 | L2 | from → to, with the sows it is for | "2.4 to 2.7 kg a day · 1421, 1422" | a step down, "2.7 to 2.4" |
| An ask | 1 | L3 | the message; answered by a reply ("Flow restored"), not by opening it | 1 | 2 |
| Open after Finish | 3 | L2 | "3 open" | 0 | 6 |

### Test data
- **Typical:** Service 1: Backfat 0/5 (16 to 18 mm), Feed change 0/3 (thin-sow curve, 3.5 kg a day), Monitor 3 (thin, off feed, lame), one ask from M. Jansen about drinkers.
- **Crowded:** Gestation 2: Temperature 0/1 (under 39.5 °C), Feed change 0/3 with three curve steps (Batch 34 day 85 · 3.0 kg; Batch 33 day 100 · 3.5 kg; Batch 35 day 70 · 2.6 kg), Monitor 20 (outbreak), Backfat 0/15, two asks, one 200 characters; a pen with four jobs.
- **Changed:** a colleague sets two feed pens while you walk: 2/3; a backfat sow is sold before you reach her: 0/4; a reply to an ask arrives after Finish: the live count drops from "3 open" to "2 open", the finished line keeps 3 at 07:10.

### Words
| Slot | Text | Budget | States |
|---|---|---|---|
| job name | Backfat · Feed change · Monitor · Temperature | 14 | not started · part done · done · open after Finish |
| why | "First litter, weekly", "Batch 34, day 85" | 24 per line | |
| target | "16 to 18 mm", "3.0 kg a pig" | 14 | |

### Parts
The room's list (shared with A step's rooms), the walk card, the pen card with a row per job, the reading form, the map marks.

### Leaves it must hold
Treatment due on the walk (a named pig, a dose); a fault found on the walk (an Action); a pregnancy check on the same walk (a task, not a job).

### Open
- Feed change completion depends on whether feeders are set by hand (see A step's rooms, Open). What proves a change was made: the worker's tick, or a feeder's confirmation where feeders report? Recommendation: the tick, until feeders report.
- Room temperature (a place, a reading against a limit) and a sow's body temperature (one pig, a fever) are different jobs; the walk carries room temperature, and a sow's fever is a Monitor reason. Recommendation: keep them apart in the words ("Room temperature", "Fever").
- Does Monitor list pigs from other workers' flags as well as the console's? Recommendation: yes, one list, each with who flagged it.

### Scan key
1. The job names. 2. The figure left on each job (or the number for Monitor). 3. The pen to go to next. Dangerous: a Monitor number read as jobs to complete; a target read as a measured value; two sows read as sharing one feed amount; a curve code paired with the wrong sow.
