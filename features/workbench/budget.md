# workbench: headers, information budget

Scope: the headers only (the shared Headers change). Bodies keep their own budgets.

## Inventory

- The page's name, the farm, the section, the unit, a description of the page, the source of a finding.

## Questions

1. Where am I? (the title) 2. How do I get back? (Back, top left)

## Levels

- No header line on any Home page or drawer: the farm, section and unit are scope (on Home itself, one Back away); descriptions are cut.

## Headers (2026-10-13)

The header line of every surface of this feature, decided by the Headers law (`ux/design-system/README.md#headers-law-owner-2026-10-13`, owner 2026-10-13). The default is no line; each kept fact names its question and passes the Back test.

| Surface | Hub or action | Header line | The worker's question it answers there | Back test |
|---|---|---|---|---|
| Every page and drawer of this feature | action or destination off Home | none | | Back reaches Home, which shows the section and unit |

Ambiguous, quieter option taken: The PREVIEW badges (prototype chrome) stay where they were.

Chains walked on the real Back path after this change (crit round 1): no surface here writes to or is about one animal without showing it on screen or one Back away; no line changed.

The Schedule (2026-10-19) has no header line either: the date range is its title and the week number and section are its one small line, because the section is not one Back away there (✕ returns to Home, which shows it).

## Overview body (2026-10-19)

Inventory: per production task its name, batch, phase, Day N of N, count due now, supporting counts, outcome so far, progress label and fraction, scope ("All units"); triage marks, open cases, treatments given, withdrawal, deaths, walks; health and other tasks with order numbers, destinations, pickup times, units; future tasks; tasks closed today; the sample date.

Questions, in order, for a worker opening Home at the start of a shift: 1 Is anything late? 2 What production work is on today, and how far through its run? 3 Who is waiting for care? 4 What else is open, and where? 5 What starts soon? 6 What did we finish?

| Fact | Level | Where |
|---|---|---|
| Overdue part of a task; a task past its plan | Act now | Red part of the count line ("5 now · 2 overdue"); "6 overdue", red run segment |
| Count due now, with a short word | Act now | Tile slot 3 |
| Pigs marked to treat, aging since yesterday | Act now | Health card, To treat (plain line) |
| Next count when nothing is due yet | Coming up | Tile slot 3 in grey ("8 tomorrow"); timers in the task and on the Schedule |
| Day N of N | Live | Tile slot 4 |
| Pigs marked Monitor | Watch | Health card, Monitoring |
| Other work: what, where, how many | Live | Other list row |
| Future tasks | Coming up | The Schedule, not Home |
| Everything recorded, task still open | Act now (quiet) | Tile slot 3: tick "Ready to close" |
| Closed today | Settled | One quiet line under Production |

Cut from the Overview: phase, supporting counts, outcomes, progress labels, "All units · View task" (the Overview is all units; the tile is the tap), order numbers, walks, withdrawal as a Health fact (it shows on the row it blocks), deaths, open cases by disease, the sample date and the headline-number strip.

To treat / Monitoring drawer (2026-10-19): which pig (tag), where (unit as the group, pen), how it is treated ("Hospital", "In place"), how long it waited ("1d"), what it has (condition tag). Cut: colour on every row (the title says what to do), the mark time, who marked it.

How to read the board (2026-10-20): one row per mark a cell can carry, each the cell as drawn, a name and one plain line: Done, Today, Planned, Estimate, Waiting on today, Past its plan, Nothing due, Continues. The question is "what does this cell mean?", so every mark on the board has a row and nothing else does. Continues was added because the arrow had no row.

Empty sections (2026-10-20): the question is "is anything here for me?", so an empty section answers it in one quiet line in its own card, in the section's usual place, and says nothing else: no zero, no count, no next date (the Schedule link on the heading holds what comes later). Cut: the "Nothing marked" row with no chevron (a zero row is absent).

## To treat / Monitoring page (2026-10-20)

The drawer becomes a page (owner, 2026-10-20: "what if we have 100 pigs that need treatment in that list? … we need to make it a list with filters"; then "everything goes inside the filter, search bar at top, flat list"; "scan and search goes hand in hand"; no waiting filter). Real volume: a heavy Gestation day has about 100 pigs to treat across three units, 3–5 in a pen, and about 60 under watch.

Inventory, per pig: tag, unit, pen, care (hospital pen or treat in place), days waiting, condition (one or more), who marked it, when, the walk it came from. Per list: the total, the count per unit, per care, per condition, per wait.

Questions, in order, for a worker opening the list: 1 Which pigs, where (unit, then pen, in walking order)? 2 What does each one have, and is it moved or treated in place? 3 Has any waited since yesterday? 4 Is this pig on the list (the one in front of me)? 5 Only mine: one unit, one care, one condition.

