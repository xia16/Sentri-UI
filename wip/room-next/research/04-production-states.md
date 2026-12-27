# 04 · Every production task as a state machine

Written 22 Dec 2026 from our own specs only. No web research, no design proposals.

**How to read it.** Each line carries one of three tags.

- **F** = FOUND in a source. The file and line follow.
- **R** = REASONED. My inference, not written anywhere.
- **U** = UNKNOWN. The specs do not say. A farmer or the owner has to.

**Source codes** (repo root unless noted):

| Code | File |
|---|---|
| P:heat-check:35 | `features/heat-check/PRD.md:35` (same for every slug) |
| T:breeding:46 | `ux/research/tasks/breeding.html:46` |
| ACT:908 | `demos/console/ActLine.dc.html:908`, the newest console prototype, page "production line" |
| ACTB:328 | `demos/console/ActBatches.dc.html:328` |
| HOME:49 | `ux/research/home/HOME-TASK-DISPLAY-RULES.md:49` |
| GL:27 | `ux/laws/glossary.md:27` |
| RUL:437 | `ux/research/farrowing/RULINGS.md:437` (owner rulings, farrowing and piglet processing) |
| OPS:162 | `ux/research/ops/cycle-adhoc.md:162` |
| PLS:37 | `references/handover/flows/production-line-setup.md:37` |
| OFF:42 | `references/handover/flows/offline-production-tasks.md:42` |
| SEM:71 | `references/handover/flows/semen-matching.md:71` |
| MOD:63 | `ux/model/product-model.html:63` |
| UTL:3 | `ux/model/unified-task-list.md:3` |
| AND:70 | `android/features/heatcheck/README.md:70` |
| PROTO:276 | `wip/room-flow/room.js:276` (the last room prototype) |
| OPEN:147, STEP:79, TODAY:178 | owner's rulings, in the worktree `mobile-design-catchup-653f58`, `wip/room/notes/OPEN.md`, `rulings/step-room-round10-rulings.md`, `rulings/today-walk-order.md` |
| AUD | `wip/room-next/research/00-audit.json` |

**How firm the sources are.** F: most PRDs say "Draft: compiled from existing docs, not yet confirmed" (P:heat-check:5, breeding:5, return-heat:5, pregnancy:5, post-farrowing:5, weaning:5). Farrowing, piglet processing and move hold real owner decisions. Not designed at all: farrowing-record, wean, end-nursery, end-finishing, sampling (each PRD:3). The task list model calls itself historical (UTL:3-7). Rulings by the owner in December win over all of these.

---

## 1. What this work shows, in ten lines

1. **One pig, one production task.** F, owner ruling: "1 pig inside 1 batch can only have 1 task that is going on, because our production progression is linear" (TODAY:178; STEP:79).
2. **Whether that is true depends on the day numbers, and we have three sets.** With the console's numbers it holds. With the research numbers it breaks: the pregnancy check at day 20 falls inside the return check at day 18 to 24 (section 3).
3. **Tasks are of four different kinds**, and each kind ends in a different way (section 2). One card and one "Finish" cannot treat them the same.
4. **A sow has nothing due on about 87 days in 100.** R, worked out in section 5. "What is next, and when" is therefore the normal content of a pen, not the exception.
5. **Breeding is the only task with a wait of hours inside it.** All others wait in days. Its card has to survive leaving, coming back in two hours and coming back tomorrow.
6. **With a 3-week rhythm, two batches are busy in the same barn on the same days:** heat check and breeding of one batch, return check of the batch before. R, section 5.
7. **Three different things are all called finishing:** this round is over, this room is over for today, the task is over for the batch. The specs mix them, and only the last one moves pigs.
8. **The specs do not say what happens to a sow who falls out** (not seen in heat, returned, not pregnant, aborted). They say "rebreed watch" or "removed". No task picks her up.
9. **Nobody wrote down what day 0 is.** "Service + 114", "mating + 18": with two or three matings, no spec says which mating counts.
10. **Every "next" depends on the farm's plan.** Four tasks can be switched off (PLS:46), and every day number is a setting.

---

## 2. What all tasks share

### 2.1 Four kinds of task (R, from the end rules found)

| Kind | Tasks | Worker taps | An untouched pig means | Can the app know it is finished? |
|---|---|---|---|---|
| **A. Search** | Heat check, Return check | only what is found | "nothing seen", once the round is closed | No. Only a person can say "I looked" (OPEN:150) |
| **B. One answer each** | Pregnancy check, Post-farrowing check, Weaning check, End-nursery, End-finishing, Vaccination | every pig, litter or pen, once | still to do | Yes, by counting |
| **C. A series per pig** | Breeding, Piglet processing | each step in turn, with waits between | the current step is still open | Yes, when each series is over |
| **D. An event that comes by itself** | Farrowing | starts when the pig starts | she has not started, which is not an error | Yes, when each sow has farrowed or left |

Heat, Unexpected pregnancy, Abortion, Fostering, Move, Backfat and Mark as breeder are **actions**, not tasks. They change which task a pig is in.

### 2.2 The states of one pig in any task

| State | Meaning | Ends when |
|---|---|---|
| **Not in it** | another task is hers, or none | her day or event comes |
| **Coming** | in the batch, window not open; has a date | window opens |
| **Due** | a worker can answer now | answer, window end, or she leaves |
| **Answered** | recorded, can be undone | round or task closes |
| **Waiting** | her own next step has a time (hours) or a date (days) | the time comes |
| **Due again** | the wait is over, or a new round started | answer |
| **Late** | past her time or window, still owed | answer or task end |
| **Done** | nothing left in this task | next task begins |
| **Out** | left the task by an event: bred away, returned, aborted, died, moved, removed | never comes back by itself |

R: "not due yet" and "waiting" look alike to a worker. Both answer "when". "Answered in this round" and "done for good" do not look alike: the first comes back this afternoon.

### 2.3 Rules that hold for every task

