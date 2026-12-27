# 05 · The daily work, the visit and Home, from our own specs

Written 22 December 2026. Research only. No design is proposed here.

**How to read it**

- **FOUND** = written in our specs or said by the owner. It has a file and line.
- **REASONED** = my inference from what was found. It can be wrong.
- **UNKNOWN** = nobody wrote it down. A farmer or the owner has to say.
- "Owner" means the owner's own words or a note that records his ruling. "Designer" means a proposal or a choice we made that he did not confirm.

**Short names for the sources**

| Short | File |
|---|---|
| `features/…` | `features/…` |
| `ux/research/…` | the same worktree, `ux/research/…` |
| UM | `claude/room-walk:wip/room/notes/rulings/unit-map-execution.md` |
| TW | same folder, `today-walk-order.md` |
| SR | same folder, `step-room-round10-rulings.md` |
| OPEN, ROUND9, ROUND10, ROUND11 | `…/mobile-design-catchup-653f58/wip/room/notes/OPEN.md` and so on |
| LOG | the owner's messages of 22 December, by line number in the session log. LOG:4036 is a list he pasted ("Round 13 — Your original feedback"). It is a rewritten list, not his exact words. |

---

## 0. The five things that matter most

1. **The daily items are not one kind of thing.** They end in five different ways (section 1.0). We gave them one shape, "an item with a key that finishes it". That is why keys like "Not yet" and "Done" on a watched pig make no sense.
2. **The most common daily item, the prescribed dose, has no spec at all.** `features/prescriptions/PRD.md:3` says "Not designed yet." Requests have no spec either. Everything the prototype does with them was invented.
3. **"Finish" is used for at least six different things** (section 2.6). The owner's rulings only look contradictory because each one talks about a different one of the six.
4. **The latest ruling wins: an explicit finish for the room visit is wanted** (22 December). It turns around the removal of 3 November. Its level, room or task, is still open in his own words.
5. **No spec says what comes first when a dose, a repair, a watched pig, a feed change and a request meet on one pen.** Each spec orders only its own kind. And no spec sets a maximum for any kind except "one note per pen", "one open fault per known device" and "one production task per pig".

---

## 1. (a) Each kind of daily item as a state machine

### 1.0 The eight kinds side by side

| Kind | Sits on | What ends it | Is somebody late if it is left? | Has a spec? |
|---|---|---|---|---|
| Treatment dose (course) | a pig, or several | the dose is recorded; then the next one is due | yes, most likely | **No** |
| Condition being watched | a pig, or a count of pigs in a group pen | a person says Recovered or Entered in error | no | Yes |
| Repair | a pen, a stall or the room | a person says it is fixed | not written anywhere | Yes, in two places that disagree |
| Note | a pen, or a pig | its days run out (7 by default), or a person closes it | no | Yes for a pen, thin for a pig |
| Feed step (whole batch) | a batch, its pens | somebody confirms the change (owner) / nothing ends it (spec) | yes, "due 1d ago" | Yes, but it says the opposite of the owner |
| Own feed amount (one pig) | a pig | back to the curve, or her linked condition recovers | no | Yes, with holes |
| Request | the room, no pen | the count is full, or one tick for the room | not written | **No** |
| Measurement | a pig, or a sample of a pen | it is a record; it has no "open" state | no | Yes |

**REASONED.** There are five ways to end, not one:

| Group | Kinds | The honest question to the worker |
|---|---|---|
| Must be done at its time | dose | "Did you give it?" |
| Stays until somebody does it, may be days | repair | "Is it fixed?" Asked only when it is fixed |
| Stands, nothing to do today | watched condition, own feed amount, note | none. It is information. It may be removed |
| Happens once for many pigs | feed step | "Is it changed?" Once for the batch |
| Data comes back | request with a count, measurement | "What did you read?" The number is the answer |

### 1.1 Treatment dose

Two different things share the word.

**A. A treatment given on the spot (specified).** `[nothing] → recorded`. One step, no life after it.

| Question | FOUND |
|---|---|
| Who creates it | The worker, from a pig, from ticked pigs or from a finding (`features/treat/PRD.md:21-23`) |
| On what | Pigs. One record for each pig, doses may differ (`:42-44`) |
| What it says | Medicine, method, dose, unit; withdrawal days if known (`:44`, `:49`). No date field; the time of recording is the record (`:41`) |
| What ends it | Nothing. "A treatment is recorded once and has no lifecycle" (`:15`) |
| Needs a condition? | No. Treating a pig with nothing open is legal (`:38`) |
| Does it end "Treat in place"? | Open, not built (`:97`) |
| Withdrawal shown on the pig or pen | Not built (`:108`) |

**B. A dose of a prescribed course (not specified).** This is what the room map shows as "Dose".

| Question | FOUND |
|---|---|
| Spec | "Not designed yet." (`features/prescriptions/PRD.md:3`). "A planned or prescribed course: given on a schedule, dose by dose" (`:5`) |
| Screens named as placeholders | Home entry, detail, add and remove pigs, **skip a dose**, give, **stop** (`:9`). The old drawing also had "confirm completion with or without abnormality" (`features/prescriptions/feature.json:82`) and "a unit with several doses" (`:43`) |
| Count on Home (proposed only) | "Animals due for the scheduled session → next session → no treatment due"; "Session completion does not complete a course"; the app "does not recommend a replacement dose" (`ux/research/home/HOME-TASK-DISPLAY-RULES.md:127-137`) |
| Grouping | By medicine, with the number of pigs; choosing one medicine lights up all its places (LOG:4036 §5) |
| Where it belongs | 9 December, owner: "a task of its own, never a job inside Morning check" (UM:125). 15 December: the walk shows "fix, monitor, feed, treatment" (SR:112). **The later one wins:** the dose is in the room walk |

