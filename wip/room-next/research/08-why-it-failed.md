# 08 · Why the rounds keep failing

22 December 2026. Read-only study. This is about the way of working. The faults themselves are in `00-audit.json`.

Every section keeps three things apart. **FOUND** has a source. **REASONED** is my inference. **UNKNOWN** needs a farmer or the owner.

Short names for sources:

| Name | File |
|---|---|
| AUDIT | `wip/room-next/research/00-audit.json` |
| NEW | `wip/room-flow/` (the prototype of 22 December) |
| LOG:n | line n of the log of the session that built NEW (`1f4f5291….jsonl`). Times are UTC, local time is one hour later |
| OPEN, R9, R10, R11 | `mobile-design-catchup-653f58/wip/room/notes/OPEN.md`, `ROUND9.md`, `ROUND10.md`, `ROUND11.md` |
| UNIT, STEP, TODAY, HOUSING, NAMES | `…/notes/rulings/unit-map-execution.md`, `step-room-round10-rulings.md`, `today-walk-order.md`, `housing-modes.md`, `task-description-rule.md` |
| STUDY, BRIEF | `mobile-design-catchup-653f58/wip/room-astra/old-map/STUDY.md`, `BRIEF.md` |
| DW | `docs/design-workflow/` |

---

## 1. The answer on one page

1. **The picture came first every time.** No round began with a written list of situations, of states over time, of ranked facts, or of pixels. 31 of the 68 known faults come first from one of those missing lists. 53 of 68 are touched by one.
2. **Decisions are kept as a diary, not as a list that can fail.** 41 of 68 faults go against something already ruled or already solved. Of the owner's 19 points on 22 December, 10 had been said or ruled before.
3. **The starting point was always the last version.** What that version had already lost could not be seen as lost.
4. **The designer also set the exam.** The same author chose the sample pigs, the tests and the reviewers' briefs. Two briefs told reviewers not to report a broken ruling.
5. **The repo's gates sit after the owner's yes, on another path.** No room round in `wip/` met them.

Causes 1 and 2 make the faults. Cause 3 spreads them. Cause 4 hides them. Cause 5 lets it repeat.

More testing would not have helped. NEW passed 230 logic tests, 34 journeys and 372 screen states (LOG:3884). Its reviewers wrote 93 findings, and 48 on round 13 before it. The owner then made 19 points in 24 minutes (LOG:3958 to 4833).

The cure is five short tables before drawing, one script that fails, and one judge who does not take the designer's excuses. Section 5 has them.

---

## 2. Timeline

### 2.1 Rounds

FOUND, unless marked.

| When | Version | Kept or solved | Lost or flipped | What in the way of working let it happen |
|---|---|---|---|---|
| 30 Nov to 4 Dec | Rulings on housing; the Android heat check | Stalls and Loose tabs, scan, Identify and Count, ticking several (UNIT:66, HOUSING:17) | – | – |
| 8 to 12 Dec | Old unit map, rounds 1 to 34 | Tabs put back after the designer deleted them (UNIT:66). Search at the bottom (UNIT:45). Arrows by direction (UNIT:90). **"Never design for a fixed number of things"** (UNIT:250) | Tabs, for a moment | Rulings were written as a story of rounds, inside one 54 KB file |
| 12 Dec | Milestone loop written (commit 8158645d) | "Words only" first, crowded data, owner's catches replayed (DW/milestone-loop.md:31, :48, :49) | – | Never used for the room (section 6) |
| 15 to 17 Dec | Rulings on the step room | "Discuss the information first, then draw" (STEP:67). Group pens "a dedicated pass later" (STEP:98) | That pass is not in any note I found | The promise had no owner and no date |
| 18 to 19 Dec | Rounds 6 and 7 | – | Round 6 passes every mechanical check, reviewers find 99 defects; round 5 had 99 too (OPEN:369) | Checks measured the drawing, not the work |
| 20 Dec, 03:48 | Round 8 | – | Tabs (OPEN:246), the wide view, scale (OPEN:122) | Redrawn without the old map beside it |
| 20 Dec, 08:36 | Round 9 | Tabs back (R9:18). Breeding rebuilt from the old flow | "Stepping past means checked": the designer's call, refused by the owner | 45 faults found before the owner saw it (R9:88), and not this one |
| 20 Dec, 12:50 | Round 10 | True scale, one map to drag | Tabs, floor, aisle, status lines and marks (OPEN:35, :41) | One sentence ("looks really dirty") was answered by taking everything away. Reviewers never saw the old map (OPEN:43). Second model: "good enough to show the owner" (R10:80) |
| 21 Dec | Round 11, own line | Old map's look back; ear tag scan built | Tabs still out. OPEN:133 left them "to settle while building" | **First step was writing down the old map's rules** (R11:67). What was on that list came back. What was not on it stayed away |
| 21 Dec | Rounds 11 to 12, the other model's line | Its own aisle layout, search as an icon | Ear tag scan, true scale | Began from round 10's code. Its brief names neither search nor scan by ear tag; the study that does is "Advice, not orders" (BRIEF:26, STUDY:117–122) |
| 22 Dec, 09:57 | Round 13 | Doses by medicine, a routing card | No tabs, no scan, inside of a pen locked | Built on round 12 |
| 22 Dec, 10:24 to 13:22 | NEW | Status on every pen | 21 more rulings (section 3) | Section 2.3 |