| Situation | Rule | Tag |
|---|---|---|
| Saving | A mark saves itself. There is no Submit for the room | F P:heat-check:35, breeding:37, return-heat:34, pregnancy:34, weaning:35 |
| A record made elsewhere | Tasks do not own records, they watch events. The same answer given from the room walk counts in the task | F MOD:63-70, :181-184 |
| Never block | "Never block a check on a sow due later" | F owner STEP:148 |
| Leaving halfway | Marks already made stay. Farrowing keeps an unsaved visit as a draft on the phone (P:farrowing:156-162). For the other tasks nothing is written about a half-filled card | F / U |
| Coming back later the same round | The pig shows her last state. R: only an open draft or an open question should reopen by itself | R |
| Next round | Search tasks start fresh, nobody carries "no heat seen" over. Whether a mark "Signs" from the morning stays on in the afternoon: prototype says "Signs · next [round]" (PROTO:297) | F / R |
| Next day | One-answer tasks carry unanswered pigs to the next day inside the window (T:pregnancy-check:177) | F |
| Two phones | Four different rules are written, see C24 | conflict |
| Who may undo | Anyone, newest first (P:farrowing:206) | F for farrowing only |

### 2.4 Finish, room, task: three levels

| Level | What it says | What it changes | Source |
|---|---|---|---|
| **Round in one room** ("Morning heat check, Gestation 1") | I walked this room | In a search task it turns silence into "no heat seen". Pigs stay in the batch | F owner OPEN:150; STEP:97 "Finish closes a round" |
| **Room for today** | no more to do here today | nothing on the pigs | U: no spec has it, it is only implied by STEP:18 "done this round / done today / place to end the task" |
| **Task for the batch, all rooms** ("End task") | the whole batch is over with this | moves pigs: those left can be taken out of the batch | F GL:250; T:heat-check:47; P:farrowing:186-188 |

F: a full room bar must never close the batch's task ("Unit work complete · task still open", HOME:17). F: Android has one `Finished`, and it means "The check is over, for every room" (AND:36, `Change.kt:14`). That is a fourth meaning.

---

## 3. The day numbers, side by side

Day counts are from the last event named in the second column.

| Task | Counted from | Console prototype (newest, one complete set) | Research and PRDs | Room prototype |
|---|---|---|---|---|
| Heat check, start and length | weaning | **day 3 to 7** (ACT:908) | 7 days, start not given (T:heat-check:38); samples "Day 1/3", "Day 2/3" (:35, :38) | weaned 4 to 5 d |
| Heat check, rounds | clock | 2: 08:00, 14:00 (ACT:908) | 2: 08:00, 12:00 (T:heat-check:38), and 08:00, 16:00 (:155) | morning, afternoon |
| Breeding, matings | heat | 2, 24 h apart; **gilts once, at once** (ACT:909, :1365, :1401) | 2, 24 h apart (T:breeding:46, :103-107); 3rd possible | 2, some 3 (PROTO:122) |
| Heat to first mating | heat mark | target 8 h or less for sows, about 1 h for gilts (ACT:929-930) | target 12 h or less (T:breeding:46) | at once |
| Return check | mating | **day 18 to 24**, once a day, 08:00 (ACT:910) | day 18, 7 days, twice a day (T:return-heat:34); badge "Day 1/3" (:32) | day 20 to 21 |
| Pregnancy check | mating | **day 28**, second round on day 35 is off by default; under 28 it warns "Too early to see a pregnancy reliably" (ACT:911, :1407) | 1st **day 10**, 2nd **day 20**, window 3 days (T:pregnancy-check:46, :76) | day 28, 30 |
| Move to farrowing | mating | day 110 (ACT:912) | no date | none |
| Farrowing task opens | mating | "Farrowing watch" day 112 to 117, twice a day (ACT:913) | no start rule | none |
| Farrowing due | mating | 114 (ACT:950) | 114 (P:farrowing:51); sample "150" (T:farrowing:100) | 115 (PROTO:210) |
| Post-farrowing check | farrowing | day 1 to 3 (ACT:919) | day 1, 3 days (T:postpartum:34) | none |
| Fostering | farrowing | a task, day 1 to 2, once a day (ACT:918) | an action, not a task (P:fostering:20) | none |
| Iron | birth | day 1 to 3 | day 2 to 4 (P:piglet-processing:17); day 3 (T:piglet-processing:193) | day 2 to 4 |
| Dock tail | birth | day 1 to 3 | day 2 to 4; day 3 | day 2 to 4 |
| Castrate | birth | day 3 to 7 | day 3 to 7; day 3 | day 3 to 7 |
| Teeth | birth | day 1 | day 3 (T:piglet-processing:193); missed after day 7 (GL:27) | none |
| Ear tag or notch | birth | day 1 | day 3 to 7 (PRD:17); day 5 (T:194) | by farm |
| Coccidiosis | birth | not in the list; "Supplement" day 3 instead | day 3 to 5 | day 3 to 5 |
| Weaning | birth | **day 28**, 14 to 35 allowed (ACT:904, :1142) | **day 21** (P:weaning:18; GL:383) | none |
| End of nursery | weaning | day 42 (ACT:904) | none | none |
| End of finishing | nursery out | day 112 (ACT:904) | none | none |

Console lines for the piglet jobs: ACT:914-917.

**R: the console set is the only one that is complete and that keeps "one pig, one task".** Return check ends on day 24, pregnancy check is day 28, move is day 110, watch starts day 112. No two windows touch. The research set has pregnancy check 1 on day 10 (before the return check starts) and check 2 on day 20 (inside it). The console values are sample defaults, nobody has confirmed them one by one.

---

## 4. Task by task

Tables: **from** a state, **when** the worker does something or time passes, **to** the next state.

### 4.1 Heat check

**Purpose.** F: find the sows in heat, so they are bred in time (P:heat-check:9). About 200 sows, twice a day.

**Which pigs, who decides.** F: the batch's empty sows and gilts. Weaned sows and gilts of the set age join the next batch by themselves (ACT:1114; PLS:62: production sow or female breeder, over minimum age, not marked for culling, in no batch). The manager can add or remove. Conflict: the console also says "Sows join when they're bred" (ACTB:328), see C3.

**Trigger and window.** F: day 3 to 7 after weaning (ACT:908), or 7 days (T:heat-check:38). U: for a gilt, a returned sow and an empty sow "after weaning" has no meaning. Their expected date is last heat plus a cycle (T:heat-check:90), "No data" when there is none (:116).

**Rounds.** F: 2 a day. The round is part of the name: "Morning heat check" (TODAY:158).