State machine, **REASONED** from the placeholders:

```
planned → due (today, this round) → given ─→ next dose planned → … → course over
                    ├→ skipped, with a reason
                    ├→ left alone → late ?      (nobody wrote what this means)
                    └→ stopped (whole course)
pig dies / is moved / has left → ?              (nobody wrote it)
```

**UNKNOWN.** Who starts a course (vet, manager, worker)? What does a missed dose do: move the plan, lose the dose, or ask somebody? Who is told? Is "not given" one act with a reason, or is leaving it open enough? Is a dose tied to a round (morning, afternoon) or only to a day?

### 1.2 Condition being watched

`none → open (care: Monitor | Treat in place | Hospital pen | No action needed) → closed (Recovered | Entered in error)`

| Question | FOUND |
|---|---|
| What it is | A finding: one condition on one pig (`features/health-record/PRD.md:13`) |
| Who creates it | Anyone (`features/conditions/PRD.md:101`). Body condition also creates one with Monitor (`features/pig-profile/PRD.md:38`). A high temperature never does (`features/temperature/PRD.md:21`) |
| On what | One pig. In a pen of pigs without ear tags: a count, "Coughing · 3" (`features/conditions/PRD.md:41-45`) |
| What it says | The condition and its day: "Off feed · Day 1", "Lame · Day 2" (LOG:4036 §7) |
| What can be done | Change the care level; treat; recover; mark as an error (`health-record:15-17, 24`) |
| What ends it | Only a person. Recovering a finding linked to a feed change also ends that feed change (`:29`) |
| When it is ignored | It stays open. "Leaving a condition untouched means it remains active" (LOG:4036 §7) |
| Added a second time | Nothing changes, the first day stays (`:25`) |
| Counted? | "Monitor is just a number there is no completion" (owner, 12 December, SR:55). It earns no dot on the farm map (owner, 16 December, TW:184) |
| Hospital pen | A choice of care only. No move is made (`:30`) |

**Rulings that end an older idea.** ROUND9 and ROUND10 let the worker answer "No change, Better, Worse" (ROUND9.md:56; ROUND10.md:51). The owner's list of 22 December removes that question (LOG:4036 §7). The later one wins.

**REASONED.**
- Three of the four care levels are really different items. "Treat in place" and "Hospital pen" mean somebody must act. "Monitor" means nobody has to. Only Monitor belongs under "watch".
- Nothing brings a forgotten watch back. Our own research says it: "No health recheck exists … no event, no window, no lapse" (`ux/research/checkin/row-content.md:743`). A "Lame · Day 40" is possible and nobody is told.
- The number of watched pigs in a room only grows, unless a person removes the tags.

**UNKNOWN.** When does a farmer drop a watch? Who decides? Should an old one be asked about, and after how many days for each condition?

### 1.3 Repair

`open → resolved`

| Question | FOUND |
|---|---|
| Who creates it | The worker. On a pen: device (feeding station, drinking station, other) and a description (`features/inspection/feature.json:1945` and following). On the room: equipment, location and note, all required (`features/environment/PRD.md:21`) |
| On what | One pen, never several at once (`features/inspection/PRD.md:31`). In group housing at the pen, unless it is one free stall's (owner, 15 December, SR:98). Fans and the like: the room |
| What it says | Device, what is wrong, when, by whom |
| What can be done | Resolve, with an optional note (`features/inspection/feature.json:1976`). No "in progress", no "handed over" |
| What ends it | A person says fixed. The mark leaves the pen, the log keeps it (`features/inspection/PRD.md:47`) |
| When it is ignored | It stays open. No spec knows late, urgent or escalated |
| How many | One open fault for each known device; a second report opens the first (`feature.json:1956`). "Other" can have many (`ux/research/ops/pen-ops.md:42-44`) |
| Priority, photo, who fixes it, who fixed it | Open (`features/environment/PRD.md:33`). Research kept priority, assignee and due date **out** on purpose: they would "smuggle in a maintenance-dispatch product" (`ux/research/ops/pen-ops.md:320`) |
| Counted | Yes. "Every job, a fix included, goes in the order of work", never under Watch (owner, 16 December, TW:172) |

**REASONED.**
- A pen repair is often not done by the person who sees it. So "Not yet" as an answer says nothing: leaving it open already says that. The owner asked exactly this: "what is the purpose of not yet? why would users ever need to click this" (LOG:4373).
- A drinker that does not work and a gate latch that sticks have the same weight in our specs. For the pigs they do not.

**UNKNOWN.** Who fixes things on a real farm: the same worker, or a repair person? How is that person told? Which faults cannot wait?

### 1.4 Note

`written → shows → its days run out, or closed by a person → in the log`

