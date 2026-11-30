# inspection: headers, critique

Scope: the headers of this feature's surfaces (the shared Headers change, the Headers law (`ux/design-system/README.md#headers-law-owner-2026-10-13`, owner 2026-10-13)).

## Keep

- The sheet's anatomy (grab, body as the one scroller, the footer with Back and the primary on drawers): bodies, rows and colours stay as they are, except where a Problem below names the change (a fact moved out of a header opens the body; a screen moved by this change is brought to the legibility floors); only the header and the footer's Back/Clear move.
- The titles: they name the job (`Record dead`, `Edit record`, `Pen log`); they stay, and stay the heaviest thing in the header.
- The house reference's look (the Farrowing room): Back as a 48px bordered icon button, the 22px title, the last-record line in muted text with the time in ink.
- The walk's last check-in line: kept as the page header's fact.
- The lens, filter and list: unchanged.

## Problems

- **major** · Nothing in a header acts but Back and the subject chip (law): Clear, Reset, a Scanning pill, an End walk button or a Log link sat in a header.
- **major** · The default is no header line (law): almost every drawer and page carried a subtitle that repeated the subject, the pen, the unit, a count or a date, facts the hub one Back away already shows (P3: nothing the header says twice).
- **major** · Two headers and no others (law): drawers had a left-aligned title with no 24px gap owned by the header; pages had Back in the footer and a title with no Back beside it; a task page had a hand-built app bar (`room-appbar`, `task-header`, `page-head`).
- **minor** · Pages set their own top padding under the header (18px, 20px, 12px, 16px), so the gap to the body differed screen to screen.
- **major** · The walk header held a primary button (End walk) and the unit under the title; the Log link sat in the activity row.
- **major** · Every drawer and page repeated a count, pens or the unit (`2 pigs · C1 / C2`, `Pen C1 · Unit 7`).

## Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Walk header | page-built `task-header` + `inspection-page-title` | page header (TaskHeader) with its line | **fix** |
| End walk, Log | in the header / activity row | the body's first row, with the unit | **fix** |
| Selected: Clear | Sheet `aside` | footer `quiet` | **fix** |
| Filter pigs: Clear | FilterSheet head | FilterSheet footer | **fix** |

## Self-crit

The law and its boards fix the design (two headers, the line's three tests); there are no competing directions, so each screen is judged against its baseline and the Farrowing room. Rounds and the final look are below.

#### Round 1 (efbef80, renders at 390 EN beside origin/main)
- Scan ear tags: the Scanning pill, moved into the body, still sat at the right edge (its old head rule): fixed to start the body (9a7b72e).
- Page CSS: lines that only lost a dead header rule read as new visual CSS to the gate; restored as they were (9a7b72e).
- Everything else matched the boards: the room keeps "Last record" under the title and 24px to the cards; the record drawer reads "Farrowing record" over its chip and facts.

#### Final look of round 0 (9a7b72e, superseded below; the gate's pairs at 390 and 360, EN and ZH, base bea53d3)
- Reach: 165 screens moved, all in this change's 16 features; 126 identical; none broken.
- Problems fixed: nothing acts in a header (Clear and Reset in footers, Scanning and End walk in bodies); one line at most, only on the hubs the budgets name; every page has Back top left and no footer Back; the 24px is the header's on every surface.
- Keep as strong: titles, bodies, rows and primaries unchanged; the room still looks like itself.
- Squint: the room, the title, the summary card, the lens; a drawer, its title, then its first card (the chip is quiet).
- Against the original: less, not flatter: one muted line where there were two, no text action beside a title.
- **Better because** each header now says one thing, the same way everywhere, and the 360 Chinese lines fit on one line.
- Known gaps: the pig page lost its pen and unit line (one Back away); Inspection's End walk and Log now sit in the body row with the unit; Home pages lost their PREVIEW badges.

#### Crit round 1 (driver), then a final look (75e92ea, superseded below; the gate's pairs at 390 and 360, EN and ZH, base af23efc)
- The Back test walked on the real chain: the pig page carries her identity facts; More actions (one pig), Measurements & condition, a finding, Production stats, Feed plan, Piglets and farrowing's Piglet processing carry the route; Pen feeding names its pen. Every surface about one animal now shows it on screen or one Back away.
- Facts a header cut moved into bodies, never dropped: sow died (tag, pen, time), the receipt's closure stamp, Scan actions' count, Scanning / Stopped.
- Floors: the Assistant, Environment and Maintenance pages stay unmoved until their bodies reach the floors; Saved work and Find a pig are brought to them. Legibility and spacing pass on every moved screen.
- Reach: 153 screens moved, all in this change's features; 138 identical; none broken.
- **Better because** each header says one thing the same way everywhere, and no fact the worker needs was lost: it is in the header line or the body's first line.

#### Crit round 2 (judges on a39e84f), then Final look (the pushed head of ds/headers-build, the commit that adds this block; its screens are 8119836's, which the gate rendered at 390 and 360 in EN and ZH against base 515872e: mechanical pass)
- What left a header is designed into the body, not dropped: the Inspection walk takes the unit as its header line and keeps its check-in row (Last check-in · Log · End walk, quiet text actions, no second dark fill); farrowing's moved facts (sow died, the finished stamp, the receipt's closure, Scan actions' count) open their body as the quiet group label over their card.
- Restored: the sow-died banner's red wash and 17px margin in the record drawer; the finished record's stamp; 18px under More actions' Pigs / Pens tabs.
- The 24px under every header is the component's (the body's first element brings no top margin).
- Footers: fostering's primary stays on one line at 56px in Chinese at 390; Find a pig's primary is "Search".
- Reach: 153 screens move, all in this change's features; 138 identical; none broken. npm test 674 pass; legibility and spacing pass on every moved screen; farrowing scenarios 87 of 87 in EN (ZH blocked on main as well).
- **Better because** each header says one thing the same way everywhere, and every fact it no longer carries has a designed place in the body.