| From | When | To | Tag |
|---|---|---|---|
| Coming | window opens | Due, this round | F |
| Coming | worker marks her anyway, early | Answered. Never blocked | F STEP:148 |
| Due | **In heat** | Out of this check, "Ready to breed", in Breeding at the same moment | F P:heat-check:18; OPEN:299-302 |
| Due | **In heat**, gilt with too few heats | Answered: "2nd heat, breed at the 3rd". Stays unbred. Next heat about 3 weeks later | F OPEN:303 / R for the date |
| Due | **In heat**, farm waits before breeding | Waiting: "Breed from 15:30" | F OPEN:303 |
| Due | **Signs** | Waiting for the next round, stays in the check | F P:heat-check:18; PROTO:297 |
| Due | walked past, not tapped | still Due. **Not** "checked" | F owner OPEN:147-150 |
| Due | **Finish** of the round | "No heat seen", due again next round | F OPEN:150 |
| In heat, not bred | **Undo** | Due again, out of Breeding | F OPEN:299-301 |
| In heat, mating recorded | Undo of heat | not offered, undo the mating first | R from OPEN:301 "until a mating is recorded" |
| Signs | next round: In heat / Signs / nothing | as above / stays / "no heat seen" | R |
| any | leave the room without Finish, come back in the same round | marks stay, the others still Due | R |
| Due | round never finished, next round starts | U: is the morning "not looked at"? | U |
| Due | window ends, never in heat | U. Research: **removed from the batch** when the task is ended (T:heat-check:47) | F, then U |

**Must know to answer.** Which sow (tag, stall). Days since weaning. For a gilt: heat number. Last round's "Signs". R: when heat is expected, only to look harder, never to skip.

**What the answer changes.** Next task: Breeding. Starts the boar match and reserves doses (SEM:71-73), so Undo has to release them (gap G9). Batch figure "in heat". Feed: nothing found. Place: nothing found.

**Pigs nobody answered.** Three rules exist. Owner, latest: Finish says no heat was seen in the others (OPEN:150). Android: **Next** writes "not in heat" on the sow you step away from (AND:70, `Rules.kt` `passed()`). Old production: Submit turns all unticked into not in heat (T:heat-check:44).

**How it ends.** One pig: when she is in heat, or the task ends. One room: Finish, each round. Batch across rooms: End task by a supervisor (P:heat-check:39). F: the app cannot know it is finished (unit-map-execution.md:127), reaching the target does not close it (HOME:49).

### 4.2 Heat, outside the task (action)

F: the same record through another door (P:heat:19). A sow in a running check: goes to breeding (OPS:161). In a batch whose task has not started: plan unchanged, the manager is told (OPS:162). In no batch: can join one whose breeding is not over (P:heat:22), else the mark fades after **48 h** (P:heat:20-21; OPS:173). F: on a bred sow the action is not Heat but "Returned to heat" (OPS:115).

### 4.3 Breeding

**Purpose.** F: each sow in heat gets her matings on time, and the record says which dose (P:breeding:9, :18; OPEN:318-333).

**Which pigs, who decides.** F: sows marked in heat enter by themselves. F: a sow not marked can be bred: "Mark in heat and breed" writes both (OPEN:330; T:breeding:56). F: returned sows come in again (T:breeding:95).

**Trigger and window.** F: the heat mark. Wait before mating 1: default 0 (TODAY:133), target 8 h (ACT:929) or 12 h (T:breeding:46). Mating 2: 24 h after mating 1. Window 7 days (T:breeding:46), samples 3.

**Rounds.** None. Each sow has her own clock.

| From | When | To | Tag |
|---|---|---|---|
| (heat check) | In heat | **Due**: "Ready to breed" (mating 1) | F OPEN:299 |
| Due, mating 1 | taps Start breeding, looks, leaves | still Due, still "Ready to breed". Opening is not recording | F OPEN:301-302 |
| Due, mating 1 | picks another dose, leaves without recording | U: is the picked dose kept? | U |
| Due, mating 1 | **Record mating**, or scan of the right dose | **Waiting**: "Mating 1 recorded, next tomorrow 07:20" | F OPEN:325-328 |
| Due | scan of a wrong, related or expired dose | stays Due, asks first | F OPEN:327 |
| Due, mating 1 | nobody breeds her for hours | U: no rule says late or too late. Research asks it (T:breeding:224: heat lasts about 40 to 60 h) | U |
| Waiting | seen again within hours | shows the countdown or the time, not "Bred today" | F STEP:79 "2nd breed in 2 h" |
| Waiting | Record mating 2 early | Answered, key says "early" | F OPEN:329 |
| Waiting | **Undo** mating 1 | Due, mating 1 | F OPEN:328 |
| Waiting | 24 h pass | **Due again**: "Mating 2 due now" | F PROTO:272-277 |
| Due again | too long | **Late**. Limit: 1 h in the prototype (PROTO:17, :277); "26 h since mating 1" in the owner's text (OPEN:329); any time over 24 h in the research (T:breeding:50) | conflict C9 |
| Due again | sow no longer stands | U: no answer exists for "she would not stand". Without it she stays late for ever | U |
| Due again | Record mating 2 | **Done** if 2 are planned, else Waiting for 3 | F P:breeding:18 |
| Done | Add mating 3 | Waiting or Done with 3 | F OPEN:329; no upper limit (T:breeding:228) |
| Done | next day, next weeks | nothing due. Next: return check on day 18, if the plan has it, else pregnancy check | R from plan, F days |
| any | window ends, never bred | removed from the batch (T:breeding:53) | F |

**Must know.** Which mating it is. How long since the last one. Which dose (batch number large, boar ID, breed, doses left). Whether she is a gilt.

**What the answer changes.** The time of the next mating. After the last: the day count for return check, pregnancy check, move and farrowing. Stock of doses. F: batch membership (stays when bred at least once, T:breeding:53).

**Pigs nobody answered.** Stay due, then late. Task end removes them.

**How it ends.** One pig: all planned matings done. One room: R, when no sow there is due today; those waiting keep it alive tomorrow. Batch: all series over **and** the heat check closed (HOME:62). F: no End task on the phone (P:breeding:34), the console closes it (:43; T:breeding:130).

### 4.4 Return check

**Purpose.** F: find bred sows who come back into heat, so they are bred again (P:return-heat:9).

**Which pigs.** F: sows bred in the batch. Never-bred sows are left out (T:return-heat:42). Optional in the plan (PLS:46). F: a task of its own (owner, TODAY:178).

**Window and rounds.** F: day 18 to 24. Once (ACT:910) or twice a day (T:return-heat:34).