| Question | FOUND |
|---|---|
| Who creates it | Any worker, on the pen page (`features/inspection/feature.json:854`). Its purpose: "to leave information for the next person" (`:2309` and following) |
| On what | A pen. **One note per pen; a new one replaces the old** (`:843`). A pig's note is a separate thing on her record (`features/inspection/PRD.md:18`). A dead sow can still get a note, and nothing else (`features/pig-profile/PRD.md:24`) |
| What it says | The text, who, when, "Shows until Sat 19 Sep" |
| How long | 7 days by default, 1 to 60 (`feature.json:840`; owner, 3 November) |
| What ends it | The days run out, or "Close note", without Undo (`:843`). It stays in the pen log |
| When it is ignored | It leaves by itself |
| Counted | Not said |
| Manager's note | Not on the walk's card: "users already should have read it inside the step" (owner, 12 December, SR:43) |

**REASONED.** A note is read, not done. The prototype gives notes a "Done" key and texts such as "Check it holds". Those are requests written as notes. They need another kind.

**Gaps.** Farrowing's pen note has no "show for" days (`feature.json:2327` against `:843`), so the same thing behaves in two ways. A pig's note has no end at all in any spec. The pen observation "How the pen looks" (coughing heard, tail biting) has no end and no count (`features/conditions/PRD.md:53-56`).

### 1.5 Feed step (the curve or the formula changes for a batch)

Two sources, two machines.

| | The spec | The owner |
|---|---|---|
| Is it a thing to do? | "Feed is guidance for the worker, not a task to tick off" (`features/feed-plan/PRD.md:5`). "It creates no completion event" (`:17`). The same in `features/inspection/PRD.md:19` | A feed change "is ticked off by the worker" (9 December, UM:254). "Make confirmation deliberate and visually clear" (LOG:4036 §6) |
| Machine | `amount follows the curve`, nothing else | `coming → due today → confirmed` |

| Question | FOUND |
|---|---|
| Who creates it | The feed plan, not a person. Curve numbers move a little every day; steps come from a stage change, a new formula, an empty silo, or the start or end of an own amount (`ux/research/checkin/feed-mobile.md:54`) |
| On what | A batch and its pens. "1 type of feed curve change is a group, unless there are exceptions" (owner, 20 December, OPEN:221) |
| What it says | Batch, old and new amount, the exceptions and the reason. The reason must stay visible (LOG:4036 §6) |
| How many in one room | Several at once (owner, 12 December, SR:55) |
| Confirmed how | One tick for the whole change. **That was the designer's choice** (OPEN:11; ROUND9.md:43-46) |
| When it is ignored | A formula switch reads "due 1d ago" and can be recorded with an earlier time (`pen-ops.md:256`). For a curve step nothing is written |
| Sows | Not fed ad lib; a change in the walk is almost always a step of the curve (owner, 12 December, SR:44) |
| Pigs fed ad lib | Never show an amount. "Never an invented ration" (`feed-mobile.md:26, 39`) |

**REASONED.** The owner's later words win over the spec: a feed step is a job, once for the batch. The spec was never changed. SR:44 asked to bring the two together before building; that did not happen.

**UNKNOWN.** Who really changes the feed: a worker who turns the drop box at each stall, one person at the computer, or the system by itself? If boxes are turned by hand, one tick for 40 sows is not the truth when the worker stopped after 25.

### 1.6 Own feed amount (one pig off the curve)

`follows the curve ⇄ + or − % | held at an amount | stopped`

