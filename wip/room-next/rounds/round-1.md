# Round 1: the new version, walked for the first time

22 December 2026. Four readers walked `out/round-1.html` for a whole farm day with real taps: a worker in the stalls, a worker in the pens, a reader who holds every ruling of the owner beside the picture, and one who measures parts and space. A fifth opened every fault again. 41 faults: 15 block the work, 23 slow it down, 2 are small, 1 is taste. The full list is in `round-1.tsv`.

## What went wrong, and what it does to the work

| Deeper reason | What it does to the work | Examples |
|---|---|---|
| **A record was saved, but nobody wrote down what it changes and until when.** Each view read "now" in its own way. | The next person acts on a wrong record, or does not go in. | Home said a room was finished while 14 matings waited. A dose the vet had stopped came back the next morning as late. One heat of a gilt was counted as three, and she would have been bred six weeks too early. |
| **The parts were made for one sow with a number in one stall.** Every other case borrowed her screen. | Whole pens are recorded wrong. | One dead piglet emptied a pen of 26. A pen turned amber for one pig. An unknown tag left the keys of the last sow open. |
| **The place of the worker was not one thing.** Task, map and pen each started again from nothing. | She loses the pig in hand, looks at the phone and searches. | After a mating the arrow left the heat check. A scan carried her to another room. At the end of a lane the same key led back. |
| **Rules that were already decided were not built, and nothing failed because of it.** | The owner meets the same points again. | Feed was confirmed with one tap. Only the newest record may be undone, but the heat could be undone under a mating. |
| **Space was added up on paper, not measured in the page with the worst pig.** | What matters most is what gets covered. | The vet's order and the main task of the sickest sow were below the edge. |
| **Words were put together by the code, and nobody read them as a sentence.** | She stops trusting the lines, also the good ones. | "1 1st heat". "All pregnant 85 d" on a pen with 130 pigs to vaccinate. |

## What was changed

Rules, not single screens. Each has a check now (`states.mjs`, `taps.cjs`).

1. **The log decides where a pig stands and how many there are.** A move takes her doses, her conditions and her story along, and Undo brings everything back. A death in a pen without numbers asks how many.
2. **The reason decides what happens to a dose.** Vet said stop: it ends. Better already: asked again tomorrow. Not caught, or no medicine: it stays open today and says so. "Medicine is out" also asks somebody to get it.
3. **A heat is counted once.** After it she leaves the check until about day 18. A sow found empty starts her heat check tomorrow, without the old date.
4. **A birth says how long ago the last piglet came.** After 45 minutes it is amber, on the pen, in the room and on Home. A piglet can be taken back, and a dead one has a key.
5. **What most sows share is decided once per round** and stays the same after each answer. Amber is for signs and for sows two days or more behind the rest.
6. **A pen says a number and a noun:** "3 pregnant, 1 not pregnant". Its card names what is due in it, late first.
7. **Breeding from the heat check is a step aside.** The next arrow walks on in the heat check. Only the newest record can be undone.
8. **Right is on, left is back,** in every lane. The arrow in the key turns with the way.
9. **A scan never leaves the place.** "9480 belongs in A03, Gestation 3" opens over the card, with "She is here now".
10. **Home shows what is open, late first.** Finish leaves only a quiet "You 07:10".
11. **In the walk white means something is due, flat means nothing now.** A sign stands only where a pen has to be found.
12. **A note is words under the headline,** never the fourth row. A fault of the whole room stands on top of the room card.
13. **Several at once works in the stalls:** first the action, then tap the pigs, then the form once.
14. **Feed is read before it is confirmed,** and pens that get another amount say so.

## Decided against a reader

- *Treat, Watch and Move of a part of a pen without numbers:* only Dead asks how many for now. A part of a pen that moves needs a new pen, and that belongs with the pigs without numbers (round 4).
- *One height for every card:* the keys at the bottom already never move. A fixed height would cost a row of stalls on every sow for the few that have a note.
- *Arrows in the aisle say two things:* they now say what is true, up the left side and down the right.

## Carried to the next rounds

- **R1-14, asked for twice by the owner:** an opened pen is still a room of its own. It has its wall, its gate and a strip of the aisle, but a drag does not lead to the next pen.
- **Rules without a check.** Every line of `decided.tsv`, `time.tsv` and page 5 gets a route and a test.
- **Two workers in one room,** pigs without numbers, painted gilts, feed done in part.

## For the owner

- 45 minutes without a piglet, 5 days for one heat, 48 hours for a missed second mating: are these the numbers of the farm?
- Who may end a course of medicine? We assume only the vet.
- Are the lanes walked up one side and down the other?