| Fact | Level | Where |
|---|---|---|
| Tag | Live | Row, line 1 (the identity, ink) |
| Unit | Live | Card heading, one per unit (never on the row) |
| Pen | Live | Row, line 2, first; the list runs in pen order |
| Condition | Watch | Row, right, plain tag (no colour: the title says what to do) |
| Care: Hospital / In place | Live | Row, line 2 (To treat only) |
| Days waiting ("1d", "2d") | Act now (quiet) | Row, line 2, last; only when a pig waited since yesterday |
| Find one pig | Live | The search at the top (tag as typed, or a pen code), with Scan ear tag inside the field |
| Narrow the list | Live | The filter: unit, care, condition; the button carries the number applied |
| The total and counts per facet | Settled | The filter's "Show N pigs" and the condition list, not the page |

Cut from the page: a waiting facet (owner: "1d" on the row says it), a dock (scan sits in the search), a lens or chips above the list (the owner put every facet in the filter), the total on the page (the Overview row shows it; the filter's commit shows the narrowed count), who marked it and when (the walk's record holds them), colour on any row, pen cards (marked pigs are 1–5 a pen, so a card per pen spent a header on every one or two rows). Monitoring drops care: a mark to watch has none.

## Saved work on Home (2026-10-21)

| Part | First | Then | Quiet | Cut |
|---|---|---|---|---|
| Header control | That records are on this phone (the icon is there at all) | Signed out: the alert glyph in red | Ink, no number | The pill, its colours, the spinning mark, "Fix", the island |
| Task tile | The task's to-do and run, as before | "↑ N": that task's records still on this phone | Ink-2 on the run line, never red | Nothing else added to the tile |

---

# Milestone 1 node cards (the new phone app, canvas)