That is about nine versions in three and a half days.

### 2.2 What went back and forth

FOUND from the notes and the code of each version.

| Decision | Path | What flipped it |
|---|---|---|
| Stalls and Loose tabs | yes (Android) → deleted → back (8 Dec) → gone r8 → back r9 → gone r10 to NEW | "Why can't I pan" was answered by removing the tabs' screen |
| Drag inside a pen | yes → own screen r8, r9 → one map r10, r11 → own screen r13, NEW | A new drawing each time |
| True scale | flat r8, r9 → true r10, r11 → short again r12 to NEW | Pens did not fit; no pixel sum was made, so the rule gave way |
| Wide view | three depths → squeezed r7 → gone r8 → back r9 → gone r10 → overview r13 → gone NEW | Same |
| Ear tag scan | drawn (old map) → absent → built r11 → absent r12, r13, NEW | A second line started from older code |
| Search | bottom, drawn → absent → pill r11 → icon → "Find pig or pen" r13 → icon at the top → round key above the card (NEW) | Never designed, only placed (STUDY:121) |
| Floor, aisle, marks | yes → stripped r10 → back r11 | One sentence answered too widely |
| Task name on each pen | none → all r8, r9 → tag only r10 → "Weaned 5 d" → "Check heat" → "Heat due tomorrow" | No ranking of facts |
| Pen code beside the tag | ruled out 12 Dec (STEP:41) → back r9, r13, NEW → on 22 Dec the owner wants places named by pen (LOG:4153) | Two rulings about two questions, never joined |
| Walk marks inside a task | hidden (STEP:93) → hidden r9, r10 → owner missed them → shown | Owner's own change |
| "Not yet" | absent r9 → added r10 → r11, r13, NEW | A rule for cards ("each tab is one question") filled in a key nobody asked for |
| Left and right arrows in a pen | ruled 8 Dec → r9 → changed by the designer r10 | No test on the rule |
| Record key | drawer → map r9 → above the card r13 → drawer NEW | No test on the rule |

REASONED. Thirteen decisions moved. The owner's own change of mind explains one for certain (walk marks) and part of one more (pen code). The other eleven moved because nothing held them.

### 2.3 How the last round began

FOUND in the log.

| Time (UTC) | What happened | Source |
|---|---|---|
| 09:23:43 | The request | LOG:17 |
| 09:24:00 | `OPEN.md` and the handoffs read in full | LOG:125 |
| 09:24:10 | Round 13's code copied, **27 seconds after the request** | LOG:136 |
| 09:28:49 | First context summary. The full text of the notes is gone from view | LOG:349 |
| 09:33:43 | The map rulings and the walk rulings "re-read". The answer was 129.3 KB. **Only the first 2 KB were shown, and the saved file was never opened** | LOG:530, 537 |
| 09:37:36 | First edit of the drawing, 14 minutes in | LOG:628 |
| 12:26:54 | "The new version is ready" | LOG:3884 |
| 15:34:38 | The owner pastes the feedback on rounds 12 and 13. It was in no file until then | LOG:4036 |
| 15:38 to 15:55 | First look at the design system, the feature specs, the study of the old map and the breeding spec, by the main session | LOG:4304, 4396, 4417, 4858 |

- Eight context summaries fell between the request and the end of building (LOG:349 to 3270).
- 23 helper logs were written during the build. None mentions the feature folders of heat check, breeding, pregnancy, return check or find pig (my search).
- The 2 KB case matters. `unit-map-execution.md` holds the tabs, the search, the arrows and "never design for a fixed number". Later searches pulled single lines out of it (LOG:529, 2228). The words "what if there is 6" appear nowhere in the log before the version was handed over.

REASONED. "Read the rulings first" is not a step that can be trusted. It cannot be seen whether it happened, and its result is lost at the next summary.

### 2.4 More checks, same number of faults

FOUND.

| Round | Checks | Reviewers found | Owner |
|---|---|---|---|
| 5, 6 | All mechanical checks pass | 99 and 99 | – |
| 9 | – | 45 (R9:88) | Refused the "checked" idea |
| 10 | Second model: ready to show | 4 directions, two reviews | "completely gutted" (OPEN:35) |
| 11 | 264 tests, 184 click steps (HANDOFF:93, :99) | 71, 57, 16 (R11:69–72) | Not in the notes |
| 11, other line | 200 checks, 140 steps, 4,462 states (room-astra/RESULT.md:19) | – | 13 sections of feedback on 12 and 13 |
| NEW | 230 tests, 34 journeys, 372 states | 55, 30, 8 (and 48 on round 13 before the first edit) | 19 points |

