# What the specs need

22 December 2026. The room prototype had to take a side wherever two specs disagree and wherever none says anything. This page lists each of these places, what the prototype does, and which file would change. **Nothing under `features/` has been changed.** The numbers C1 to C34 and G1 to G20 are from `research/04-production-states.md`, D1 to D17 and L1 to L13 from `research/05-daily-work.md`, part 4.

`node spec.cjs out/dev.html` tests 27 of these lines against the prototype, so that this page cannot drift away from it.

How to read "Who": **owner** means that a ruling exists, **assumed** means that it is ours.

## 1. Specs that a ruling of the owner has already overtaken

These can be corrected without a new decision, because the decision exists.

| Place | Says today | Ruling | File |
|---|---|---|---|
| D1 | End walk is removed, the walk has no end | an explicit finish for the room as a whole (22 Dec) | `features/inspection/PRD.md`, Anchor |
| D2 | Feed is never "done" | a feed change is confirmed, with the reason and the exceptions | `features/inspection/PRD.md`, `features/feed-plan/PRD.md` |
| D9 | Home has three sections of tiles | Home is the farm with its rooms | `features/workbench/PRD.md` |
| D11 | Tick pigs first, then act | choose the action first (30 Nov) | `features/inspection/PRD.md`, Rules |
| D16 | A watched pig is asked how she is | no questions. The condition stays until it is taken away (list, part 7) | `features/conditions/PRD.md`, `features/health-record/PRD.md` |
| C33, D8 | The walk shows no production status | it does, for every pig (17 Dec) | `features/inspection/PRD.md` |
| C7, part | Natural mating is an option | doses only, the boar by the last four digits | `features/breeding/PRD.md` |
| L11 | Nothing about a pig with nothing due | her next task stands there in grey (22 Dec) | all task PRDs |

## 2. Contradictions where the prototype had to choose

| Place | The two sides | The prototype | Who |
|---|---|---|---|
| C1, C2 | heat check for 5 or 7 days, afternoon at 12, 14 or 16 | day 3 to 7, morning until noon, afternoon after it | assumed |
| C4 | return check once or twice a day | once | assumed |
| C6 | pregnancy check on day 28, or 10 and 20 | day 28, late after 3 days, recheck after 7 | assumed |
| C7, C8 | gilts: one mating or two, at once or at the 3rd heat | two, at the 3rd heat | assumed |
| C9 | 2nd mating late after 1, 2 or 24 hours | 24 h after the first, late after 2 h, missed after 48 h | assumed |
| C12 | never block, or refuse an early answer | never blocks. An early answer is recorded with its day | assumed |
| C13 | farrowing due on day 114, 115 or 150 | 114, watched from 112 | assumed |
| C14, C15 | piglet jobs on five different sets of days | iron and tails day 2 (late after 4), castration day 4 (late after 7) | assumed |
| C19 | piglets move across rooms or only inside a batch | to any sow in the room that farrowed within 8 days, smallest litter first | assumed |
| C21 | silence writes "not in heat" at each step, or only at Finish | only at Finish, and it names the sows nobody looked at | assumed |
| C22 | Finish is for this room or for the whole farm | this room, this round | owner |
| C24 | last record wins, first wins, or both are kept | both are kept when they can both be true. In a real clash the first counts until somebody decides | assumed |
| C25 | correct with a pencil, or undo only | Undo on the card and later in her record. A new answer replaces the old one, and both lines stay | assumed |
| C27 | breeding ends before or after the heat check | they do not depend on each other. A sow found in heat can be bred at once and the heat check goes on | owner |
| C31, C32 | waiting for the 2nd mating: countdown or clock | the clock time, in the walk and in the task | assumed. The owner asked for "X", short |
| C34 | return check progress in days or in pigs | in pigs, like every other task | assumed |
| D4 | faults belong to the environment or to the walk | both: a fault of a pen stands on the pen, a fault of the room on the room and on Home | assumed |
| D7 | the map says which kind of work it is, or not | it does, with a sign | owner |
| D14 | Finish does not say which pens were not visited | it does. It does not stop the worker | assumed |

## 3. Gaps that the prototype fills

| Gap | The prototype |
|---|---|
| G1 | the first mating is day 0 |
| G2 | a sow found empty or returned is looked at again from the next morning. A heat nobody used ends after 3 days, and the next look is on day 18 |
| G5 | "Not standing" is an answer. It ends the series |
| G6 | "Ready to breed" ends after 3 days |
| G7 | a round nobody finished says "morning not finished" on Home and in the next round |
| G8 | Undo is on her card while the round lasts. After that her newest record can be taken back from her record page, for two days |
| G10 | only the newest record of a pig can be undone |
| G11 | a half-filled form is lost when it is closed. **Not solved** |
| G12 | Home shows each room by itself. The task over several rooms is not part of this screen. **Not solved** |
| G13 | the order when several things are due: a birth that is going on, what is late, then farrowing, breeding, heat, pregnancy, piglets, vaccination, return. The same order for a pig, a pen and a room |
| G15 | a recheck day stays due until it is answered |
| G17 | the feed step is its own line with its reason. No answer changes feed by itself |
| G19 | pigs without a number get a paint mark and a count, and a name later |
| G20 | tasks do not block each other |
| L1 | a course has days. A missed dose stays open and the day moves with it. Only "Vet said stop" ends it, or the death of the pig |
| L2 | a request has a question, who asks, and one key to answer it |
| L3, L4 | see "Finish" in `room-walk.md` |
| L6 | see "Two people" in `room-walk.md` |
| L7 | "Go on at A06" |
| L8 | a repair says since when it is open, amber after the first day. A watch never ends by itself |
| L9 | an own feed amount asks at its end date. **Not built** |
| L13 | the sick room is a room like the others. Moving a pig there takes her doses along |

## 4. One word for one thing

The prototype uses these words everywhere. The specs use up to eight for the same thing.

| Thing | Word | Not |
|---|---|---|
| The place | room | unit, barn, house |
| Semen | dose, only in Breeding, with its ID | – |
| Medicine | its name and amount ("Amoxicillin 10 mL"), key "Given" | dose, treatment |
| To keep an eye on | Watch | monitor, care |
| Something that does not work | Fix, "Drinker not working" | fault, issue, maintenance |
| Past its day | late | overdue, past due, missed |
| The heat has not come | overdue | late (nobody is late, the sow is) |
| Not pregnant | Not pregnant | empty, not in pig. "Empty" is a stall |
| End of a round or a visit | Finish | End task, Submit, Done, Complete |
| Counting animals | pigs | animals, heads |

## 5. Questions only the owner can answer

They are collected in the last part of each page in `rounds/`, and in one list at the end of `rounds/round-5.md`.