| From | When | To | Tag |
|---|---|---|---|
| Done breeding | days 1 to 17 | **Coming**: "Return check in N d" | R |
| Coming | day 18 | Due, every round for 7 days | F |
| Due | **Returned** | **Out** of the batch, to be bred again | F P:return-heat:18 |
| Due | **Signs** | Waiting, next round, stays in | F P:return-heat:18 |
| Due | walked past, then Finish | "No return seen", due again next round | F for the heat check, "my reading" for this one (OPEN:151) |
| Returned | Undo | back in the batch and Due | U: when she leaves is open (P:return-heat:47), so is whether undo can bring her back |
| Signs | window ends | goes into the pregnancy check with the mark (T:return-heat:149) | F, then U what the next worker sees |
| Due | window ends, nothing seen | **Done**. Next: pregnancy check on day 28, "in 4 d" | F T:return-heat:68 / R count |
| Coming | seen in heat before day 18 or after day 24 | "Returned to heat" from Record writes the same thing | F OPS:115, :217 |

**Must know.** Days since mating. Signs from last round. That she was bred (else it is a heat check).

**What the answer changes.** Batch: out. F, console: "anyone who returns to heat moves to Batch 38", the next one (ACTB:328). F, PRDs: rebreed watch, no batch named. R: she is in heat **now**, so her next step is Breeding today, not a wait.

**Pigs nobody answered.** No return. That is the good result.

**How it ends.** One pig: returned, or day 24 over. Room: Finish each round. Batch: after the last day. F: progress is days ("3 of 7"), not pigs (P:return-heat:38). U: what makes a day count as done with two rounds (P:return-heat:47).

### 4.5 Pregnancy check

**Purpose.** F: know who is pregnant, take out who is not (P:pregnancy:18).

**Which pigs.** F: bred sows still in the batch. Optional in the plan (PLS:46).

**Window.** F: day 28 (ACT:911), or day 10 and 20 with 3 days each (T:pregnancy-check:46). One answer per sow per check, no rounds.

| From | When | To | Tag |
|---|---|---|---|
| Coming | before the day | "Preg check in N d" | F PROTO:310 |
| Coming | worker checks early | Answered. The prototype refuses this today (AUD, room.js:662), against STEP:148 | conflict C12 |
| Due | **Pregnant** | Done. "Pregnant 28 d", stays in the batch | F P:pregnancy:37 |
| Due | **Not pregnant** | Out of the batch, to be bred again | F P:pregnancy:37 |
| Due | **Recheck** | Waiting: "Recheck in 3 d" | F P:pregnancy:38; the current sheet has **no** number of days (feature.json) |
| Waiting | day comes | Due again | F |
| Waiting | recheck day is after the 3-day window | U: whose job is it (P:pregnancy:47) | U |
| Due | leave, next day | still Due, carries over (T:pregnancy-check:177) | F |
| Due | window over | Late | F PROTO `prod.late` |
| any | Undo | Due. For Not pregnant: back into the batch, if removal waits for the task end (P:pregnancy:46 open) | U |
| Pregnant | second round on | Coming again, day 35. U: do sows already pregnant take part (T:pregnancy-check:230-234) | U |

**Must know.** Days since mating. Heat signs from the return check. Which check, first or second. The scan result is on another device, so the phone only takes the answer (R).

**What the answer changes.** Next: vaccination if planned, then move on day 110, farrowing on day 114. Not pregnant: batch, forecast and later counts lose her. Feed: feed phases change with stages (handover `transfers-feed-lines-legacy.md:184`), nothing says that this answer starts it.

**Not answered.** Stay due, then late. An end removes nobody by rule.

**How it ends.** Pig: Pregnant or Not pregnant. Room: none left. Batch: all recorded. F: "unclear" counts as recorded, the recheck is separate (HOME, pregnancy; P:pregnancy:59). R: so the bar can be full while a sow still needs a visit.

### 4.6 Unexpected pregnancy (action)

F: the same pregnancy record for a sow nobody expected (P:unexpected-pregnancy:19-24). Pregnant and in no batch: record only, or join a batch whose breeding is over and whose farrowing is not (OPS:190-203). F: without a mating date there is no day count (OPS:202), so R: no "next in N d", no farrowing date and no place in the life line.

### 4.7 Abortion (action)

| From | When | To | Tag |
|---|---|---|---|
| Bred or pregnant, not farrowed | Record abortion, cause required, one sow at a time | Out of the batch, pregnancy check and farrowing. "Empty · day 0" | F P:abortion:19-23 |
| Farrowing with a live piglet | abortion | row stays as Aborted | F P:farrowing:128, :134 |
| Empty · day 0 | days pass | "rebreed watch". U: which task, from which day | U |

U: undo after she left the batch. U: does she need rest, treatment or another pen.

### 4.8 Farrowing

**Purpose.** F: a true record of each litter while it happens (P:farrowing:9 ff.).

**Which pigs.** F: sows in the batch who are expected to farrow. Dead and aborted sows leave the count (HOME:87).

**Trigger.** F: due = service + 114. The task's own start: only the console has one, day 112, looked at twice a day until day 117 (ACT:913).

| From | When | To | Tag |
|---|---|---|---|
| Coming | before due | "Due in N d" | F |
| Coming / Due | first event recorded | **Farrowing** since hh:mm. No separate start key | F P:farrowing:58; RUL:195 |
| Due | due day passes, nothing recorded | "Overdue · 3 days", stays until the first record | F P:farrowing:51 |
| Farrowing | worker leaves the pen with an unsaved visit | draft stays on this phone | F P:farrowing:156-162 |
| Farrowing | other worker, next shift | continues the same record | F P:farrowing:14 |
| Farrowing | hours without a piglet | bands 45 / 60 min (T:farrowing:60-62), the list chip was dropped (P:farrowing:50) | F |
| Farrowing | **Finish**, with Assisted yes or no | **Done**. Born is locked | F P:farrowing:150, :206 |
| Done | Undo of the last act | Farrowing again, one step at a time, Finish is the floor | F P:farrowing:206 |
| Farrowing | sow dies | Out. Her piglets stay in the list until placed | F P:farrowing:221 |
| Due | not pregnant after all | leaves through batch membership, reason required | F P:farrowing:35, :92 |

**Must know.** Days from due. Last litter. What was recorded so far and when. Time since the last piglet.

**What the answer changes.** F: Finish puts the sow in the post-farrowing check and the litter in piglet processing (T:farrowing:66). Birth day is day 0 (GL:36). Feed: lactation phase, no rule found.

**How it ends.** Pig: Finish, or exit. Room: no sow due or farrowing. Batch: **End task** by hand with a hold, blocked while any sow is farrowing; ending early takes waiting sows out of the batch (P:farrowing:117, :186-188). The research says it has no End (T:farrowing:119), see C16.