REASONED. The number of checks went up and the number of faults did not go down. The checks answer "does what I drew work". The faults are about "should this be drawn".

---

## 3. All known faults, by the step that would have prevented them

### 3.1 How I counted

- The audit lists 47 losses. After its own double-check, 40 are real, 5 were overtaken by later rulings and 2 were wrong. Five of the 40 are the same fault listed twice. That leaves **35**.
- The owner made 19 points on 22 December. Two are already in the 35. That adds **17**.
- The audit's four traces hold **16** more.
- Total: **68 different faults**. The full list is in the appendix.
- Each fault has one **first** step: the earliest step that would have stopped it. It can also have **helping** steps.
- The nine steps are the ones named in the task. Choosing the first step is my judgement (REASONED). The counts were made by script from the list.

### 3.2 Count per step

| Step | First | Helping | Touched in all |
|---|---:|---:|---:|
| Carry rulings forward | **21** | 20 | 41 |
| Rank information | **11** | 6 | 17 |
| Shared parts | **8** | 8 | 16 |
| List situations | **8** | 4 | 12 |
| Judge fitness, not function | **7** | 13 | 20 |
| Measure space | **5** | 9 | 14 |
| States over time | **5** | 8 | 13 |
| Know the work | **2** | 18 | 20 |
| Check with hard data | **1** | 9 | 10 |
| **Total** | **68** | | |

Grouped:

| Group | First | Touched |
|---|---:|---:|
| Think before drawing (work, time, situations, information, space) | **31** (46%) | **53** (78%) |
| Carry rulings forward | **21** (31%) | **41** (60%) |
| Shared parts | 8 (12%) | 16 |
| Judge and test (fitness, hard data) | 8 (12%) | see table |
| At least one of the first two groups | – | **66** (97%) |

The two outside both groups are the dirty colours and the "Nothing picked" key.

### 3.3 How firm are the counts

- **Rulings could be higher.** Every one of the 35 audit losses is a ruling that was not carried. If all of them are booked there, that step has 38 first places, not 21. The other steps then have 30. I booked a fault elsewhere when carrying the sentence would not have been enough, for example when the ruling needs a waiting state that nobody had modelled.
- **"Know the work" looks small (2) but touches 20.** It rarely fails alone. It shows up as a missing situation or a missing state.
- **"Hard data" looks small (1) but touches 10.** Hard data does not prevent a fault. It makes it visible. Without it the other steps look finished.
- **"Space" is probably too low.** Report 07 measures it. My list has only what somebody already noticed.
- The list is what the owner and the audit found. Faults nobody has seen are not in it (UNKNOWN).

### 3.4 Two facts that weigh more than the counts

FOUND.

1. **19 of the 40 real losses were already in round 13, and 21 are new in NEW.** So each new round fixed some things and lost about as many.
2. **Reading a rule did not protect it.** `OPEN.md` was read in full at 09:24:00. 20 of the 66 rulings checked in its audit are lost (30%). The rulings folder was read in part, some of it only as a 2 KB preview. 20 of 74 are lost (27%). The rate is the same. (REASONED: a rough comparison. The two sets differ in kind, and one of the 20 in the first set comes from another file.)

### 3.5 The owner had said it before

FOUND for the sources. "Yes" means the same point, "near" means the same complaint about another drawing.

| Owner's point, 22 Dec | Said or ruled before? |
|---|---|
| Three jobs on one pig; 50 loose pigs; one fix, one watch | **Yes, 9 Dec**: "what if there is 6, what if there is only 1, what if there is none" (UNIT:250) |
| Go into the group pen; Stalls and Loose tabs | **Yes, 8 Dec** (UNIT:66, :74) |
| Search; scan | **Yes, 8 Dec and 30 Nov** (UNIT:45, HOUSING:17) |
| The same words on every pen | **Yes, 12 Dec**: "why shown again when users see it already" (STEP:41) |
| Name the round on Finish | **Yes, 11 Dec** (NAMES:8) |
| Waiting for the second mating | **Yes, 17 Dec**: "Statuses … must say what they are" (STEP:185) |
| Dirty colours | Near, 20 Dec (OPEN:41) |
| What the finish sheet should say | Near, 12 Dec: "think about what is the most important for users here" (STEP:19) |
| Start breeding after leaving | Near, 20 Dec (OPEN:299) |
| Pen, not pig, on the back key; empty space; next task; "Not yet"; finish per room; one batch in several rooms | No, new |

**10 yes, 3 near, 6 new.** This is why the owner feels that every issue has to be picked out one by one.

---

## 4. The underlying causes, each tested

### Cause 1. No written model of the work before the picture