Written in the Discover step of the [milestone loop](../../docs/design-workflow/milestone-loop.md), from the owner's December rulings and the research in [heat-check](../heat-check/budget.md) and [inspection](../inspection/budget.md). The sections above are the older app's and stay as they are. Words follow the [phone app words](../../ux/laws/glossary.md#phone-app-words-home-the-unit-and-tasks-in-a-room-milestone-1).

## Node: Today

Status: in design · Milestone: 1 · Canvas: [Home page](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28)

### The moment
06:00 in the staff room or the first corridor, phone in a bare hand before gloves go on; later, glanced at between rooms with gloves on. Opened at the start of the day and 5–15 times after. The worker came to know what to do next and where.

### Stories
| # | As a … I want … so that … | Share | S/I |
|---|---|---|---|
| 1 | As a worker I want to see my next step and where it is, so I walk straight there | every opening | S: owner, 10–11 Dec |
| 2 | As a worker I want to see what I have done today and what is left, so I can pace the day | several times a day | I |
| 3 | As a worker I want to read a note left for me before I reach the room it is about | most days | S: owner, 11 Dec (notes between rooms) |
| 4 | As a worker I want to see who else is working the same building, so we don't do a room twice | some days | S: owner, 9 Dec (people while following the plan) |
| 5 | As a worker I want to leave the plan and go to any room, so an emergency or a call doesn't trap me in the plan | weekly | S: owner, 12 Dec (off-plan entry) |
| – | Not supported: reordering or editing the plan on the phone (the console plans) | | S: owner, 3 Nov |

### Questions, in order
1. What do I do next?
2. Where is it?
3. How much of today is left?

### Facts
| Fact | Answers question | Level | Shown as | Typical value | Rare value |
|---|---|---|---|---|---|
| The next step's title (what you do) | 1 | L1 | words | "Check heat, then walk" | "Move sows to farrowing, then wash" (34 chars) |
| Where the step happens (building and rooms) | 2 | L2 | words + the map | "Service 1 · 3 rooms" | 6 rooms over 2 buildings |
| Step number | 1 | L3 | number in the step's dot | 2 | 9 |
| Finished steps: when they finished and what they found | 3 | L3 | time left of the line, one result line | "07:42 · 9 in heat" | a step ended early, 3 open |
| Steps left today | 3 | L4 | implied by the list | 3 of 5 | 8 steps |
| A note for a room in the step | 1 | L2 when it is about the next step, else hidden inside the step | a message from a person | "Leave the lights on in lane A" | 200 characters, from the vet |
| People working with you | 4 | L4 | initials on the map, once per building | 1 | 4 |
| Batch and Day x of y | — | never on Today | cut: it belongs to the task, one level in | | |

### Test data
- **Typical:** 5 steps; step 1 finished 07:42 ("9 in heat"); step 2 next ("Check heat, then walk", Service 1, 3 rooms); one note in step 2; one colleague in Service 1.
- **Crowded:** 9 steps; a 34-character title; a step over 6 rooms in 2 buildings; three notes, one 200 characters; four colleagues; a step ended early with 3 open.
- **Changed:** a colleague finishes room 2 of your next step while you watch: its count drops, the step stays next.

### Words
| Slot | Text | Budget (chars at 390px) | States |
|---|---|---|---|
| step title | what you do, verb first | 34 | next · later · finished (time + result) · ended (flag) |
| step place | building · n rooms | 24 | |
| finished result | the step's one result | 26 | "9 in heat", "3 open" |

### Parts
| Part | Shared component | Slot each fact lands in |
|---|---|---|
| Step row | the Today timeline row | title, place, dot with number, time column |
| Note | the note (a message with a person) | person + time, text |
| Map | the farm map | rooms of the focused step, initials |

### Leaves it must hold
Every task type is a step's job: heat check, room walk, pregnancy check, treatment, a move. The step title says what you do; a step with a data-request task (pregnancy check) finishes by itself and shows its result the same way.

### Open
- Does a step that someone else finishes leave your list or stay as finished by them? Recommendation: stays, finished, with their initials.

### Scan key
1. "Check heat, then walk" (the next step's title). 2. "Service 1" (where). 3. "Step 2 of 5" or "1 done". Dangerous: reading a finished step as next.

## Node: A step's rooms (the room's list)

Status: in design · Milestone: 1 · Canvas: [Home page](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28), rounds 9–13

### The moment
At a room door, gloved, about to go in. One room at a time; 1–3 rooms a step, up to 6. Looked at for a few seconds before entering, and again during the walk to remind themselves.

### Stories
| # | As a … I want … so that … | Share | S/I |
|---|---|---|---|
| 1 | As a worker at the door I want to see what this room needs today, so I know what to carry and in which order | every room | S: owner, 11–12 Dec |
| 2 | As a worker I want each job's why and target, so I don't open each one to find out | every room | S: owner, 12 Dec (primer) |
| 3 | As a worker I want to start a task with one tap | every room | S |
| 4 | As a worker I want to reopen this list in the middle of a walk | some rooms | S: owner, 12 Dec |
| 5 | As a worker I want to see a room I finished, what it found and what I left open | end of each room | S: owner, 12 Dec ("3 open") |

### Questions, in order
1. What does this room need today?
2. For each: why, and what is the target?
3. How far along is each?

### Facts
| Fact | Answers question | Level | Shown as | Typical value | Rare value |
|---|---|---|---|---|---|
| Room name | 1 | L2 (header) | words | "Gestation 2" | "Farrowing 12 (west)" |
| Each task or job name | 1 | L1 for the group | words | Heat check, Room walk | 5 jobs |
| Why it is here | 2 | L3 | words | "Batch 37 · Day 2 of 3", "Off feed 2 days" | two reasons |
| Target | 2 | L3 | value | "under 39.5 °C", "3.0 kg a pig" | three feed curve steps, each its own target |
| Progress | 3 | L2 | figure | 0/5 | 14/44 sows |
| Monitor | 1 | L2 | a number, never a completion | 3 | 8 |
| A note in the room | 1 | L3 | a message | 1 | 3 |

### Test data
- **Typical:** Service 1: Heat check (Batch 37 · Day 2 of 3, 44 sows) and Room walk (Backfat 0/5 · 16 to 18 mm; Feed change 0/3 · 3.5 kg a day; Monitor 3).
- **Crowded:** Gestation 2: Temperature 0/1, Feed change 0/3 with three curve steps (Batch 34 day 85 · 3.0 kg; Batch 33 day 100 · 3.5 kg; Batch 35 day 70 · 2.6 kg), Monitor 8, Backfat 0/12, an ask from another worker (200 characters), a feed plan line.
- **Changed:** a colleague records 2 of the 3 feed changes while you read: 2/3.

### Words
| Slot | Text | Budget | States |
|---|---|---|---|
| job name | one or two words | 14 | not started (0/n) · part done · done (tick) · open after Finish |
| why | batch, day or reason | 26 | |
| target | value and unit | 16 | |

### Parts
The room's list row (a job row) and the task row; the note. One list per room, no card inside a card.

### Leaves it must hold
Pregnancy check (a count with no Finish), treatment (named pigs, a due time), a move (a count and a destination), an ask with no target.

### Open
- Feed change: does the worker set each feeder by hand on a curve-step day, or only check? It decides whether Feed change has a completion. Recommendation: it has one (n/n) only where feeders are set by hand.

### Scan key
1. The job names, top to bottom. 2. Which has the most left (the largest remaining figure). 3. "Nothing done yet" / "2 of 3 done". Dangerous: a monitor number read as a progress count; a target read as a reading.