### 4.9 Farrowing record

Not designed (P:farrowing-record:3). Old screens show preconditions, record, join batch, result. R: it is the farrowing record for a sow outside the task, as Heat is for the heat check.

### 4.10 Post-farrowing check

**Purpose.** F: check each sow after birth: body, udder, milk, discharge, feeding, legs, backfat, cull advice (P:post-farrowing:9).

**Which pigs, window.** F: sows who farrowed 1 to 3 days ago. The number grows while farrowing goes on (HOME:97-99). One answer per sow. Optional in the plan. Rounds: none found.

| From | When | To | Tag |
|---|---|---|---|
| Farrowed | day 1 | Due | F T:postpartum:34 |
| Due | Save, all normal | Done | F P:post-farrowing:34 |
| Due | Save, something abnormal | Done **plus** a recheck row (research, P:35), or no recheck by itself (P:57; HOME:97) | conflict C17 |
| Due | half filled, leaves | U | U |
| Due | day 3 over | Late. R | R |
| Done | task ended | checked and unchecked sows stay in the batch (T:postpartum:38) | F |

**Must know.** Days since farrowing, litter size, what was abnormal before. **Changes:** symptom record, recheck, cull list. F: the same nine points are asked again at weaning (P:weaning:34).

**How it ends.** Pig: saved. Room: none left. Batch: all recorded **and** farrowing closed (P:post-farrowing:37; HOME:99).

### 4.11 Piglet processing

**Purpose.** F: each litter gets its jobs in the right age window (P:piglet-processing:9 ff.).

**Which animals.** F: litters, not sows. A litter enters when its sow finishes farrowing. A dead sow's litter stays (P:piglet-processing:13). Optional in the plan.

**Window.** Per job, by the litter's age, table in section 3. Rounds: none.

| From | When | To | Tag |
|---|---|---|---|
| Coming | the first job's first day | To do: "Iron" | F P:piglet-processing:13 |
| Coming | worker does it early | Done, counts on time | F P:17; RUL:443 |
| To do | record, all piglets | that job done. Next job: **Coming** "Castrate in 2 d", or To do if its day is here | F feature.json:201 |
| To do | record, fewer piglets, reason weak or sick | those stay due | F P:18; RUL:492 |
| To do | reason hernia or kept boar | those leave the job | F RUL:492-496 |
| To do | last day over | Late, stays until done or task end | F RUL:443 |
| Late | past the hard limit (teeth day 7, coccidiosis day 7) | **Missed**: no longer asked, counted as not done | F RUL:495, :554 |
| any job | un-record | To do again, stamped, original kept | F RUL:448 |
| Done, all jobs | days until weaning | nothing due. Next: weaning | R |
| any | End task | jobs left are "not done" for good | F RUL:518-524 |

**Must know.** Age in days, how many alive, which jobs today, what moved piglets already had (RUL:486). **Changes:** next job and date, stock, ID, handoff to weaning.

**Not answered.** Late until task end.

**How it ends.** Litter: whole schedule done. Room: nothing due **today**, which is not the end. Batch: End by hand, never by itself, blocked while farrowing is open (RUL:437-442). F: ending needs a connection (GL, End task section).

### 4.12 Fostering and moving piglets (action)

F: an action, not a task (P:fostering:20). F: open once the sow's farrowing is locked (P:fostering:27; RUL:484). Doses owed go with the piglets (RUL:486). F: the console has "Fostering checks", a task on day 1 and 2 (ACT:918, :1338), see C18. State effects: a finished litter becomes **To do** again when unprocessed piglets arrive; a nurse sow outside the task joins it (RUL:536, :548).

### 4.13 Weaning check, Wean

**Purpose.** F: record the litter at weaning (count, kept for breeding, average weight) and the sow's state (P:weaning:22).

**Which, when.** F: litters on weaning day, 21 (P:weaning:18) or 28 (ACT:904). 3-day window in the old sample.

| From | When | To | Tag |
|---|---|---|---|
| Coming | weaning day | Due | F |
| Due | litter saved, sow part not | U: is she half done? | U |
| Due | both saved | Checked. **Not yet moved**: a check is not the transfer | F P:weaning:56; HOME:123 |
| Checked | piglets moved to the nursery | litter Out; the sow is "Weaned, day 0" | R |
| Checked | piglets still there next day | U: is the sow weaned on the check or on the move? | U, G3 |
| Weaned | day 3 | heat check of the next batch | F ACT:908, ACTB:328 |

**Must know.** Count alive, age, doses missing (GL:383 "For weaning"), litter weight, cull advice. **Changes:** sow back to empty, new batch, piglets into a nursery batch, feed phase, two moves.

**Ends.** Litter: saved. Room: none left. Batch: all litters recorded, "other closure dependencies are not specified" (HOME:123). `wean` is not designed (P:wean:3).

### 4.14 Mark as breeder (action)

F: needs an ear tag; mark and unmark are two separate verbs (P:keep-breeding:19-24). F: who may be chosen is not stated (:36). F: it sits inside weaning, end-nursery and end-finishing as a reminder (handover `culling-replacement-semen.md:153`). R: it changes the pig's future task line from "sold" to "gilt, first heat". No date.

### 4.15 Move

F: a worker's own move (P:move:5) is an action. Planned moves come from the console as Transfer tasks (P:move:5; PLS:41-48), lifecycle still a proposal (HOME:151-160). F: "Move to farrowing" on day 110 and "Weaning and move to nursery" are tasks in the console (ACT:1335, :1340).

State of one pig in a planned move (R): Coming, Due, Moved, or Not moved with a reason. F: confirmed only when both sides are recorded (P:move:27). U: what if her new pen is taken, or half the batch is moved today and half tomorrow. R: a move does not change her production task, but it changes which **room** has it. After day 110 all her "next" lines belong to the farrowing room.

### 4.16 End-nursery and End-finishing

Not designed (P:end-nursery:3, P:end-finishing:3). F: answered per **pen**, not per pig (P:end-nursery:11). Day 42 and day 112 (ACT:904). F: a full bar does not end the task. U: what is asked at the pen, and what the answer changes (sale, breeder choice, move).

### 4.17 Backfat and Sampling

Backfat: F: a measurement, by eye or in mm (P:backfat:19-23), sows and gilts only (:36), no task, no date. It also is one field of the post-farrowing check. U: sample or every sow, how often (TODAY:15). Sampling: not designed (P:sampling:3).