**Claim.** The screen was drawn from an example, and the example was made to fit the screen.

**Evidence, FOUND.**
- Seven sample rooms have a fix, and each has exactly one. A reviewer wrote "every room here has at most one fault, so there is no next one". It was read as good news (LOG:4674).
- Stall pens in the mixed room have 2 loose pigs (NEW room.js:201). The largest group pen has 14 (room.js:189). The Android sample has 13 loose pigs in one pen.
- All rooms stand still at one morning minute. Nobody recorded a mating, left and came back (LOG:4927).
- "Tomorrow" on most pens is made up in one line of code (room.js:241).
- The wait between matings was already in `features/breeding/feature.json` as "next 9h". It was first opened at 15:55:13 (LOG:4858), after the owner complained.
- The empty space below the room is a fixed reserve of 67% of the screen, copied from round 13 "without questioning it" (LOG:4276).

**Counterexamples.**
- *Round 10 used real pen sizes from published guides and still failed.* Real data is not enough. Sizes say nothing about how many jobs meet on one pig. So the model must list **situations and time**, not only true numbers.
- *Round 9 rebuilt breeding from the old flow, and that part held until the wait.* This supports the cause. The part with a source held; the part without one broke.
- *Farrowing and Inspection had written budgets, and the owner approved them* (DW/briefs/gate.md §4; `features/farrowing/budget.md`, `features/inspection/operations.md`). This supports it too, but weakly. Those are lists, and the room is a map. Being easier could explain it.
- *Pregnancy check has a budget (`features/pregnancy/budget.md`), and the room draws a pregnancy check. Nobody opened that file while building.* The first search in `features/` came at 15:38:46 (LOG:4304), the first file was opened at 15:45:42 (LOG:4396). So a model in a folder that the room's author does not open changes nothing. It must belong to **the thing being drawn**.

**Verdict.** Holds. It explains 31 first places. It does not explain why solved things vanished.

### Cause 2. Decisions are a diary, not a list that can fail

**Claim.** Rulings exist, but nothing says which are live, which clash, or whether the current drawing meets them.

**Evidence, FOUND.**
- The notes and rulings are 292 KB in 26 files. `OPEN.md` alone is 61 KB.
- Owner's words and designer's notes stand in the same paragraphs. The audit had to label them line by line.
- 7 of the 47 losses the audit first listed were not losses. Even a careful reader cannot tell which rule is live.
- Clashes are not marked: pen code between the arrows (12 against 20 and 22 December), tabs against free drag (OPEN:133), scale against a pen that fits the screen.
- The feedback on rounds 12 and 13 was in no file until 15:34 on 22 December.

**Counterexamples.**
- *Round 11 wrote the old map's rules down first, and the map came back* (R11:67). Supports it.
- *The study of the old map did list tabs and scan, and both were still lost* (STUDY:102, :117–122). So **a list is not enough**. It was marked as advice, and no check failed when a line was ignored.
- *The session read `OPEN.md` in full and lost 30% of it* (section 3.4). So "read harder" is not the cure.
- *Five losses were rules that a later rule had replaced.* So carrying everything forward blindly would also be wrong. The list needs a state: live, replaced, clash.

**Verdict.** Holds, in a sharper form: **a ruling without a check is lost at the next summary or the next copy.**

### Cause 3. Each round starts from the last picture, and each remark is answered on its own

**Claim.** The latest version is taken as the full truth. Each sentence of the owner becomes one local change.

**Evidence, FOUND.**
- Round 13 was copied 27 seconds after the request. Round 13 had no tabs and no ear tag scan. The reviews were asked whether NEW beats round 13 (LOG:1891, 4674).
- The other model's round 11 began from round 10's code, so what the first line had built that morning was not in it.
- "Looks really dirty" removed the floor, the aisle and the status (OPEN:41). "Why can't I pan" removed the tabs.
- Every version since the old map puts loose pigs in one fixed grid (LOG:4486).

**Counterexamples.**
- *Round 10 was a clean redraw, not a copy, and it lost the most.* So copying is not the fault. **Starting without a list of what every ancestor had** is.
- *Round 11 started from three versions side by side, and the map came back.* Supports it.
- *The first review of NEW did get pictures of the old map and the folder of rulings* (LOG:1891). No finding says that the tabs or the scan are gone. So **pictures and a folder are not a list either**. Somebody has to tick each old part.
- *The owner's points often are about one thing.* True, but section 3.5 shows that three of them (three jobs, 50 pigs, one fix) are one cause. Answered one by one, they give three patches.

**Verdict.** Holds, with the corrected wording. It explains the 19 inherited losses and the flips.

### Cause 4. The author sets the question

**Claim.** One mind made the drawing, the sample pigs, the tests and the review briefs. So the checks could only find what that mind already knew to ask.

