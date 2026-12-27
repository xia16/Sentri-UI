# 5. What the challenge changed

On 22 December three readers went through pages 1 to 4 before anything was drawn: a farm worker's whole day, every state over time, and every ruling of the owner. They found 42 holes. This page holds the decisions. Where it differs from pages 2 to 4, **this page wins**. **A** is an assumption for the owner.

## Rules that changed

1. **What she is, is always on her pen in the walk**, also when all are the same ("Weaned 4 d"). Saying it once applies only to what is to do. (Owner, 20 and 22 December.)
2. **In a task the action stands once, as the card's headline** ("Check heat"). A pen that is due shows only the task's small sign and what makes this sow different.
3. **Search tasks say what was found, never what is left.** "3 in heat, 1 signs". Only one-answer tasks and series count down.
4. **"Nothing left now" always says what comes back today:** "Next: 2nd mating 14:30". Home says it too.
5. **Late is white with an amber edge, because it is still to do.** Amber fill is an answer that needs somebody. Fills and ticks of a task show only inside that task.
6. **A circle can be ticked, an arrow goes somewhere.** Every row has one of the two on its right. A tap on the row itself opens the whole story.
7. **Only the newest record of a pig can be undone.** Finish can be undone too: "Open again".

## Views that were missing

**A task is open, no pig in hand.** Head: task with its round, Finish. Then "Go on at B12", the last pen this worker had open in it. Then rows: in breeding what is late, due, then what waits with its time; in a search task whom to look at again (signs last round, overdue, expected today). Breeding also says what to bring: "3 x JY001, 1 x JY003".

**She is not in this task.** "Not in this heat check", then what is next for her. The answer keys are not there, their place stays empty, so nothing jumps.

**An empty stall.** Its name, its own faults, "Empty". Stepping never skips it.

**A pen's own things.** A broken gate stands in one line above both tabs.

**One open thing** (a dose, a fault, a condition). A sheet over the card with one main key. It closes by itself on the same pig and task. A dose that could not be given asks for a reason.

**Record.** With a pig open: This pig, then This pen; what fits only some pigs stands in its own group. With nothing open: first what, then which pigs.

## The walk keys

| Where | The two keys |
|---|---|
| Along the aisle | the place before and after on this side, also when empty or not in the task. Arrows down and up |
| Last place of a lane | the first place on the other side of the aisle |
| Stall inside a pen | the stall before and after. Arrows left and right |
| Loose pig | no stepping from tag to tag. "All loose" goes back to the list, and scan is beside it |

## Close, back, finish

| Key | Leads to |
|---|---|
| Close | one level up: pig, then pen, then task, then the room walk |
| Arrow at the top left | Home, always. Not shown inside a group pen |
| Start breeding | the breeding task on the same sow. After the mating the next key is "Back to heat check" |
| Finish | always in the head of the card. When nothing is left now it is the large key |
| Finish a round when nothing else is left | two keys: finish the round, or finish the round and leave the room |

## States that were missing in `time.tsv`

They are added there: a dose that is late, not given, or given by somebody else; a course that is running with nothing due; second mating missed after 48 hours **A**; in heat since yesterday and not bred; a morning round nobody finished; a mark after Finish; a recheck day; a litter whose jobs come one after the other (iron and tails on day 2, castration on day 4 **A**); a feed step done in part; a sow who died or moved.

## Not solved yet, planned for the rounds

Related boars, and a reason when a dose is swapped. (Pigs without a number and two workers in one room were solved in rounds 2 and 3, see page 6 and the spec.)

## Changed in rounds 1 to 5

What the rounds changed in this page and in pages 2 to 4. Where a line here differs from the text above, this list wins. The faults behind each change are in `rounds/`.

1. **Every pig has her line in a task too**, also when most others say the same. "Expected today" stands on each sow. (Owner, 20 December. Replaces "a pen shows only what makes this sow different".)
2. **A stall never shows that somebody looked.** Only a result shows. Who looked, and when, is on her card.
3. **Finish never stands on a walk key.** It is in the head of the card and in the list. At the last place the right key leads to the next lane.
4. **After Finish the task closes** and the room says what was found.
5. **There are three ends:** the round, the visit to the room, and the whole check of a batch. The last one is in the overview behind the headline, with bars for each day.
6. **A task opens with one row for each lane** that says where its work is. No list names one place as if it were the only one.
7. **First the action, then the pigs.** The walk has no key to select.
8. **Record stands in the place of the card,** without a shade, at most half a screen high. It never covers the pig it is about.
9. **The card of a task or a kind can be made small.** Then it is one line with its sign, its name and where it stands, and the map gets about three more rows of stalls. The room card can be made small too.
10. **Work that nobody did gets loud:** a round not walked for a day, a sow two days overdue, a broken drinker from the next day, a missed dose.
11. **A birth has two facts:** the last piglet and the last look. They have separate clocks.
12. **Some of a pen is a thing of its own:** a paint, an age group, the pigs left out, the one that is missing, the one whose tag cannot be read.
13. **Stalls are 64 px high** (52 px on the smallest phone), pens are lifted from the floor without a line, and a batch is a small dark tag.
14. **Two fingers open and close the plan of the whole room.** Its tasks are keys that only colour the plan, and each stretch of stalls carries the sign of its work once, on a thin line.
15. **An ended heat check is over in every view.** Sows weaned later start their own.
16. **There is one answer to "is it late?"** Home, the room card, the list behind the name and Finish all ask the same function.
17. **The phone does not answer for her.** A number starts as a grey guess and must be touched.
18. **Picking goes into the pen.** Only pigs without numbers are taken as a whole pen.
19. **A tick means: nothing is open here.** Otherwise the pen shows the small sign of what was recorded.
20. **The walk has an end, and says so.**
21. **Only the very next place counts as a step.** Any other tap on the map is a look. A walk that stopped is taken up at the place where it stopped, and Finish says where that is.
22. **A form keeps only what it shows.** An answer that disappears because another one changed is dropped.
23. **What ended can be opened again,** and a sow who shows signs after the end comes back into the check.
24. **The pen in hand stays in hand,** on the plan and after ✕. It does not move, and it stays in sight with a ring.
25. **A line that is too long loses its last part,** never the late part, and never ends in dots.
26. **A pen with stalls is walked when she came to the last pig in it that is asked for,** or went on to the next pen. Opening the pen is not enough.
27. **A sow with signs is never ended with the batch.** She stays until she is in heat or somebody ends the check once more without signs.
28. **A list that is cut says how many are missing.** If something late is among them, the count is amber.