| Question | FOUND |
|---|---|
| States | Four, and only one at a time; a new one replaces the old (`features/feed-plan/PRD.md:13, 19`) |
| Range | −50% to +50% in steps of 5% (`:34`) |
| Who | The worker, from the pig, ticked pigs or a pen. But the feed requirements give a farm hand **only presets**, no free number (`feed-mobile.md:124`) |
| End date | Optional, today or later (`:21`). In the requirements it is asked for at creation (`feed-mobile.md:109`) |
| What ends it | Back to the curve; or her linked condition recovers (`features/health-record/PRD.md:29`). **When the end date passes, nothing happens in the prototype** (`features/feed-plan/feature.json:442`) |
| When it is ignored | The requirements flag it after 30 days without an end date, to the person who set it (`feed-mobile.md:132, 164`). Not in our PRDs |
| Shown where | With what is watched: "Thin · day 3 · feed +15% of curve" (owner's idea 12 December, SR:44; our wording SR:47) |
| Counted | No. It is a fact about her, not a job (SR:44: "no new step in the walk for it") |

**REASONED.** On the day the batch's curve moves, a pig with an own amount is an exception inside that step. So the two items meet once and must agree: with "+15%" she follows the new step, with "held" she does not.

### 1.7 Request

No spec exists. All of it comes from the owner's words of 9 and 10 December.

| | Counted request | Room-wide ask |
|---|---|---|
| Example | "Backfat, 5 pigs" | "Check the water" |
| On what | The room. **No pen.** The worker picks the pigs (UM:268) | The room. One check for the room, "never a tap per pen" (UM:212) |
| Says | Name, "Any pigs", 0/5 (UM:276) | Its text, who asked and when (UM:276) |
| Ends | By itself, when the count is full (UM:212, 254) | The worker ticks it (UM:254) |
| Mark all done | Does not touch it (UM:258) | Ticks it (UM:258) |
| Half done | Simply stays open. **Designer's proposal**, the owner did not object (UM:262-264) | — |

| Question | FOUND |
|---|---|
| Who creates it | A manager, or an agent (UM:113, 276) |
| Where it stands | With the other keys at the bottom of the walk (owner, 20 December, OPEN:232) |
| When it is ignored | Not written. The question "what if a pig cannot be measured" was asked and not answered (UM:264) |

**UNKNOWN.** Is backfat a sample, or every sow at a set point? Open since 11 December (TW:15). It decides whether backfat sits on the room or on each pig. Does a request last one day or until it is done?

**Name clash.** The assistant's "Needs you" is also a request to a person (a free-text answer, `features/assistant/PRD.md:20-22`). It is a different thing in a different place.

### 1.8 Measurement

`nothing → reading saved → (over the limit: a mark on her row)`

| Question | FOUND |
|---|---|
| Who | The worker, at any time |
| On what | One value per pig for weight, temperature, backfat (`features/pig-profile/PRD.md:23`). For pigs without ear tags only a weight sample: kilos and how many stood on the scale (`features/weight/PRD.md:22`) |
| Saved | Each reading at once. Leaving early keeps all of them (`:20-21`) |
| Skip | Records nothing. Skipped pigs come back once at the end (`:21`) |
| Over the limit | A mark on her row, but **no** condition by itself (`features/temperature/PRD.md:21`) |
| Planned or due | No such state. Only "weight check due" is assumed (`features/weight/PRD.md:36`) |
| Limits | Farm settings by stage (`temperature:20`). 38.0–39.5 °C and 1–60 kg in the prototype are guesses (OPEN:16) |

**REASONED.** A measurement is a tool, not a daily item. It becomes a daily item only when a request asks for it.

### 1.9 Other things that happen on a walk

| Event | FOUND |
|---|---|
| Death | Saved at once, no way back except a correction. Her open conditions freeze. The count changes by itself (`features/report-death/PRD.md:20-24`) |
| Missing pig | She leaves the pen's count, her conditions stay open. Where the list of missing pigs lives is not decided (`features/missing/PRD.md:19-22, 35`) |
| Recount | A round of its own over a room: pens counted one by one, then "Finish recount" (`features/inspection/PRD.md:58-66`). How it is opened from a room is not decided (`:60`) |

---

## 2. (b) The visit

### 2.1 What a visit is, in the owner's words

FOUND:

- "All a worker does is go into a room and do something, so each line is a unit visit" (owner, 11 December, TW:10).
- Two kinds of work share one visit, one after the other, never both at one pen at once (owner in substance, TW:11): the **small things** (feed, watch, notes, a sample) and **production work** (heat check, breeding, vaccination, weaning).
- "The room walk is NOT a task. It is never a line in a to-do list" (owner, 15 December, SR:62).
- The room walk is where you land. Nothing to choose. Production lies over it and closes back to it (owner, 20 December, OPEN:190-191, 250).
- A room without production tasks is the walk and nothing else (OPEN:257).

### 2.2 From Home into a room

| Step | FOUND | Date |
|---|---|---|
| Home is a brief plus a farm map. The map is the farm's to-do **for everyone** | TW:154, 184 | 16 Dec |
| A dot on a room = somebody has to act. Watched pigs give no dot | TW:184 | 16 Dec |
| Tap a room: a read-only overview opens, only on the farm map. ✕ and "Enter room" | SR:166, 174, 179 | 16 Dec |
| The map is the only way into a room. No second door elsewhere | `say-it-once.md:17` | 15 Dec |
| Or: tap a task on Home and land in that room with the task open | UM:8, 227 | 8–9 Dec |
| The arrow at the top left always means Home | OPEN:256 | 20 Dec |

`features/workbench/PRD.md` still describes the October Home: three sections of task tiles and an "Inspect unit" card (`:40-44`, `features/inspection/PRD.md:45`). It was not updated for the map and the brief.

### 2.3 What a visit contains

| Part | Is it finished by the worker? | FOUND |
|---|---|---|
| Doses, repairs, feed steps, requests | each one alone | section 1 |
| Watched pigs, notes, own feed amounts | no | SR:55, note rules |
| A round of a production task (heat check, morning) | by Finish. The app cannot know it (owner, UM:127) | SR:97 |
| Tasks that close pig by pig (breeding, processing) | by their own records. "Event task: no End task button" (`features/breeding/PRD.md:34`) | |
| Looking at every pig | **nothing records it.** "Walking it records nothing by itself" (`features/inspection/feature.json:616`). No stall is marked as checked (owner, 20 December, OPEN:157). Stepping never marks (OPEN:147) | |

### 2.4 Started, interrupted, resumed

| Question | FOUND |
|---|---|
| How does it start? | By opening the room. No start key exists. The walk "has no lifecycle" (`features/inspection/PRD.md:13`) |
| Leaving halfway | Nothing recorded is lost. The task can be picked up where it was (OPEN:255-256). "The worker can come back and continue" (owner, UM:114) |
| Where does it resume? | **Not written** for the walk. A pen that was passed and one that was not look the same (`features/inspection/PRD.md:46`; ROUND11, "a step records nothing and leaves no mark") |
| Interrupted between "in heat" and "bred" | If mating was not recorded, she still says "Start breeding". Once recorded, she has moved on and says when the next mating is due, in few words, not "bred today" (owner, 22 December, LOG:4833) |
| No signal | Each record waits on the phone (`features/workbench/PRD.md:23`). What finishing a round or a room means without signal is not written. Ending farrowing needs a connection (`features/data-sync/PRD.md:95`) |

**REASONED.** Because passing a pen leaves no trace, a worker who stops at stall 60 of 200 has no help to find the place again. That is the price of "nothing is checked". It is a real gap for a room with 200 sows (`features/heat-check/PRD.md:9`).

### 2.5 Twice a day, two people, one batch in several rooms

| Case | FOUND | Not written |
|---|---|---|
| Twice a day | The walk is "morning or evening" (`features/inspection/PRD.md:9`). Heat check is twice a day (`features/heat-check/PRD.md:9`). The round is in the name: "Morning heat check", never "round 1" (`task-description-rule.md:8-14`; TW:158). Each round is finished alone; when all are done the task folds away (SR:71-72). A room met twice gets two cards in the brief (TW:202, designer's, landed on "land these") | Does the walk itself have a morning and an afternoon? When does the morning end? What happens in the afternoon to a morning round nobody finished? |
| Two people | If two phones record the same thing, the earlier one is kept; the later shows "already recorded" (`features/data-sync/PRD.md:21, 38`). The map shows who works where (TW:184) | Two people in one room at once; who may finish; what one sees of the other; what happens when one finishes and the other is still walking |
| One batch, several rooms | "Do not split one cross-unit task into several cards" (`features/workbench/PRD.md:29`). "Unit work complete · task still open. A unit bar cannot close the whole task" (`ux/research/home/HOME-TASK-DISPLAY-RULES.md:17`). Heat check is normally in **one** room, several rooms the exception (owner, 11 December, TW:13). On 22 December the owner names that exception himself (LOG:4833) | Does finishing the last room finish the round by itself, or does somebody have to say so? |
| Several batches, one room | One pass is one kind of job; what has nothing to do today does not show (SR:95-96). One pig has one production task at a time (TW:178), but a batch can have several (TW:181) | |

### 2.6 "Finish": every ruling, in order

First: the word stands for six different things.

| # | What is finished | Who can know it is over | Spec |
|---|---|---|---|
| F1 | One sow's farrowing ("Finish farrowing") | the worker | `features/farrowing/PRD.md:20, 57` |
| F2 | One **round** of a task (heat check, morning) | only the worker (UM:127) | none |
| F3 | A production task's **work in this room** | the app, if it closes pig by pig | `HOME-TASK-DISPLAY-RULES.md:17` |
| F4 | The **whole task** ("End task", closes the batch's job) | lead, inside the task | `features/workbench/PRD.md:18, 58` |
| F5 | The **walk / the room visit** | only the worker | none since 3 Nov |
| F6 | A recount | the worker | `features/inspection/PRD.md:66` |

The time line:

| Date | What was said | About | Who | Source |
|---|---|---|---|---|
| Before (old app) | "Submit patrol", with optional readings. The text claims all pens were checked; nothing tests it | F5 | old product | `ux/research/inspection/part-a.md:281-333, 659, 718` |
| 12 Oct | Home never decides that a task is ready to close. Closing stays in the task | F4 | owner | `features/workbench/PRD.md:60` |
| 19 Oct | The tile may say "Ready to close" when everything is recorded. This turns 12 Oct around | F4 | owner | `:59` |
| **3 Nov** | **"End walk and check-in were removed"** | F5 | owner | `features/inspection/PRD.md:13` |
| 8 Dec | The question "38 not checked / Keep going / Done here" is "very strange". Done must be easy, no question, and the worker can come back | F2 | owner | UM:111-114 |
| 9 Dec | The app cannot know when a heat check is over. No "to check" count, no "All checked" | F2 | owner | UM:127 |
| 9 Dec | From Home into one task: Done leads **back to Home** | F2/F3 | owner | UM:227 |
| 9 Dec | Done opens a list. First read and finished as one, then: counted things show 0/5, the rest is ticked one by one; "Mark all done" only for the rest | F5 (then "Morning check") | owner | UM:246, 254, 258 |
| 11 Dec | Two ways out of a task: back, or done "and it auto routes back" | F2/F3 | owner | TW:101 |
| **12 Dec** | The word is **"Finish", not "Done"**, because "users can choose to skip things" | all | owner | SR:14 |
| **12 Dec** | The room walk: "just a finish, and inside the finish we don't make them tick off anything" | F5 | owner | SR:15 |
| 12 Dec | "Done means done this round or done today; there also needs to be a place to end the task" | F2, F4 | owner | SR:18 |
| 15 Dec | "Finish closes a round" stands | F2 | owner | SR:94, 97 |
| 15 Dec | The walk has no Finish | F5 | **designer** | SR:124 |
| 16 Dec | The room overview on the farm map is read-only, nothing is marked done there | F5 | owner | SR:166 |
| 16 Dec | In the brief "users should be able to tick off and collapse". Tick per room, per task or none: open | Home | owner | TW:190; OPEN:383 |
| 17 Dec | With a pen open, the row "Production / + / Finish" must not be there. He is unsure about the Walk and Finish controls | F2, F5 | owner | SR:187, 189 |
| 18–19 Dec | Round 7: the walk loses its Finish | F5 | **designer** | OPEN:359 |
| 20 Dec | Finish must never take the place of the up arrow | F2 | owner | OPEN:239-241 |
| 20 Dec | The heat check's Finish is the one statement about the room: who is in heat, who has signs, no heat seen in the others. No warning about pens not opened | F2 | owner's answer, our wording | OPEN:149-150 |
| 20 Dec | ✕ always goes to the walk. **Finish on a task opened from Home goes back to Home** | F2/F3 | owner | OPEN:259 |
| 22 Dec, 15:49 UTC | "should be finish heat check morning or smth like that? … is this the right information to show users?" | F2 | owner | LOG:4701 |
| **22 Dec, 15:54 UTC** | "**we need an explicit finish here for this room as a whole** … users might walk a room multiple times a day … maybe the finish is on the room level or it might be at the task level depending on if users do production tasks across multiple rooms" | F5, F2, F3 | owner | LOG:4833 |

**Which one wins.** The later ruling on the same thing wins.

| Thing | Stands today | Replaced by it |
|---|---|---|
| F5, the room visit | It **has** an explicit finish (22 Dec) | 3 Nov removal; 15 Dec and round 7, which were ours |
| What is asked inside F5 | Nothing to tick (12 Dec). Skipping is allowed (12 Dec) | the tick list of 9 Dec, for the walk |
| F2, a round | Finish closes the round (15 Dec), named with task and round (22 Dec) | plain "Finish" |
| F2, content for a heat check | In heat, signs, none seen in the others (20 Dec). On 22 Dec he asks if that is the right information. **So the content is open again** | — |
| F4, the whole task | Only in the task, by an explicit act (12 and 19 Oct) | — |
| Where Finish leads | Home, if the task was opened from Home; else the walk (20 Dec) | — |
| Level of Finish: room or task | **Open.** The owner gives both and the test that decides it: do tasks cross rooms? | — |

**REASONED.**
- F2 and F5 are not rivals. A round ends once. A room can be left many times on one day. "Users might walk a room multiple times a day" is a reason to say *which* visit is over, and a warning not to call the room "done for today".
- For a batch in several rooms, three facts are different: "my round in this room is over", "the round is over in all rooms", "the task is over". Our specs know the first and the third (`HOME-TASK-DISPLAY-RULES.md:17`), not the second.
- A finish says "I was here and I am through". It does not prove that each pig was seen. Our research said this first: ending a walk records attendance, it "does not certify that every pig is healthy" (`ux/research/checkin/ASTRA-INSPECTION-RESEARCH.md:7`; the same in `ASTRA-INSPECTION-PRODUCT-AUDIT.md:50`).
- The prototype breaks this today. A task can say "Vaccination finished" while 36 pens are open (`00-audit.json`, trace:keys).

**UNKNOWN.** What may Finish write for pens nobody opened? Open since round 9 (OPEN:18, 372). In a heat check "no mark" already means "not seen in heat" (`features/heat-check/PRD.md:40`), so there it writes a result for every sow. In a vaccination it must not.

### 2.7 What Home needs back

| What Home has to show | FOUND | Do we have the fact? |
|---|---|---|
| Something still has to be done here (the dot) | TW:184 | Yes: count of open jobs, without watched pigs, notes and own feed amounts |
| Each round: done, time, who, result ("Morning ✓ 07:40 · Jan · 3 in heat") | SR:169 | Only if a round is finished by somebody (F2) |
| Who is working where | TW:184 | No. No spec says how the app knows |
| Unit finished, task still open | `HOME-TASK-DISPLAY-RULES.md:17` | Yes for tasks that close pig by pig; for a heat check only through F2 |
| Has anybody been in the room today | **Specs say it is not on Home** (`features/workbench/PRD.md:43`). But a room without a line reads as "no data", and a daily check is a legal duty (TW:181, our cross-check, not ruled) | Only the time of the last record (`features/inspection/PRD.md:13`). A visit where nothing was found leaves **no trace at all** |
| What was put off, and by whom | "Each deferred job needs an owner" (second designer's note, the owner has not reacted, TW:207) | No |

**REASONED.** The last-but-one row is the strongest reason for a room finish. On a good day the worker finds nothing, records nothing, and Home cannot tell that visit from no visit. The dot also does not move after 90 minutes of looking (TW:207).

---

## 3. (c) What can sit together, and what comes first

### 3.1 How many at once

"No limit" means that no spec sets one.

| Kind | One pig | One stall (a pen for one) | One group pen | One room |
|---|---|---|---|---|
| Production task | **1** (owner, TW:178). Heat check and breeding count as one line of work (SR:176) | 1 | as many as there are pigs; each pig has her own, also when all are the same (LOG:4036 §2) | several: tasks × batches × rounds (SR:161, 175; TW:181) |
| Dose of a course | no limit (two medicines are possible) | same | no limit | grouped by medicine |
| Ad hoc treatment today | no limit | same | no limit | — |
| Condition | no limit; each has its own care and day | same | no limit, plus counts for pigs without ear tags ("Coughing · 3") | no limit. Lists are built for about 100 pigs (`workbench:43`) |
| Repair | 0; it belongs to the pen | 1 for each known device, "other" no limit | same | plus fans, heaters and so on |
| Note | not set | **1** for the pen, plus hers | **1** for the pen, plus one or more per pig | a room note existed in the old app; not in the new specs |
| Own feed amount | **1** | 1 | allowed for each pig by `feed-plan:13`; "a trough pen can't feed one pig" (`inspection:43`). They disagree, see 4.1 no. 17 | — |
| Feed step | follows the pen or batch | 1 | 1 | several (SR:55) |
| Request | never tied to a pig (UM:268) | never | never | no limit |
| Over-limit reading | one per measure | same | many | — |
| Dead, missing, moved, empty | yes | yes, "empty" | count changes | recount round |

**REASONED, a legal worst case for one stall.** One sow with three conditions, two medicines due, an own feed amount, a high temperature and a pregnancy check; her pen with a broken drinker, a broken feeder, a note and a feed step due. **Twelve things, and no spec forbids it.** The owner asked about three (LOG:3958). He also ruled: never design for a fixed number, show none, one, the usual and many (UM:250); a pen shows icons, up to about six, then "+2" (UM:238).

**Cases the owner named on 22 December that our screens did not hold.**

| Case | Source |
|---|---|
| Three tasks on one pig | LOG:3958 |
| More than one fix; pens that are not next to each other ("Fix A02 · Watch B04 · Feed 19 to 22") | LOG:4511 |
| 50 loose pigs in one pen | LOG:4373 |
| A pig with nothing to do today: show her next scheduled task, greyed | LOG:4292 |
| The worker knows the pen number, not the ear tag | LOG:4153 |
| A finished production result and a condition on the same pig, both shown as marks (A12) | LOG:4036 §8 |

### 3.2 Room sizes in our own material

| Room or list | Size | Source |
|---|---|---|
| Heat check | about 200 sows, twice a day | `features/heat-check/PRD.md:9` |
| Sample rooms in the prototype | Gestation 1: 203 pigs in 206 pens. Gestation barn: 299 sows in 20 pens. Nursery 1: 504 pigs, no ear tags. Service 1: 38 sows, 31 of them weaned on the same day | `00-audit.json` |
| Units in one section | about 15 at most | `features/workbench/PRD.md:58` |
| Health list | about 100 pigs | `features/workbench/PRD.md:43` |

These are samples and estimates. **UNKNOWN:** how many doses, repairs and watched pigs a real room has on a usual day and on a bad day.

### 3.3 The order of urgency each spec gives

| Inside | Order | Source |
|---|---|---|
| Conditions on one pig | Treat in place and Hospital pen → Monitor → ongoing; then by day. The urgent one is never hidden, the rest is "+N" | `features/inspection/PRD.md:41-42` |
| Conditions, finer | Care level → reportable disease → disease → symptom. A disease hides the symptoms it explains | `features/conditions/PRD.md:84-88` |
| A reading and an instruction | The instruction wins | `features/temperature/PRD.md:21` |
| A pig's page | What needs attention → what to do next → who she is → feed → more → actions | `features/pig-profile/PRD.md:5` |
| Production tasks in a room list | Real exceptions → past the deadline → today → planned but not started → no date → running | `features/workbench/PRD.md:31` |
| Production tiles on Home | The sow's cycle, then the oldest batch. Late is a mark, never a new order | `:41` |
| The walk and a task | In the walk the walk's things first; in a task that task first | OPEN:167-171 (the task-first half is a proposal) |
| Colour | Act now red (one per row), late amber, today blue, done green, waiting grey | `status-colour-convention.md:12-23` |
| **Dose against repair against watched pig against feed against request** | **Nothing.** ROUND9 says only "the most urgent job is the headline" (ROUND9.md:56), and never says which is the most urgent. ROUND10 fixes an order for tabs: dose first, then what is watched (ROUND10.md:50), ours | — |

**REASONED, what the pieces suggest together (to be tested with a farmer).** Something is wrong with an animal now → its time is today and passes (dose, second mating) → something that keeps pigs from water, feed or air → once today for many (feed step, request) → can wait (other repairs) → nothing to do (watched, own amount, note).

---

## 4. (d) Contradictions, gaps and names

### 4.1 Contradictions

| # | One place says | Another says | Later, or likely to win |
|---|---|---|---|
| 1 | End walk is removed (3 Nov, `inspection:13`) | "We need an explicit finish for this room" (22 Dec, LOG:4833) | 22 Dec |
| 2 | Feed is never "done" (`feed-plan:5, 17`; `inspection:19`) | A feed change is confirmed (UM:254; LOG:4036 §6) | owner. The PRDs are out of date |
| 3 | A prescribed treatment is its own task, never in the check (9 Dec, UM:125) | The walk shows treatment (15 Dec, SR:112) | 15 Dec |
| 4 | "Inspection no longer carries maintenance" (`environment:17`) | Faults of a pen belong to Inspection (`inspection:31, 37, 47`) | both can be true: pen against room. Two forms with different required fields |
| 5 | A new condition starts as "No action needed" (`health-record:46`) | "Untouched add means watching" (`ux/research/ops/health.md:100, 118`) | open. It decides how full the watch list gets |
| 6 | A care mark needs no condition (`triage:21`) | It needs an open one (`ops/health.md:248-252`) | the PRD; "settled: allowed" in `SYNTHESIS.md:88` |
| 7 | The map never says which kind (UM:210) | It must say which kind (UM:229) | UM:229, same day, later |
| 8 | The walk shows no production status (15 Dec, SR:112) | It shows it, "Bred 28 days ago" (17 Dec, SR:186; LOG:4036 §4) | the later |
| 9 | Home: three sections of tiles (`workbench:40`) | Home: brief and farm map (16 Dec) | December. PRD out of date |
| 10 | A task never reads "late", "unfinished work carries on" (`workbench:46`) | "1 day late" in amber (`workbench:68`) | 2 Nov, amber |
| 11 | Tick pigs first, then act (`inspection:17, 22`) | Always choose the action first (30 Nov, `action-first.md:8`) | 30 Nov |
| 12 | An own feed amount: any % from −50 to +50 (`feed-plan:19`) | A farm hand uses presets only (`feed-mobile.md:124`) | open |
| 13 | Whether many pigs can get one % at once: yes (`ASTRA-BULK-ACTIONS.md:26`) | "Deliberately impossible" (`SYNTHESIS.md:103`) | open |
| 14 | In a heat check, no mark means "not seen in heat" (`heat-check:40`), and Finish records them all | Nobody says which pens were not visited, and "it does not warn" (OPEN:150) | open: OPEN:18 |
| 15 | Monitoring is on Home as a card (`workbench:43`) | Monitoring earns no dot (TW:184) | both stand. A list, not a call to act |
| 16 | A watched pig is asked how she is (ROUND9.md:56, ROUND10.md:51) | No questions (LOG:4036 §7) | 22 Dec |
| 17 | "A trough pen can't feed one pig", so feed is changed at the pen (`inspection:43`) | One pig can have her own amount (`feed-plan:5, 13`; owner, SR:44) | depends on the housing: a stall has its own drop box, a trough does not. **UNKNOWN** for group pens |

### 4.2 Gaps: things a worker meets and no spec covers

1. The prescribed course: start, missed dose, stop, end, the pig who dies in the middle.
2. Requests: the whole kind.
3. The visit: what it is, when it starts, who is in it, what a visit without a record leaves behind.
4. The round: when it opens, when it is too late, who closes it, what an unfinished morning becomes.
5. The same round in several rooms: the state between "this room" and "the whole task".
6. Two people in one room.
7. How to find the place again after a break.
8. A watch that nobody ends. A repair that nobody does.
9. The end date of an own feed amount: it passes and nothing happens (`features/feed-plan/feature.json:442`).
10. The order across kinds (3.3).
11. What a pig shows when nothing is due. The owner gave the answer on 22 December (her next task, greyed). No spec carries it. Where the date comes from is known for production (`features/workbench/PRD.md:30`), not for doses.
12. Withdrawal days on a pig: recorded, shown nowhere (`treat:108`).
13. Hospital pen: the choice is made, no move follows (`health-record:30`).

### 4.3 One thing, many names

| The thing | Names in use | Note |
|---|---|---|
| The place | room, unit | The owner says "room". The PRDs say "unit" |
| Going round the room | inspection, patrol, walk, room walk, morning check, daily walk, general work, check-in | "Morning check" had a list and a Done; "room walk" has not. They are not the same design |
| The landing page | Home, Workbench, Overview, Today, brief | |
| Something broken | fault, issue, fix, maintenance, equipment | "Fix" is the act, "fault" the thing |
| To keep an eye on | Monitor, Monitoring, Watch, know-about | "Monitor" is also a care level |
| What a pig has | condition, finding, disease, symptom, tag, case | "Tag" is reserved for a condition; the other is "ear tag" (`conditions:35-39`, owner) |
| How bad | care, care level, triage, attention | Three levels in one spec, four in another |
| Medicine | treatment, dose, To treat, prescription, course | "To treat" on Home = pigs marked for treatment, **not** doses that are due (`workbench:43`) |
| Something asked for | ask, custom ask, request, sample, spot check, "Needs you", note | |
| Feed | feed change, curve step, formula due, switch, adjust, held | "Feed 3" in the list counts two different things (`features/inspection/feature.json`, unit walk, issues) |
| To end something | Finish, Done, Done here, Mark done, Mark all done, End walk, Submit, End task, Close, Ready to close, Finish farrowing, Finish recount | Six meanings, see 2.6 |
| The place of a pig | pen, stall, crate, lane | A stall is a pen for one |
| For sick pigs | hospital pen, sick pen | |
| Breeding | mating, service, breeding, dose | "Dose" is semen here and medicine in the walk |
| The animals | sow, gilt, pig | In counts say "pigs" (owner, UM:91) |

**REASONED.** "Dose" is the worst clash: the same word for semen and for medicine, in the same room, on the same sow.

---

## 5. What only a farmer or the owner can say

1. Is a missed dose moved, lost or reported? Who has to know?
2. Who starts a course, and who may stop it?
3. When does somebody stop watching a pig, and who decides?
4. Who repairs, and how do they hear about it? Which faults cannot wait until tomorrow?
5. Who changes the feed, where, and one by one or all at once?
6. Backfat: a sample of five, or every sow at a set point?
7. Is the walk done together with the heat check in one pass, or as a pass of its own?
8. How many times a day does a person go into one room, and how many people?
9. Does "finished" mean "I was here", "this round is over" or "this room is over for today"?
10. Does anybody (owner, inspector, vet) ask for proof of the daily check?
11. How do two people share a room of 200 sows?
12. How many open things does a real room have on a usual day, and on a bad one?
13. Do production tasks of one batch really run over several rooms on the same day, and how often? (The owner made the level of Finish depend on this.)

---

## 6. How sure I am, and what I did not check

- Read in full: the PRDs named in the job, the three rulings files and OPEN. Read in the parts used: ROUND9 to ROUND11, the Home rules, the Inspection extraction (part A), the check-in studies, and the pen, health and measures studies. **Not read:** `ux/research/ops/cycle-adhoc.md`, `terminal.md`, `place-identity.md`, `ux/research/inspection/part-b` to `part-e` (only searched), and `ux/research/inspection/PRD.html`. The `feature.json` files were read for status, states, rules and issues, not word by word.
- No feature here is approved. Nearly every screen is "in-design"; prescriptions and sampling are only placeholders. `features/conditions` has no `feature.json`.
- PRDs for heat check and breeding are drafts "not yet confirmed" (`features/heat-check/PRD.md:5`).
- The old app facts come from an extraction of its drawings (August 2026), not from use on a farm.
- Nothing in this report was checked on a farm or on the web.