**Evidence, FOUND.**
- Review 1: "Settled, do not report" and a list (LOG:1891). Review 2: "What the design intends (do not report these as faults)" (LOG:2813). Review 3: "Rules of the design, not faults: … pens are drawn shorter than to scale" (LOG:3556). The owner had ruled the opposite (OPEN:122).
- One review asked for a better follow-up after "Not yet". None asked why the key is there (LOG:4674).
- Seven rooms have one fix each (LOG:4594), and one journey test is called "one fault in the room: its key goes there" (NEW journeys.cjs). The test locks in the easy case.
- I searched the full text of the 93 findings on NEW. None says that the tabs or the ear tag scan are gone, that 50 loose pigs do not fit, that a room can have several faults, that the next task is missing, or that the room needs a finish.
- **One owner point was confirmed by a review, not missed by it.** At 09:34:52 the designer's plan said: show the place when there is one, "Fix A02", "Watch B04", "Feed B19–B22", and a number when there are many (LOG:656). At 09:35:50 a reviewer, who had walked a round 13 room with one of each, advised the same thing in almost the same words (read at LOG:721). The designer had not told the reviewer. The owner refused those same three keys (LOG:4511). Two readers with the same easy room came to the same wrong answer.

**Counterexamples.**
- *Review 1 did report the scale, the locked pen, the skipped pigs and the moved search.* Independent eyes can work. The scale finding was then turned into a question for the owner, which was fair, and at the same time into an exemption for the next reviewers, which was not.
- *Rounds 9 to 11 used fresh reviewers, rounds 10 and 11 also a second model, and they still failed.* So **a fresh reviewer is not enough** when brief and data come from the author. The "Fix A02" case shows it with the clock.
- *The owner is also one mind and found it in minutes.* The owner knows the farm and the earlier versions. The difference is the knowledge and the question, not the number of eyes.

**Verdict.** Holds. It explains why causes 1 to 3 stayed hidden. It creates few faults itself (7 fitness, 1 hard data).

### Cause 5. The gates sit after the yes, on another path

**Claim.** The repo has the right rules. They bite only on a pull request that changes screens. All room rounds lived before that point.

**Evidence, FOUND.**
- The gate asks for a budget and a critique only when atlas screens move (scripts/evaluate.mjs:733–735). It checks **headings only** (scripts/loop-rules.mjs:551–570).
- "Canvas first" puts the owner's yes before all of that (AGENTS.md; DW/README.md).
- No feature file has a node card (search for `## Node` in `features/`: none). There is no feature called room. Its work is spread over several features.
- The process notes end on 12 December. The rules ledger's newest rule is from 22 October. No room round added one.

**Counterexamples.**
- *Round 6 passed every mechanical check of its own and had 99 defects.* So moving today's kind of check earlier is **not** the cure. It checks form.
- *19 of the 39 folders in `features/` do have a budget.* So the gate does get the file written where it applies.
- *The owner asked for less review, not more* (rulings/fast-iterations.md, 18 Dec: "isn't this a bit much?"). So a heavy gate will be skipped again, and rightly.

**Verdict.** Holds as the reason it repeats. It makes no fault by itself.

### Explanations that do not hold

| Explanation | Why not |
|---|---|
| "Too few tests or reviewers" | Section 2.4. Checks went up, faults stayed |
| "The owner changes his mind" | 5 of 47 losses were replaced by a later ruling. At most 2 of 13 flips are his |
| "Too fast" | Partly. But the first edit could have waited an hour and still used the same easy rooms. Round 11 took more care and lost the tabs |
| "The model forgets" | Partly. Eight summaries in one build are real. But the answer is a list on disk with a check, not a better memory |
| "Copying old code" | Round 10 did not copy and lost the most |

---

## 5. The method: five tables, then draw, then judge

### 5.1 Rules for the method itself

REASONED from sections 2 to 4.

1. **A gate is a file and a command.** A sentence like "read the rulings" is not a gate.
2. **Nothing is drawn while a table before it is red.**
3. **The page the owner opens is built by the same command.** If a gate is red, there is no page. In this repo, what a command refuses is kept. What a text asks for is skipped.
4. **Tables are short.** A row is one line. A round touches only the rows of its part.
5. **Every check must first fail on NEW.** A check that passes on a version with the known fault is thrown out. The repo already says so (DW/principles.md:10).
6. **An assumption is allowed, silence is not.** An open point gets a stated assumption. The owner can overrule it.

### 5.2 The gates

Files live next to the prototype, in one folder. One script reads them all.