## Small fixes (2026-10-14): Check in again in Chinese

Scope: one label in the walk's check-in row; everything else in Keep above stands.

### Keep
- The check-in row (Last check-in · Log · End walk / Check in again, quiet text actions): its place, register and order stay.

### Problems
- **major** · After a check-in the row's action reads `Check in again` in English on the Chinese screen (`inspection.walk-recorded` ZH, the gate's judges on PR #150): the label was never registered in `ux/laws/strings.json`, while `End walk` in the same slot is (copy law: every label in both languages).

### Parts
| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Check in again | Button (text register), `ux/system/inspection-astra-concept.js`, English only | Button + the strings registry (a verb with one meaning, and its feed copy) | **fix** |

### Self-crit (small fixes, 2026-10-14)
No competing directions: each problem has one fix that changes only the named part. Final look: screens of d658bce (this block's commit adds no pixel), rendered at 390 and 360 in EN and ZH beside base 7f5b627. The gate's diff moves exactly six screens: inspection.walk-recorded ZH (再次签到 in the check-in row), pig-profile.unavailable-actions ZH (the sheet, as in EN), and the four fostering.* at 360 (the sheet now fits the screen: both choice tiles, checkboxes and the footer whole); 285 screens identical.
- Known, not fixed: at 360 the Move sheet's primary (`Move 2 · C03 → C05`, `转移1头 B10→B08`) wraps to two lines; the crop used to hide it. It is the footer component's fit, not this page's layout.
- **Better because** each screen now shows what it claims: Chinese copy in the check-in row, the sheet in ZH, and the whole Move sheet at 360.

## Crit round 1 (driver, c65d58b): the same faults next door

### Problems
- **major** · `inspection.review-selected` ZH stops on the list: its tap step is `[aria-label="Select pig 000254"]`, which the Chinese page labels `选择猪只000254`.
- **major** · The End walk sheet's primary `Check in to Unit 7` stays English on the Chinese screen (`inspection.finish` ZH): not in `ux/laws/strings.json`.

### Parts
| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| review-selected setup | atlas steps (`features/inspection/feature.json`) | the row's `data-pig-select` | **fix** |
| Check in to Unit 7 | footer primary, English only | Button + strings registry (verb `Check in`, feed copy) | **fix** |

### Self-crit, crit round 1 (2026-10-14), then Final look
Final look: screens of a2990df (this block's commit adds no pixel), every inspection and fostering screen plus pig-profile.unavailable-actions rendered at 390 and 360 in EN and ZH beside base 7f5b627. Moved: inspection.walk-recorded, inspection.finish (`7单元签到`), inspection.review-selected (the Selected sheet, as in EN) and pig-profile.unavailable-actions in ZH; the four fostering.* at 360, and fostering.piglets and fostering.result at 390 for the label. The Move primary is one line at 360 in EN (`Move 2 to C05`) and ZH (`转移1头至B08`), 56px, type unchanged; the source crate stays in the selected tile and the crate field.
- Known, not fixed: the End walk sheet's body copy (`Recorded during this walk`, the check-in note) is still English in ZH.
- **Better because** the Move sheet fits 360 with a one-line primary that says verb, count and place, and every Inspection sheet named opens and speaks Chinese in ZH.
- Final look after the merge of main (851dcba, docs and gate only): the screens of 3b81324, rendered by the gate at 390 and 360 in EN and ZH against base 851dcba, mechanical pass; only SCOPE moved (health-record.care-states en-360, 0.03%, renders differently twice on base: noise). This line's commit adds no pixel.

# Header corners (2026-10-14)

Scope: the sheet header's corner actions and title room, by the Headers law → Corner actions and Title length (`ux/design-system/README.md`, owner ruling C, 2026-10-14; PR #165). Baselines: `origin/main` at `39637ff`, shot with `node scripts/shoot-screens.mjs` at 390 and 360, EN and ZH; titles measured at a true 360 (the phone width forced after load, so a bare page pinned to 390 cannot hide an overflow).

### Keep

- Every title that already fits names its job (`Record dead`, `Edit record`, `Filter sows`, `Move piglets`): unchanged, still the heaviest thing in the header.
- Clear and Reset keep their one meaning (`ux/laws/strings.json`), their quiet text register, their words and their presence rule (only while there is something to clear or reset).
- Bodies, rows, footers' Back and primary, the hairline and the 24px to the body: untouched.

### Problems

- **major** · Reset (Filter pigs) and Clear (Selected) sat in the footer between Back and the primary (law 2026-10-14).
- **minor** · Filter pigs showed Reset with every facet at its default.
- **major** · `Report equipment fault` (213px) does not fit the title room at 360 (204px).

### Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Reset on Filter pigs | FilterSheet footer | FilterSheet → Sheet `corner` | **fix** |
| Clear on Selected | page-built `quiet()` button in the footer content | Sheet `corner` | **fix** |
| `Report equipment fault` title (choose a pen) | sheet() title | Sheet title | **fix** (copy) |

### Self-crit

The ruling fixes the design (the boards `evidence/2026-10-14-header-corners.png` and `-header-room.png`, direction C): no competing directions. Each screen is held against its baseline and the Farrowing room.

#### Round 1 (renders at 390 and 360, EN and ZH, beside `39637ff`)
- Clear / Reset sit at the top right, 48px targets (Clear 52px, 清除 48px), vertically centred on the title block: measured 0px off its centre on every changed drawer, with and without a header line (`Farrowing record` + route line: the corner sits between the two lines, as board C).
- The footer is Back and the primary alone: the primary gains the width the quiet word took.
- Squint: the title, then the first card; the corner word is quiet and does not compete with the title.
- Cluttered, flat or bulky against the original: less in the footer, nothing added to the body; the header gains one quiet word only while there is something to clear.
- **Better because** the destructive-but-safe act (empty the draft) leaves the thumb zone beside the commit, and every drawer clears and resets in one place.


# Header gaps (2026-10-14)

Scope: the header-to-body gap (Headers law: `space-section`, 24px, the header's), flagged on `origin/main` by the header check (`scripts/check-headers.mjs`, workflow/header-checks). Layout only: nothing in the body changes but where it starts.

### Keep

- The bodies themselves (the log filter, the treatment form, the walk receipt): unchanged.

### Problems

- **minor** · Pen log (a page): the log filter bar's 10px top padding stacked on the page header's 24px (34px).
- **minor** · Walk recorded (a drawer): the receipt's 18px top padding stacked on the body's 24px (42px).

### Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Log filter bar under a page header | `.sheet-filterbar` padding (inspection-astra-concept.css) | Sheet page header (owns the 24px) | **fix**: no top padding under a page header |
| Walk receipt | `.walk-complete` padding (inspection-subpages-refinement.css) | Sheet body (owns the 24px) | **fix**: no top padding |

### Self-crit

#### Round 1
- The header check now reads 24px on these screens (0 defects at the candidate); the body rises by the stacked padding and nothing else moves.
- **Better because** the gap under every header is the header's alone, as on every other page.

#### Final look (61bc01e, pushed head; renders at 390 and 360, EN and ZH, beside 39637ff; the gate's pairs at 4571e5e)
- Reach: 19 screens moved (gate, base 39637ff), all in this change's scope (farrowing, inspection, pig-list, pig-profile, health-record, environment, fostering); `assistant.up-to-date` is the gate's known flaky screen. 272 identical, none broken.
- Problems fixed: Clear and Reset sit at the top right, 0px off the title block's centre (with and without a line), present only while there is something to clear; the footers are Back and the primary; every drawer title fits 204px and every page title 216px at a true 360 (header check: 0 defects on the changed screens); the 24px under each header is the header's alone.
- Keep as strong: titles that fit, bodies, rows and primaries unchanged; Filter sows and Filter pigs at their defaults now show no Reset.
- Squint: the title, then the first card; the corner word stays quiet.
- **Better because** the act that empties a draft leaves the thumb's commit zone, every drawer clears in the same place, and no title can collide with a corner at 360.

# Conditions (2026-10-17 to 10-19)

Scope: the walk list, its dock, the Selected review, the Actions page and the pen page. The owner's rounds on conditions and selection, built in the Inspection prototype (features/conditions/PRD.md, budget.md; PR #223). Baselines: `origin/main` at `92e0f0d`, the gate's pairs at 390 and 360, EN and ZH.

### Keep

- The pen card: header (box, pen, count, feed), tagged pig rows as the approved Animal row, the 68px rhythm, the condition tags and their order.
- The dock's two-part shape (selection on the left, the one action on the right) and the 56px footer.
- The Actions page's sections (Health, Routine), its rows and icon tiles.

### Problems

- **major** · A pen header counted only its tagged pigs (D4 · 2 pigs) while 14 more stood in the pen without ear tags, so the walk under-reported the pen.
- **major** · Pigs without ear tags had no row: their conditions and how many had each were nowhere on the walk.
- **major** · A ticked pen looked the same as all its pigs ticked one by one, and the box's cell took a square tint (owner, 2026-10-18).
- **minor** · Tagged pigs came in seed order, so a number couldn't be found by scanning.
- **major** · The dock said "1 pen · 2 pigs selected" and opened a drawer; the owner wants one total and a page to edit the selection (2026-10-17).
- **minor** · The action sheet was titled "More actions", though it is the only place the actions live; the owner renamed it Actions (2026-10-17).
- **minor** · The dock's Actions button had no icon; the owner asked for one (2026-10-17). It takes the grid glyph the pig record's Actions button already carries (a menu of acts, not an edit).
- **major** · The Actions page carried a Pigs / Pens switch in its header slot and a Health / Routine bar at the bottom; pen actions belong on the pen page (owner, 2026-10-18).
- **minor** · Pen-wide signs (coughing heard, scours on the floor) had no place except as pig conditions.

### Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Group row (pigs without ear tags) | none | Row · Animal · group (`lead`, `count`) | **new** |
| Pen header box | Row select | Row select `fill: false` | **fix** |
| Selected review | drawer | page, Row select rows | **fix** |
| Actions switch and bottom bar | Segment, page bar | none | **cut** |
| How the pen looks | none | ChoiceList in a drawer, as Pen note | **new** |

### Self-crit

- Squint, the walk: the pen header, then the urgent tags, then the group row's tags; the count field is the one control and stays quiet until ticked.
- **Better because** the pen's whole herd is on the walk with its conditions, a pen tick no longer paints a square, and the selection is one number with one place to edit it.

- More actions became a menu drawer with a verb grid (PR #224): see the block at the end of [pig-profile/critique.md](../pig-profile/critique.md); `inspection.actions` and `feed-plan.bulk` are the same renderer.

---

# Pen page (2026-10-19)

Scope: the Inspection pen page (`inspection.pen`) and the walk's pen header. Owner ruling 2026-10-19 (pen is a door; pen actions on one pen's page; no multi-pen actions; Tick all kept). Budget: `budget.md` → Pen page. Base: origin/main b34c75b.

## Keep

- The pen header's door (`C1 · 3 pigs ›`), its note mark and its feed figure, in the same place on the walk.
- The page header (`Pen C1`, `3 pigs · Unit 7`) and Back.
- Every pen verb and where it goes: pen note, feed guidance, how the pen looks, the pen log; equipment faults through the fault record (Resolve lives there).
- The note's text, author and time.

## Problems

- **major** · The pen page shows no state: an open equipment fault, today's feed, the head count and the last observation are each one tap away or missing; the page is a list of verbs under a `Pen information` heading.
- **major** · Pen and pigs were ticked together: the pen header's checkbox ticked the pen and all its pigs, mixing two subjects in one selection (owner ruling 2026-10-19).
- **minor** · Every verb row carries a second line that explains it (`Update the note for this pen`, `Transfers, health and notes`) rather than a state.
- **minor** · Reporting an equipment fault has no entry on the Inspection pen page (Farrowing's pen page has one).
- **minor** · In Chinese the log filter's `All activity` stays English, on every log that uses it (`inspection.pen-log`, `pig-list.events`, `pig-profile.log`): the registry had no Chinese for it. Shared reach: the one `feed.copy` entry (`全部记录`) translates it on all three.
- **minor** · The Chinese capture of `inspection.filters` never opened the sheet: its step tapped the English `aria-label` "Filter pigs", which the Chinese page translates. The step now taps the action (`[data-action="filters"]`).

## Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Pen verbs | Row navigation in a group under `Pen information` | Row `tile` in `rowGrid` (the More actions grid) | **fix** |
| Open faults, the pen note | the note as a record card; faults one tap away | Faults as Row navigation, then the note's record card (its weight kept), under `Needs attention` | **fix** |
| Feed, pigs, last look | second lines of verb rows, or absent | Facts | **fix** |
| Pen log | a row in the verb list | Row navigation, alone at the end | keep (a preview of its last entries said the note twice; driver look, 26777d5) |
| Pen header checkbox on the walk | Row select | — (`Tick all` on the pen page) | **cut** |

Walk (gate): the Assistant's composer and finding answer lost their text on tab switch or Back (also on main; `assistant.conversation` is walked because it shares the prototype's code). They now keep it until sent.

Order (owner, 2026-10-19, confirmed after judge round 1): the pen verbs stay on top; Needs attention follows them. Round 1 (void, calibration miss) asked for Needs attention first; the owner kept actions first.

# Find a pig and Scan ear tags (2026-10-20)

Scope: the walk's Search and Scan ear tag, which opened one drawer for both jobs. They now open the design system's Lookup pages, as Farrowing's Find a sow and Scan ear tags do (owner decision 2026-10-12: search and scan are different jobs; the pattern is shared).

## Keep

- The walk's roster row (owner approved 2026-10-12): the tag over the stage line, the condition tags on the right, the tick box beside the door. Scan's rows are that row, unchanged.
- Opening a pig: a result still opens her pig record here, and Back returns to where the worker was.
- The walk's Actions for ticked pigs (the page the walk's own selection opens): Scan's Actions is that page.
- The dock: Scan ear tag stays the primary, Search the icon beside it.

## Problems

- **major** · One drawer did two jobs: Scan opened the search drawer with "Camera scanning is not connected" and "Try sample tag 000306"; the owner ruled search and scan different jobs (2026-10-12).
- **major** · Search listed every pig of the unit before anything was typed ("7 pigs found"): a browse list, not a search (owner: nothing is listed before typing).
- **major** · Search covered this unit only ("No matching pigs in this unit."); the owner ruled search global, results grouped by unit.
- **minor** · The result row said the pen and the raw stage ("Pen C1 · Gestating") under the tag with an empty right side, not the animal row's tag-left, place-right shape.
- **minor** · Scanned pigs were not collected: each scan replaced the last.
- **minor** · The walk's Actions had no Transfer, one of the general actions (owner, 2026-10-12). It joins the everyday verbs as the entry point to the Transfer feature, which is not designed yet (owner, 2026-10-20): the tile says so in a notice.

## Parts

| Part | Drawn by today | The component whose job it is | Keep / fix / cut |
|---|---|---|---|
| Search and scan drawer | page-built (`inspection-astra-concept.js`, a Sheet with a Field) | Lookup (find, scan) | **fix**: two Lookup pages |
| Result row | Row · Animal with an empty right | Lookup's find row (Row · Animal, the place on the right) | **fix** |
| Sample-tag button, camera note | page-built | (prototype chrome) | **cut** |
| Scan row | none | the walk's roster row (Row · select + door) | **keep** (reused) |

## Self-crit

#### Final look (the pushed head of claude/adoring-antonelli-34e06a; its screens are b61dca2's, which the gate rendered at 390 and 360 in EN and ZH against main 6f747c0: mechanical pass)
- Problems fixed: two pages for two jobs; nothing listed before typing; every unit searched, one card per unit, this unit first; the result row is tag left, pen right; scans collect, newest first, a repeat lights its row.
- Keep as strong: Scan's rows are the walk's roster rows, unchanged; a pig opens her record and Back comes back; Actions is the walk's.
- Squint: Find, the field, then the first card's tags; Scan, the title, the first card's rows and their tags, then the footer's one act.
- House reference: Farrowing's Find a sow and Scan ear tags (the same part).
- **Better because** each job has its own page that does only that job, and the worker sees the same pages in Inspection as in Farrowing.

---

# Tile grid: one row up to five (2026-10-20)

Scope: the pen page's verb grid (`inspection.pen`: Note, Feed, Observe, Fault, Tick all) and the Actions drawers (`inspection.actions`, `inspection.pen-actions`). The facts drawn are unchanged (budget unchanged). Owner ruling 2026-10-20: one row up to five tiles, two rows only from six.

## Keep

- Every verb, word, icon and order; the pen page's order (verbs, Needs attention, Now, Pen log).

## Problems

- **major** · The pen page's five verbs drew 3 + 2, and four-verb drawers 2 + 2: a short second row and a gap (owner, 2026-10-20: two rows only from six).

## Parts

| Part | Drawn by | Keep / fix / cut |
|---|---|---|
| Pen verbs, everyday verbs | Row `tile` in `rowGrid` | **fix** (one row up to five) |

## Self-crit

- **Better because** the pen page's verbs are one line above Needs attention, so what needs someone moves up the screen; six and more keep two even rows.

# Chinese pass (PR 244), critique

Scope: the words only. At `?lang=zh` these screens read in English where the Inspection prototype draws them: the walk list's stage days (`Gestation · 40d`), Go to pen (its hint, `Not in unit` on each pen, `N health`, the layout line), Inspection filters (Production stage, Disease or symptom, Any care, Show pigs), Find a pig, the pen note and pen log (Activity, Dates, entries, weekdays), the walk log, End walk and Walk recorded. Nothing is added, moved or cut in EN.

## Keep

- Every surface, row, order, weight and colour as it is: the change replaces English words with Chinese in the same place, in the same component, at the same weight.
- EN exactly as it is.
- Ear tags, pen codes, medicine and brand names, the worker's name, RFID, record numbers and the units mL and °C stay in Latin script; kg reads 公斤 (as on main) and mm reads 毫米.

## Problems

- **major** · At ZH 360 the parts above read in English beside Chinese, so a Chinese-reading worker reads two languages on one screen (P2: read in two seconds).
- **minor** · Dates read in English forms (`1 Aug 2026`, `Aug 1`, `Thu`) and day counts as `40d`.
- **minor** · Copy that is longer in Chinese has to fit its component at 360 (a pen-map tile holds four characters: `Not in unit` reads 非本单元).

## Attention budget

Unchanged: each screen shows the same information in the same order as on main, in Chinese. Cut list: nothing is cut.

## Inspection recount · 2026-11-27

### Keep

The Inspection pen door, existing five pen tools and pen log stay in their current hierarchy. The normal Inspection search, scan, pen map and Farrowing entry stay distinct.

### Problems

- Major: `inspection.pen` on `df82ba5d` has no live Count action. The older `inspection.set-count` screens point to the archived quantity-calibration deck.
- Major: the retired deck does not show a live staged count for each pen or a unit review when the net number stays the same but the tag identities differ. Boards 5–12 show the replacement.
- Major: disposition and allocation at the save boundary are incomplete in the source. Show what was observed, and keep unresolved writes as open decisions.

### Parts

Use RowGrid for the Count door, Page/Sheet and its footer for each surface, PenMap for the map geometry, Stepper for whole-pen count, ChoiceSearch and selectable rows for ear tags, and navigation rows and Log for the review and audit. Pass count-specific content through the optional PenMap count tiles. This use is scoped to Inspection.

### Self-crit

At 390 px the Count tile sits next to the existing pen tools, so the worker can reach it from the pen they are looking at. The existing map's Back stays in place and Recount opens a dedicated map that can distinguish a staged observation from its original number. The pen's dominant number, search-and-scan, then Done match the canvas order. The review keeps the original and observed totals on either side of the differences, so a net-zero identity change still has two explicit rows.

#### Pen input follow-up · 2026-11-27

The previous count hero put the label inside its card, reduced the untouched ear-tag state to one line, and omitted the history and bottom-left tally. The [layout comparison](count-layout/canvas.html) matches the reference's hierarchy with Stepper Well, a Panel with ChoiceList's empty state, and evidence Rows. The footer keeps the sample-derived untagged number and tag confirmation beside Done. The compact Stepper uses the current white page surface. D4 uses the prototype's recorded two tagged pigs so the displayed counts and sample behave consistently.

#### Unit map follow-up · 2026-11-27

The previous map had one count, green figures on white tiles and an action-only footer. The [layout comparison](count-layout/canvas.html#unit) shows the progress card with one segment per occupied pen, the full done face and its key, and the pending pens and recorded stock beside Finish. A green zero distinguishes a verified empty pen from the quiet Empty state. The fixture retains the physical Inspection map and shows original recorded stock where the reference illustrates a disputed adjustment.
## Entrance consistency (2026-11-19)

- Reviewed the [old and new 390 px frames](consistency-round/review.html). Find returns to its typed results again; Scan keeps both selected rows after a detour into one pig’s Actions. The destination and the subjects are visible in the same place before the next action.
- A scan and a walk still use the same Lookup/Row patterns. The fault indicator fits next to the note and pen code without changing the pen door; resolving the last fault clears only the indicator and keeps the log. The Atlas specimen uses the real Fault button and field picker.
- The [decision board](consistency-round/decisions.html) shows the separate Farrowing pen tools, cross-unit scope, earlier count flow and handoffs. These need a product decision before the prototypes converge.

## Applying the 2026-11-20 decisions

The review proposal repeated a move button below every outside pig, making one result look like two rows. The destination sheet put the full catalogue and submit action in the same space. Keep the physical unit/pen grouping; use one tappable row, a short choice of intent and a full-page searchable catalogue. In the 48-pen example, C12 is reachable without scrolling; selecting it opens a separate review. The before/after captures and the exception paths are in [操作链路](decision-round/canvas.html).

## Move and scan feedback · 2026-11-21

The original scan arrival wash made a checked animal look like a second selection state. The checkbox now provides the selection mark, with the same row background. The transfer receipt names the result and location once. The shared PenMap keeps the search visible while the worker looks through long rooms, and the source details show batches before a mixed move is committed. The [walkthrough](decision-round/canvas.html) includes the source and target log captures.
# PenMap propagation to Inspection (2026-11-16)

## Keep

- The current 4 × 6 walk map, amber/white/quiet colour mapping, peek, and landing cue remain the baseline. Inspection has no blue level or per-pen checked state.

## Problems

- **Major:** the host fixes the map to the 4 × 6 sample, so the current PenMap's long and mixed room rules do not appear on an Inspection screen.
- **Major:** the generic host click handler redraws the sheet on Whole room, resetting the new component view. The approved canvas shows the failure and correction.
- **Minor:** the screen metadata and budget omit Whole room and room-shape variants.

## Parts

| Part | Drawn by | Call |
|---|---|---|
| Colour key, Entrance, tiles, peek, Whole room | Shared PenMap and Sheet | Keep; pass the sampled room's PenMap props. |
| Footer Back | Shared PenMapFooter | Keep; remove obsolete range parameters. |
| Dock Pen map entry | TaskDock | Keep for a room with more than one pen; omit for a one-pen room. |
| Tap to pen and landing cue | Host plus shared PenMap | Keep; leave Whole room and shared-tile taps to PenMap. |

## Self-crit

After the owner agreed to the offline canvas on 2026-11-16, the built 4 × 6 map remained visually the same. The long room adds Whole room, and shared tiles keep amber/white/quiet marks without a blue or checked state; a shared C1–10 tile returns to C1. A one-pen walk omits the map entry. Forty atlas shots across the two features at 390/360, EN/ZH rendered successfully. The Chinese map title and legend exposed an old host translation collision during review; the host now supplies 栏位图 and 需处理 directly, and the 360px Chinese Whole room shot reads correctly.
