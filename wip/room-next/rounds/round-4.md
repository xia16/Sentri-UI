# Round 4: a whole week, and pigs without a number

22 December 2026. Four readers walked `out/round-4.html`: a worker who lived a whole week in the stalls, a worker with pigs that have no number, the owner's eye going through every line of the owner's lists, and a reader who measured the screen. A fifth opened every fault again. 42 faults, all confirmed: 11 block the work, 23 slow it down, 8 are small. The full list is in `round-4.tsv`.

Rounds 1 to 3 made one morning work: a good one, a bad one, and one with two people. Round 4 let the clock run.

## What went wrong, and what it does to the work

| Deeper reason | What it does to the work | Examples |
|---|---|---|
| **The version was built and tested at 07:10 on the first day.** Nobody had walked the next morning, or a round that was left out. | Work that was not done turns quiet instead of loud. | A sow without water stays grey for a week. A heat check nobody did looks like the first day's. A pig that missed its dose is forgotten overnight. The semen stock goes to minus 15 and still says "use in 3 days". |
| **One fact still had several voices.** Already a cause in round 3: each view works out again when a piglet came, what is late, who was here. | The next person reads a false good state and walks past. | "Looked" at a stuck birth made the last piglet look new: the card said 55 minutes, the list and the map said 1 minute. |
| **What most pigs share was left out, as if all shared it.** | The most important sows say nothing, and she learns to pass blank stalls quickly. | In Service 1 blank meant "today", in Gestation 3 "tomorrow", on Thursday "2 days overdue". The list named one of twenty. |
| **"Some of a pen" was drawn in one form, but was not a thing in the model.** | It is written on paper, or recorded with a wrong number. | Marked pigs lost their course when one died. Five moved pigs could never be vaccinated. A missing sow ended with "Done". |
| **A repair was made for the screen in the fault, and tested on that way only.** | New faults come exactly where she trusts the phone. | The new key "Looked" pushed "Finished" to where "+1 dead" had been. The map that no longer moves left a quarter of the screen empty. The safe gap still recorded "Not pregnant" from its upper half. |
| **The rulings were read after the version was built.** | The owner meets the same points again. | A head count as the largest words, a big Continue key, empty ground. |

### What went wrong in our own work

1. **Our table of rulings was not complete.** It held 52 rulings. The owner's own notes hold 314. Held against round 4, 42 were broken and 69 half kept. One of the broken ones was new: round 3 made a stall turn flat once somebody had looked at it, although the owner had said on 20 December that a stall is never marked as checked. All 314 now stand in `foundation/rulings-all.tsv`, the broken ones first.
2. **Our checks knew only one time of day.** They were green on every one of these faults.
3. **Pictures were judged one at a time.** Keys that move between two sows can only be seen with two pictures beside each other.

## What was changed

The changes went into the working version for round 5, so `out/round-4.html` stays as the readers saw it.

1. **A birth has two facts:** the last piglet, and the last look. Map, list and card always count from the last piglet. The look only stops the amber for 45 minutes.
2. **The keys of a birth never move.** "Looked" stands beside the amber line. "+1 born" is wide and stands apart from "+1 dead".
3. **"Already born":** a litter from the night is typed in one form, not with fifteen taps.
4. **Every sow in the heat check says her own day.** The list holds exactly the sows that are amber on the map.
5. **Work that is not done gets loud.** A broken drinker, feeder, fan or lamp is amber from the next morning. A check nobody did says "last done Mon", in the room and on Home. A missed dose is said and given at the end of the course.
6. **A group in a pen is a thing of its own.** "Which?" stays as long as the course runs. A pen with two groups asks for the one that is due: "Vaccinate 5 of 31". Yesterday's pens say "Vaccinated yesterday". A pig whose tag cannot be read is painted and treated.
7. **Counting asks which pen.** A right number makes no work. "Found" is the first answer when a pig is missing.
8. **Vaccine and amount stand where it is given.** Doses get older and run out.
9. **A task opens with where the work is:** one row for each lane, "C31 to C50, 20 pigs". A tap opens the first pen. This fills the empty quarter without moving the map.
10. **The plan says which work waits where,** and its tasks are keys.
11. **A tag stands whole or it is counted.** On the smallest phone the strongest sign stays and the sign of the task moves to the second line.
12. **With one kind of work open only that work is amber.**
13. **A touch between two rows of keys does nothing.**
14. **The open pen carries its name on the floor and a dark ring.**
15. **The largest words of the room card are about the work,** not a head count.
16. **One function puts a record into words.** The list of waiting records no longer says "undefined".

## Decided against a reader

- *The black keys at the aisle get a sign of what they count.* The owner has said that they stay as they are. In a check that never says how many are left the key now names the next pen instead of a number, because a number there had no meaning.
- *An open ring instead of a dot for a pig that is only watched.* The owner has ruled that only what somebody has to do earns a dot. A watched pig gets none.
- *One task as a mark in the walk for pens that were vaccinated today.* The tick stays inside the task (page 5, rule 5).
- *A key "Start at A01".* The owner took it away as too full. The rows by lane name every place, not one.

## Still open after this round

- **D03, D24, D25:** long pens are pressed on the map. This needs the owner.
- "Finished" at a birth whose last piglet came more than three hours ago should offer the time.

## For the owner

- Which repairs cannot wait? We took drinker, feeder, fan and lamp: amber from the next morning.
- A check that nobody did for a whole day is said in amber on Home. Is that right for the return check too?
- Reasons to cull a young pig: too small, hernia, lame, bitten, other. What is missing?