| Gate | One document | Question that decides | Machine check | Fresh reader check |
|---|---|---|---|---|
| **0 Decided** | `decided.tsv`. One row per ruling, and one per part that any earlier version had. Columns: part, words, who said it, source line, state (live, replaced, clash), test | Does every live row of this part have a test, and does every clash have an answer or a stated assumption? | The quote is found at its source line. No live row without a test. No clash without an assumption. The tests pass | Gets pictures of the Android app, the old map, rounds 9, 11, 13 and this list. "Name one thing in the pictures that is not in the list" |
| **1 Work** | `work.tsv`. One row per situation: what, on what (pig, stall, pen, room, batch), how often (source or "guess"), and the seven counts | Is each kind of thing there as none, one, two in one place, many, scattered, with gaps, and far too many? | Counts the sample rooms. Each cell needs a pig or pen that shows it. An empty cell is red | A reader with report 01 and 02 only: "Which normal day is missing?" Then **the owner corrects the list once** |
| **2 Time** | `time.tsv`. One row per state of one pig in one task. Columns: her pen says, her card says, the room says, Home says, then after: undo, leaving and coming back, hours later, next day, seen from another room | After every answer, what does she say next, and who still waits for her? | No empty cell. Every state name in `features/*/feature.json` for that task has a row. The script plays each row with a moved clock and compares the words | "She was mated at 07:26. It is 15:00. What do you do?" from the row alone |
| **3 Say** | `say.tsv`. One row per word and per key on a view. Columns: moment, worker's question, rank, what is lost without it. For keys also: who presses it, what it records for pigs nobody opened | Whose question does this answer now, and what is lost if it goes? | Every text and key in the built page has a row. The same words on more than half the pens in sight are red. Facts and keys per view stay within the budget (report 07, once it is in) | Sees the table with no picture. Answers the worker's three questions in order. Then: "Which row would nobody miss?" |
| **4 Fit** | `fit.tsv`. One row per block of a view: height, lines, how many items at worst, how it scrolls. Sum at 390 and 360 wide | Does the worst row of table 1 fit, or is it plain that there is more? | The sum is not above the screen. After drawing, the measured heights match the table. Nothing cut without a sign. Space below the last pen is no more than one gap | None needed |
| **5 Parts** | `parts.tsv`. One row per part: name, the existing component or version it comes from, sizes, colour and its one meaning | Is this an existing part, and if not, why not? | Each block in the page names its part. Sizes, contrast and colours are read from the page. One colour with two meanings is red | None needed |
| **Draw** | Two or three versions, worst case first | – | – | – |
| **6 Judge** | `verdict.md`, one page | In this order: Should it be there? What is missing against every ancestor? Can a farmer finish the day? Does it work? | The brief is checked: a sentence that excuses something must name a live row of `decided.tsv`. The judge gets the worst-case room, not the nice one | One reader who did not draw it, with the earlier versions beside it |
| **7 Learn** | New rows in tables 0 to 5, one per remark of the owner | Would the checks now find this by themselves? | The new check fails on the old build and passes on the new one | "Which step let this through?" One word, from the nine |

Gate 7 closes the loop. **An owner's remark is first a row, then a drawing.** The row also asks: what else has the same cause? That turns three patches into one repair.

### 5.3 Why it stays light

| Limit | Value | Reason |
|---|---|---|
| Rows in table 0 | about 140 for the whole room, 10 to 30 for one part | The audit checked 66 and 74 rulings |
| Rows in table 1 | up to 30 for the room, written once | Later rounds only add |
| Rows in table 2 | up to 12 for each task, written once | Report 04 holds the content |
| Tables 3 and 4 | one screen of text for each view | If it is longer, the view says too much |
| Readers | one for the tables, one for the drawing | The owner asked for less review |
| Owner | two moments: correct table 1 and the clashes; judge the board | The owner is the reviewer (HANDOFF:137) |

The first set is real work. After that a round costs only the rows it changes.

**What to do again after a change.** This follows the owner's rule: targeted checks after a change, the full walk once per finished round.

| Change | Redo |
|---|---|
| A word, a colour | 3, 5 for that part |
| A size or a place | 4, 5 |
| A new key | 0, 3, 4 |
| A new state or task step | 2, 3 |
| A remark from the owner | 7, then the table it names |
| A finished round | All, once, with one full walk |

### 5.4 Against the failures of the log

| What happened | What stops it |
|---|---|
| Rulings shown as a 2 KB preview | The script prints only the rows of the part in hand, and counts them |
| Notes gone after a summary | The tables are on disk. The script prints the open rows again |
| Notes read but not followed | The row has a test, and the page is not built |
| Reviewers told to keep quiet | The brief must name a live ruling |
| "Cannot happen in this room" | Table 1 is red until a room has it |
| Two lines of work drift apart | Both build from the same table 0 |
| Answer to one sentence breaks its neighbour | The neighbour's test fails |

### 5.5 Back-test on the owner's 19 points

REASONED, and with hindsight, so read it as an upper limit.