### 4.18 Vaccination (not in my list, but it meets every other task)

F: one row per pig, planned by date or event, done when all are done or the worker ends it; then a top-up task for missed pigs (handover `vaccine-task.md:45-76`). F: sample day 85 of pregnancy (PROTO:176). F: no vaccination within 0 to 5 days after a move (handover `transfers-feed-lines-legacy.md:39`). R: this is the one production job that has its own calendar and can fall on any day of the life line.

### 4.19 The same pig, seen again

What the worker should meet when he comes back to a pig, per task. R unless a source is given above.

| Task | Opened, nothing recorded | Same round, after recording | Some hours later | Next day | Undo |
|---|---|---|---|---|---|
| Heat check, nothing seen | still Due | still Due until Finish | next round: Due | Due | not needed |
| Heat check, Signs | still Due | "Signs", next round named | Due again, with the mark | Due again, with the mark | yes |
| Heat check, In heat | still Due | "Ready to breed" | still "Ready to breed", older | U: still, or too late? | until a mating is recorded |
| Breeding, mating 1 | "Ready to breed", unchanged | "Mating 2 in 24 h" | "Mating 2 in 21 h" | "Mating 2 due now", then late | back to "Ready to breed" |
| Breeding, last mating | "Mating 2 due now", unchanged | done, "return check in 18 d" | same | "in 17 d" | back to "Mating 2 due now" |
| Return check, nothing seen | still Due | still Due until Finish | next round, if two a day | Due until day 24 | not needed |
| Return check, Returned | still Due | "Ready to breed" in the next batch, or out | same | U | U (batch) |
| Pregnancy check, Pregnant | still Due | "Pregnant 28 d", next thing | same | "Pregnant 29 d" | back to Due |
| Pregnancy check, Not pregnant | still Due | "Not pregnant", next step U | same | U: does she stay on the map with that word? | U (batch) |
| Pregnancy check, Recheck | still Due | "Recheck in 3 d" | same | "in 2 d" | back to Due |
| Farrowing | "Due today" | "Farrowing since 06:10 · 7 born" | same record, other worker | same, or finished | last act only |
| Post-farrowing check | still Due | done, or recheck date | same | nothing due, "weaning in N d" | back to Due |
| Piglet processing | "Iron" | "Castrate in 1 d" | same | "Castrate" due | un-record, stamped |
| Weaning check | still Due | checked, waits for the move | same | U: weaned, or still here | U |

### 4.20 How each task ends, at three sizes

| Task | One pig | One room | One batch over several rooms |
|---|---|---|---|
| Heat check | in heat, or task end | Finish, each round | window over, a person ends it. Silent pigs: U |
| Breeding | all planned matings | no mating due today; tomorrow's keep it open | all series done and heat check closed; closed on the console |
| Return check | returned, or last day over | Finish, each round | last day over |
| Pregnancy check | Pregnant or Not pregnant | none left | all recorded; rechecks run on alone |
| Farrowing | Finish farrowing, or she leaves | none due, none farrowing | End task, held key |
| Post-farrowing | saved | none left | all recorded and farrowing closed |
| Piglet processing | whole schedule | nothing due today, not the end | End task by hand and farrowing closed |
| Weaning | litter and sow saved | none left | all litters; the move is separate |
| Vaccination | recorded or exempt | none left | all done, or ended early and a top-up task made |
| End-nursery, end-finishing | per pen | none left | U |

---

## 5. One life line of a sow, weaning to weaning

Numbers: the console set, because it is the only complete one. Heat on day 5 after weaning is an assumption (samples show weaned 4 to 5 d).

| Time | Her one current task | What "next" is when nothing is due | Around her |
|---|---|---|---|
| Weaned, day 0 to 2 | none | **Heat check in 3 d** | moves to the breeding barn (U: whose task) |
| Day 3 to 5 after weaning | **Heat check**, 2 rounds a day | between rounds: "next check 14:00" | |
| In heat (day 5), 0 h | **Breeding**, mating 1 | | boar matched, doses reserved |
| 0 to 24 h after mating 1 | Breeding, **waiting** | **Mating 2 in N h** | |
| 24 h | Breeding, mating 2 | | |
| Bred, day 1 to 17 | none | **Return check in N d** | |
| Bred, day 18 to 24 | **Return check** | between rounds: next check | the next batch is on heat check now |
| Bred, day 25 to 27 | none | **Preg check in N d** | |
| Bred, day 28 | **Pregnancy check** | after Recheck: "Recheck in 3 d" | |
| Pregnant, day 29 to 109 | none, or **Vaccination** (sample day 85) | **Vaccine in N d**, else **Move in N d**, else **Due in N d** | walk only |
| Day 110 | **Move to farrowing** | | |
| Day 111 | none | **Due in 3 d** | |
| Day 112 to birth | **Farrowing** (watch) | "Due today", "Overdue 2 d" | |
| Birth, day 0 | Farrowing, under way | | |
| Day 1 to 3 after birth | **Post-farrowing check** (once in 3 days) | | **her litter**: piglet jobs day 0 to 7 |
| Day 4 to 27 | none | **Weaning in N d** | her litter: jobs to day 7, then none |
| Day 28 | **Weaning check**, then the move | | |
| Weaned, day 0 | none | Heat check in 3 d | |

**How often is something due? (R)** Cycle: 5 + 114 + 28 = 147 days. Days with a task for her: heat check 3, breeding 2, return 7, pregnancy 1, move 1, farrowing 3, post-farrowing 1, weaning 1 = **about 19 of 147, 13 %** (the day of heat and mating 1 is counted twice). Without a task: **about 87 %**. Longest empty stretch: day 29 to 109, 81 days.

**What a gestation room looks like (R).** Batches come every 3 weeks (ACT:904) and stay 110 days, so 5 to 6 batches live in the two gestation rooms at once. Pens are filled as they empty (`gestMode: 'fill'`, ACT:905), so one room can hold several batches side by side. When batch B38 is bred (its day 0), B37 is on day 21: in the middle of its return check. The dates in the console agree: B37 breeds 7 Dec, B38 breeds 28 Dec (ACTB:534-535). So on those days the same rooms hold heat check and breeding for one batch, return check for another, and three or four batches with nothing due. A sow who returns that day fits straight into the batch being bred, which is what ACTB:328 says.

### Side branches