| Found by | Points | Count |
|---|---|---:|
| Script | empty space (4), next task (2), 50 loose pigs (1, 4), go into the pen (0), tabs (0), place of search (0), scan (0), repeated words (3), one fix only (1), round on Finish (0), batch in several rooms (1), Start breeding after leaving (2), second mating (2) | 13 |
| Fresh reader of a table | three jobs on one pig (1, then 3), pen or pig on the back key (3), "Not yet" (3), facts on the finish sheet (3), finish for a room walked twice (2) | 5 |
| Only the owner's eye | dirty colours. The script can count colours and contrast, not taste | 1 |

The number in brackets is the gate. **First test of the method: run the script on NEW. It must fail on these 13.** If it does not, the gates are wrong, not the drawing.

What the method cannot do: tell what is beautiful, and tell what is true on a farm. That is why gate 6 shows versions beside each other, and why the owner corrects table 1.

---

## 6. The repo already asks for most of this. Why was it skipped?

FOUND for the first three columns, REASONED for the last.

| Gate | Where the repo asks | Done for the room? | Why it was skipped |
|---|---|---|---|
| 0 Decided | "Start from what exists", with a Keep list (DW/principles.md:18–26). The rules ledger (principles.md:8–10) | No critique file, no ledger row | The ledger is for pull requests. Rulings went into private notes |
| 1 Work | Operations table and the 95% cut (DW/README.md:73–74). Pen types and pigs without tags before drawing (rulings/feature-checklist.md, 30 Nov). Crowded data (DW/milestone-loop.md:48) | No `operations.md` for heat check, breeding or return check | The room is no feature, so no feature folder asked for it |
| 2 Time | "Interruptions apply to every path … time passing" (README.md:75). A step that moves the clock exists (DW/scenarios.md, `advance`) | No | The scenario runner works on atlas screens, not on `wip/` |
| 3 Say | "Information before layout" (principles.md:38–46; DW/briefs/build.md:24–32). Node card (milestone-loop.md:33). "The owner reviews the cards before anything is drawn" (:41) | No node card anywhere | The gate looks for headings in a pull request. Nobody opens one for a wip round |
| 4 Fit | "Budget it against real volumes" (build.md:30) | No | **A gap in the repo.** Nothing asks for a sum in pixels before drawing. Widths are checked after |
| 5 Parts | "Parts" in the critique; `scripts/component-jobs.mjs` (principles.md:20–24) | Design system first opened by the main session at 15:38, after the complaints | The prototype has its own CSS file, copied from round to round |
| 6 Judge | "You did not build the change." "Judge blind" (DW/briefs/gate.md). Answer key before the picture (milestone-loop.md:70) | Reviews were run, with the author's excuses | The brief for wip reviews is free text |
| 7 Learn | "After every step … the one change to the workflow that would have caught it" (milestone-loop.md:79). Each catch becomes a test case (:81) | Two cases, both from 12 December | Remarks went into memory notes, which nothing runs |

Four reasons sit behind the last column:

1. **Wrong moment.** The checks run after the owner agrees. The failures happen before.
2. **Wrong address.** The rules hang on a feature. The room crosses at least five.
3. **Form, not content.** A file with the right headings passes.
4. **Too heavy, so avoided.** The full workflow may not be started without the owner (AGENTS.md), and the owner asked for faster rounds. Between "everything" and "nothing" there was no small version. Section 5 is meant to be that small version.

---

## 7. UNKNOWN

**Needs a farmer**
- How many small jobs a normal room has in one morning, and how often two or three meet on one pig. Report 02 looks for numbers. Table 1 stays a guess until then.
- Whether 50 loose pigs with single records happen, or whether such pens are worked by count.
- How often a room is entered in a day, and whether a visit has an end in the farmer's mind.

**Needs the owner**
- Tabs and free drag: both, or which one wins?
- Beside the arrows: pen code, tag, or both? The rulings of 12, 20 and 22 December differ.
- True scale against a pen that fits the screen.
- Finish for the room, for the task, or both. The owner left this open on 22 December (LOG:4833).
- What Finish may record for sows nobody opened. Open since 17 December (STEP:208).
- Which earlier search is "the much better version". Four different ones exist.

**Not checked by me**
- Rounds 1 to 5 of the room were not opened. I know them only from the notes.
- The findings of the reviews were searched by word. About a dozen were read in full.
- What the 23 helpers read is known only by searching their logs for file names.
- `today-walk-order.md` was only searched, not read in full.
- The first-step choice for each fault is mine alone. A second reader should redo ten rows and compare.
- The method has not been tried. The 13 of 19 is a forecast.

---

## Appendix. The 68 faults

R = loss from the rulings audit. O = owner, 22 December. X = other audit fault. "First" is the step that would have stopped it. "Helping" are other steps involved. Numbers after "open" and "rulings" are positions in AUDIT `rulings:open` and `rulings:rulings`. The numbers X3 and X14 are not used.