| Event | Leaves | Next task | Date known? |
|---|---|---|---|
| Never seen in heat by day 7 | batch, at task end | U | no |
| Gilt, 1st or 2nd heat | not bred | heat check again | R: about 3 weeks, no spec |
| In heat, never bred | batch, at task end (T:breeding:53) | U | no |
| Returned, day 18 to 24 | this batch | Breeding in the next batch, today | F ACTB:328, others say only "rebreed" |
| Not pregnant, day 28 | this batch | U "rebreed watch" | no |
| Aborted | this batch | U "rebreed watch" | no |
| Unexpected pregnancy, no mating date | none | farrowing | no |
| Sow dies in farrowing | everything | none for her; her litter goes on | |
| Marked for culling | next batch (PLS:62) | leaves the farm | no |

---

## 6. Where two tasks can overlap

| # | Overlap | Same animal? | Real? |
|---|---|---|---|
| O1 | Heat check and Breeding | no: she is in one or the other. Same batch and room, yes | F always. Owner: "hand in hand, one figure" (STEP:176) |
| O2 | Return check (day 18 to 24) and pregnancy check on day 20 | **yes** | only with the research numbers. Not with day 28 |
| O3 | Pregnancy check on day 10 before the return check | yes, order turned round | research numbers only |
| O4 | "Signs" at the end of the return window and pregnancy check | yes, two open questions on her | F T:return-heat:149 |
| O5 | Recheck in 3 d after day 28 and second round on day 35 | yes, if recheck is asked late | R |
| O6 | Farrowing, post-farrowing check and piglet processing | same crate, two animals: the sow and the litter | F always, days 1 to 3 |
| O7 | Farrowing (others in the batch) while the first litters are processed | no, but one room | F always; owner groups the two (STEP:161) |
| O8 | Vaccination and anything | **yes** | F possible. Breaks the one-task rule unless it counts as another kind |
| O9 | Move and anything due that day | yes | R. Move on day 110 is free of others in the console set; a worker's own move never is |
| O10 | Return check of one batch, heat check of the next, one room | no | R, every 3 weeks |
| O11 | Pregnant sow listed in farrowing and in the pregnancy check | yes, by a listing quirk | F T:pregnancy-check:82; T:farrowing:66 |
| O12 | Early farrowing, before day 112, or before the move | yes: move is due and she farrows in the gestation room | R, no spec |
| O13 | Mating 2 due while the heat check of the other sows runs | no, but the worker is in both | F TODAY:133, OPEN:302 |

**So the rule needs one more line (R):** one *current* production task per **animal**, and the litter counts as its own animal. O4, O5 and O8 still break it and need a rule for who goes first.

---

## 7. Contradictions between the specs

**Days and times**

| # | About | Side A | Side B |
|---|---|---|---|
| C1 | Heat check length | 5 days, day 3 to 7 (ACT:908) | 7 days (T:heat-check:38); samples "x/3" (:35) |
| C2 | Heat check times | 08:00, 14:00 (ACT:908) | 08:00, 12:00 (T:heat-check:38); 08:00, 16:00 (:155) |
| C3 | When a sow joins the batch | before heat check: "join the next batch by themselves" (ACT:1114; PLS:62) | "Sows join when they're bred" (ACTB:328). Then who is the heat check for? |
| C4 | Return check rounds | once a day (ACT:910) | twice (T:return-heat:34) |
| C5 | Return check counted from | "day 18 after heat" in the Chinese text | "after mating" in the English one (T:return-heat:34) |
| C6 | Pregnancy check day | 28, earlier is warned against (ACT:911, :1407) | 10 and 20 (T:pregnancy-check:46, :76) |
| C7 | Gilts, number of matings | one, at once (ACT:1365, :1401) | 2, as sows (T:breeding:46); morning, evening, morning (TODAY:133) |
| C8 | Gilts, when | "as soon as they show heat" (ACT:1401) | at the 3rd heat (OPEN:303; PROTO:250) |
| C9 | When mating 2 is late | over 24 h (T:breeding:50) | 1 h grace (PROTO:17); amber at "26 h" (OPEN:329) |
| C10 | Heat to mating target | 8 h sows, 1 h gilts (ACT:929-930) | 12 h (T:breeding:46) |
| C11 | Weaning day | 28 (ACT:904) | 21 (P:weaning:18; GL:50, :383) |
| C12 | Checking before the date | never block (STEP:148) | pregnancy answer refused two days early (AUD; room.js:662) |
| C13 | Farrowing due | 114 (P:farrowing:51) | 115 (PROTO:210); 150 (T:farrowing:100) |
| C14 | Piglet jobs | iron and tail day 1 to 3, teeth and tag day 1 (ACT:914-917) | 2 to 4, tag 3 to 7 (P:piglet-processing:17); fixed days 1, 2, 3, 5, 7 (T:35) |
| C15 | Hard limit for iron | none (RUL:495; GL:27) | window 2 to 4, outside is late (P:17) |

**Who is in it, how it ends**

| # | About | Side A | Side B |
|---|---|---|---|
| C16 | Farrowing has End task | yes, with a hold (P:farrowing:117) | "event task never shows End" (T:farrowing:119, :171) |
| C17 | Abnormal answer after farrowing | creates a recheck (P:post-farrowing:35) | no recheck by itself (P:post-farrowing:57; HOME:97) |
| C18 | Fostering | a task, day 1 to 2 (ACT:1338) | an action (P:fostering:20) |
| C19 | Piglets may move | across rooms (P:fostering:26; RUL:477) | only inside the batch (P:piglet-processing:20) |
| C20 | Weaning and the move | one task (ACT:1340) | the check is not the move (P:weaning:56) |
| C21 | Silence in a heat check | nothing until Finish (OPEN:147-150) | Next writes "not in heat" (AND:70); Submit writes it (T:heat-check:44); the older round 9 text says stepping past counts (OPEN:9) |
| C22 | Finish | this room, this round (OPEN:150; GL:250) | every room (AND:36) |
| C23 | Sows not in heat at the end | removed from the batch (T:heat-check:47) | stay unmarked, open question (P:heat-check:48) |
| C24 | Two phones, one record | last wins (`Change.kt:3`) | first wins (OFF:94-98); first wins, second kept as a note (P:piglet-processing:22); both kept and flagged (GL:24; RUL:453) |
| C25 | Correcting | pencil on the done row, same sheet (P:heat-check:36, breeding:38) | undo only, no edit (P:farrowing:165-176); Edit, original kept (RUL:448) |
| C26 | Returned sow | goes to the next batch by itself (ACTB:328) | out, "rebreed watch", no batch (P:return-heat:18; OPS:228) |
| C27 | Breeding ends | when the heat check is closed too (HOME:62) | heat check must end **before** breeding (T:breeding:54) |
| C28 | Pregnancy "unclear" | 3 days by default (P:pregnancy:38) | stepper starts at 0 (T:pregnancy-check:61); no days at all in the current sheet |
| C29 | After breeding comes | pregnancy check (P:breeding:18; T:breeding:44) | return check first (day 18) |
| C30 | Farrowing's end condition | End refused offline (GL, End task section) | the barn works offline (OFF) |