| Id | Source | Fault | First | Helping |
|---|---|---|---|---|
| R1 | open 1 | arrows skip pigs in group pens | rulings | work, situations |
| R2 | open 2, rulings 5 | inside a pen the map is locked | rulings | – |
| R3 | open 3, rulings 6 | pens not to scale | rulings | space |
| R4 | open 4 | a lane is cut off in a task | rulings | space |
| R5 | open 5 | a sick pig's problem is not first on her card | information | rulings, work |
| R6 | open 6, rulings 13 | "Watch" hides what is wrong | information | rulings |
| R7 | open 7 | arrow in the top left inside a pen | rulings | parts |
| R8 | open 8 | Start breeding does not move to the breeding task | time | rulings, work |
| R9 | open 9 | a key with one item moves the map | rulings | fitness |
| R10 | open 10 | plus key back in the drawer | rulings | parts |
| R11 | open 11 | no wider view of the room | rulings | space |
| R12 | open 12, rulings 7 | one colour, several meanings | parts | rulings |
| R13 | open 13, rulings 14 | reason for a feed change dropped | information | rulings |
| R14 | open 14 | small map takes too much room | space | rulings |
| R15 | open 15 | due pens carry no sign of their task | information | rulings |
| R16 | open 16 | card does not say In heat again | information | rulings |
| R17 | open 17 | heat and breeding keys not side by side | rulings | work |
| R18 | open 18 | Record list not split | rulings | information |
| R19 | open 20 | pinch closes the card | rulings | fitness |
| R20 | open 22 | turn key hidden under the small map | rulings | fitness |
| R21 | rulings 2 | no Record inside a task | rulings | work |
| R22 | rulings 3 | five actions missing | work | rulings, parts |
| R23 | rulings 4 | gilt whose tag cannot be read | situations | rulings, work |
| R24 | rulings 8 | a filter hides the other marks | rulings | work |
| R25 | rulings 9 | arrow direction inside a pen | rulings | parts |
| R26 | rulings 10; owner 14 | the round (morning) is not named | rulings | time, information |
| R27 | rulings 11 | a gilt's heat count is lost | time | rulings, work |
| R28 | rulings 12; owner 19 | no countdown to the second mating | time | rulings, work, information |
| R29 | rulings 15 | irreversible actions not set apart | rulings | parts |
| R30 | rulings 16 | boxes inside the white card | parts | rulings |
| R31 | rulings 17 | big Continue key | rulings | space |
| R32 | rulings 20 | names wrap under icons | space | rulings |
| R33 | rulings 21 | greyed text below contrast floor | parts | rulings, data |
| R34 | rulings 22 | keys of 54 px | parts | rulings, space |
| R35 | rulings 23 | two kinds of sheet header | parts | rulings |
| O1 | owner | three jobs on one pig | situations | information, data |
| O2 | owner | key names the pig, not the pen | information | fitness |
| O3 | owner | empty space below the last pen | space | fitness |
| O4 | owner | no next task on a quiet pig | information | time, work |
| O5 | owner | 50 loose pigs do not fit | situations | space, data |
| O6 | owner | tapping a group pen does not go into it | rulings | work |
| O7 | owner | Stalls | Loose tabs gone | rulings | situations, parts |
| O8 | owner | Not yet key has no purpose | fitness | work |
| O9 | owner | search is worse than before | parts | rulings |
| O10 | owner | scan is gone | parts | rulings, work |
| O11 | owner | Heat due today repeated on every pen | information | fitness |
| O12 | owner | colours look dirty | parts | fitness |
| O13 | owner | keys drawn for one fix, one watch, one run of pens | situations | rulings, data, space |
| O15 | owner | finish sheet shows the wrong facts | information | fitness, work |
| O16 | owner | no finish for a room walked several times a day | work | time, fitness |
| O17 | owner | one batch across several rooms | situations | work, time |
| O18 | owner | Start breeding not offered after leaving | time | work, fitness |
| X1 | audit | most pens say tomorrow: a date made up in code | data | information |
| X2 | audit | waiting pen barely differs from the floor | space | data, parts |
| X4 | audit | expected heat date not on her card | information | time |
| X5 | audit | Find refuses a pig without saying why | situations | fitness |
| X6 | audit | Finish writes "not in heat" for sows nobody opened | fitness | work, time |
| X7 | audit | "finished" with 36 sows open | fitness | time, data |
| X8 | audit | "None in heat" before anybody looked | fitness | time |
| X9 | audit | "Leave Gestation 3" key | fitness | work |
| X10 | audit | Return check tab with nothing to press | fitness | information |
| X11 | audit | two keys for the next pens take 88 px | space | fitness |
| X12 | audit | Nothing picked key | fitness | – |
| X13 | audit | card repeats what the pen already says | information | fitness |
| X15 | audit | a long row of stalls never breaks | situations | space, data |
| X16 | audit | no ticking of several loose pigs | rulings | situations, parts |
| X17 | audit | no state for an overdue or missing heat date | time | situations, data |
| X18 | audit | list shows 40 of 73 hits and does not say so | situations | space, data |