**What is shown**

| # | About | Side A | Side B |
|---|---|---|---|
| C31 | Waiting for mating 2 | countdown "2nd breed in 2 h" (STEP:79) | clock time "next tomorrow 07:20" (OPEN:328), "Mating 2 at 15:30" (PROTO:276) |
| C32 | After mating 1, in the walk | "Bred today" (PROTO, `walkWords`) | the wait for mating 2 should show (coordinator notes, author not established) |
| C33 | Production status in the walk | not shown (STEP, 15 Dec) | shown as a fact (STEP:186, replaces it) |
| C34 | Return check progress | days (P:return-heat:38) | count of pigs in the bar (Home bridge, HOME:74) |

---

## 8. Gaps: nothing written at all

| # | Gap | Why it matters on the phone |
|---|---|---|
| G1 | **Which mating is day 0** | every "in N d" after breeding can be one or two days off |
| G2 | **Who watches sows that fall out** (no heat, returned, not pregnant, aborted) and from which day | these pigs have no "next" to show |
| G3 | **What makes a sow "weaned"**: the check, the move of the piglets or her own move | the heat check counts from it |
| G4 | Heat check for gilts and empty sows: which day it starts | "day 3 after weaning" does not fit them |
| G5 | "She would not stand" as an answer to mating 2 | without it she stays late for ever |
| G6 | When an unbred sow in heat is too late | "Ready to breed" can stay for days |
| G7 | A round that was never finished | is the morning "not looked at", or empty? |
| G8 | Undo of an answer that took a sow out of the batch | she is no longer in the list where the undo was |
| G9 | Undo of "In heat" after a boar was matched and doses reserved | doses stay blocked |
| G10 | Undo of mating 1 when mating 2 exists | order of undo is written only for farrowing |
| G11 | A half-filled card (breeding dose picked, sow check half done, weaning litter without sow) | leaving and coming back |
| G12 | "This room is done for today" when the batch lies in several rooms | the owner asks for it, no spec has it |
| G13 | Order when two things are due on one animal (O4, O5, O8) | which one the pen shows |
| G14 | Next task when the farm switched return or pregnancy check off | "next" must come from the batch's plan |
| G15 | Recheck day outside the window | nobody's job (P:pregnancy:47) |
| G16 | A sow who farrows early, still in the gestation room | farrowing task, room and move all disagree |
| G17 | What each answer does to feed | the owner's question "what changes next", no task spec answers it |
| G18 | A pig put into the batch in the middle (bought gilt, moved in) | from which day her tasks count |
| G19 | Group pens without ear tags | "3 of 12 in heat" cannot carry a countdown for each sow |
| G20 | A task that is late when the next one opens (pregnancy check missed until day 40) | linear means one blocks the other, or not |

---

## 9. Names used for the same thing

| Thing | Names found |
|---|---|
| Heat check | Heat check, Morning heat check, 查情, Estrus rate (console KPI) |
| She is in heat | In heat, Standing, Heat, Estrus, READY, **Ready to breed** (owner's word for the result) |
| Maybe in heat | Signs, Heat signs, Signs of return |
| Giving a dose | Mating, Mating 1, Service, Served, Bred, Breed, Mate, Insemination, 2nd breed |
| Return check | Return check, Return-heat check, Return-to-heat check, 返情 |
| She came back | Returned, Returned to heat, Return |
| Pregnancy check | Preg check, Pregnancy check, Pregnancy result, 孕检 |
| Not pregnant | Not pregnant, **Not in pig**, Empty, 空怀 |
| Not sure | Unclear, Recheck later, Recheck |
| Abortion | Abortion, Aborted, Miscarriage (banned 10 Oct, still in `production-capabilities/MISCARRIAGE.md`), 流产 |
| Farrowing | Farrowing, Farrowing watch (console), Farrowing record |
| Check after birth | Post-farrowing check, Postpartum check, Post-farrowing sow check (console) |
| Piglet jobs | Piglet processing, Piglet handling, Care, Treatments, Doses, Jobs |
| Moving piglets | Foster, Fostering, Fostering checks, Move piglets, Adoption |
| Weaning | Weaning check, Wean, Weaning and move to nursery, LACTATION (old code) |
| Future breeder | Mark as breeder, Keep breeding, Keep as future gilts, Keeper, Candidate, 留种 |
| Move | Move, Transfer, 转舍, 转移 |
| Closing | Finish, End task, Done, Submit (banned GL:204-231), Complete (banned), closed, Ended |
| Past its time | Late, Overdue, Past due, Missed (means something else: GL:27) |
| Sow to be bred again | rebreed, rebreed watch, rebreed queued, between batches, no batch |
| Batch | Batch, B34, Cohort, Group |
| Room | Room, Unit, Barn, House |

---

## 10. Questions only a farmer (or the owner) can answer

1. Day 0 after breeding: first mating or last?
2. When is a pregnancy check done on your farm: about day 28, or two early ones? Is there a second?
3. Is a return check walked once or twice a day? Together with the heat check of the next batch, with the same boar?
4. How long after mating 1 is mating 2 too late to be worth it? What do you write down if she no longer stands?
5. Gilts: one, two or three doses? At which heat?
6. A sow not in heat after 7 days: who looks at her next, and when?
7. A sow who is not pregnant or has aborted: where does she go, and who checks her for heat?
8. Is a sow "weaned" when the piglets leave, or when she leaves the crate?
9. Do you close a room for the round, or the whole barn when all rooms are walked? Who ends it if two people split the rooms?
10. If nobody did the afternoon check, does it matter for the record?
11. On which day do sows move to farrowing, and what if one farrows before?
12. Which vaccinations fall between day 29 and day 110?
13. Weaning day: 21, 24 or 28? Is the sow check at weaning really done sow by sow?
14. After an answer, what do you change in her feed the same day?
