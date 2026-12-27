# 3. What each view says, and the space it has

For every view: the worker's questions in order, what answers them, what is left for a tap, and what is cut. Then the sum in pixels for 390 x 844, the worst case first. A view is not drawn before its table is filled.

## Rules for every view

1. **After every look away the screen answers three things without memory:** where am I, what is left here, what is next.
2. **Say it once.** The task and what the batch shares stand on the card. A pen says only what makes this pig different. A line that would stand on more than half of the pens moves to the card.
3. **White is to do. Flat is not in this. Green is good. Amber needs somebody.** Colour is never the only sign.
4. **A count always comes with its noun**, and a place is never used as a count. Lists name the pens, one row each. No ranges.
5. **A key must change something** for the pig, the pen or the next person. A "no" needs a reason somebody acts on.
6. **Nothing moves by itself.** Choosing a task, a kind or a filter changes only what the map shows. The map moves when the worker drags, steps, or picks a place in a list.
7. **The keys keep their place.** The card is built from the bottom: the walk keys, then the answers, then the words, then the tags. More tags never push a key.
8. **Text a worker acts on is 16 px or more, the pig's number 18 px or more.** Quiet text is 13 px. Three sizes in a card, not more.
9. **A word beside every icon** except back, close, search and plus.

## View 1. Room, nothing chosen

| Order | Question | Answer | Level |
|---|---|---|---|
| 1 | Where am I? | Room name, top left | 1 |
| 2 | What do I have to do here? | One row per production task: name with its round, what is left. One chip per kind of daily work with a number | 1 |
| 3 | Where? | The marks on the map, numbers at the edge for what is out of sight | 1 |
| 4 | Which batch, which day? | Second line of the task row | 2 |
| 5 | Am I through? | "Nothing left to do", then Finish becomes the big key | 2 |

Cut: number of pigs in the room, number of batches, places in the chips, how many are done, "Room walk" as a title.

Space at 844: phone bar 44, header 48, map, tools 56, card. Card = 10 + 40 head + 52 per task + 52 chips + 28 for the home bar = 234 with two tasks, 286 with three. The map keeps 462 or 410, eight rows of stalls. More than three tasks: the list scrolls inside 156. At 640 with two tasks the map keeps 258, four and a half rows.

## View 2. One kind of daily work

| Order | Question | Answer |
|---|---|---|
| 1 | How many, and which? | Rows in walking order: pen, what it is, who |
| 2 | Which is nearest? | The list starts at the part of the room on the screen |
| 3 | What do I need to bring? | Treat: grouped by medicine, "Amoxicillin 10 mL, 3 pigs" |

The chips stay where they were, so the next kind is one tap away. The list shows four rows and scrolls. A tap on a row goes to the pen. Closing the pen returns to the list at the same row.

## View 3. A pig in the room walk

| Order | Question | Answer | Level |
|---|---|---|---|
| 1 | Is it her? | Tag 20 px between the arrows, pen beside it | 1 |
| 2 | Is something wrong with her, or here? | Tags by name and day: "Lame · day 2", "Amoxicillin due", "Drinker broken". What needs an act first | 1 |
| 3 | What is she? | "Weaned 4 days" | 1 |
| 4 | What is due for her? | Her production task as a key. Nothing due: the next one in grey, with when | 1 |
| 5 | Batch, parity | One quiet line | 2 |
| 6 | Everything else | Her record | tap |

Usual case: one task, no tag. Worst case: seven tags; they scroll sideways and the first is the most urgent. Space: tags 44, words 50, task 56, walk keys 56, gaps 24, home bar 28 = 258. Without tags 214. The limit is 40% of the screen: 338, 296 and 256.

Cut: medicine history, who reported it, dates, the words "Nothing to do".

## View 4. A pig in a task

| Order | Question | Answer |
|---|---|---|
| 1 | Is it her? | Tag and pen between the arrows |
| 2 | What do I answer? | The answer keys, always in the same place |
| 3 | Is she special? | One line: "Expected today", "Signs yesterday", "2 days late" |
| 4 | What did I just record, what comes next? | The result, its time, Undo, and one next key |
| 5 | Anything else with her? | The tags, above, by name |

## View 5. Inside a group pen

| Order | Question | Answer |
|---|---|---|
| 1 | Which pen, stalls or loose? | Pen name and the two tabs, in the header. The tab number is what waits there |
| 2 | Who needs something? | Pigs with something of their own first, two across, with words |
| 3 | Which one is in front of me? | Search and scan stay above the card. The rest four across, last four digits |
| 4 | What do the others share? | One line above them, once |

Space for 50 loose pigs: 390 - 32 = 358 wide. Four across with 8 between = 83 x 48 each. 4 with something of their own = 2 rows of 60. 46 others = 12 rows of 56 = 672. The window is about 480, so 1.6 screens. The last row in sight is always cut in half, so it is plain that there is more.

## View 6. Finish

Finish the round of a search task: named with its round.

1. Did I miss one? Expected today and not marked, by pen, each opens on a tap. If there are none, this part is not there.
2. What did I find? "3 in heat, 1 signs".
3. What will be saved for the rest? "The other 14 are saved as no heat seen."

Finish the visit: what stays open, in one list, and the key. Nothing to tick.

## Map

- **One scale per room, true along the aisle.** That is the way the worker walks, so what lies opposite is really opposite. A stall is 52 px. Rooms with only large pens are drawn smaller as a whole. The depth of the lanes shares the width that is left. **A**
- **A pen face holds one line, sometimes two:** tag, pen code, up to two marks, then "+2". The second line is her status in the walk, and only her difference in a task.
- **The map ends where the room ends.** The last pen or the door can be pulled up to the top of the card, no further.
- **A wide view shows the whole room as a plan:** pens, aisles, doors, and where something waits. No pig numbers. A tap goes closer.

## Numbers behind the sizes

Phones are held at about 37 cm. 13 px is just readable there, 16 px is safe, 20 px can be read at a glance. A bare thumb needs about 58 px, a walking one 60 to 88 (`../research/03-field-apps.md`, section 6). Our floors are lower: 48 for a target, 56 for a main key. So the keys used on every pig (arrows, answers) get the full width between them, and the map is for pointing, not for working down the lane.

## Hard limits (from `../research/07-screen-space.md`, set by 320 x 640)

| View | Limit |
|---|---|
| Header with the phone's bar | 92 high. Room name 15 letters |
| Map left in sight | at least 171, that is her row and one on each side |
| Pen face, second line | 13 letters, never more than 15 |
| Loose pig, second line | 11 letters |
| Stall inside a pen, second line | 6 letters, or none |
| Open card | 40% of the screen. One headline of 25 letters, one line of 33, one row of keys, 2 answers. A third answer has at most 7 letters |
| Row | title 22 letters, line 27 |
| Finish sheet | 70% of the screen, 5 rows, then the rest behind a scroll that shows half a row |
| Under the last key | 28, for the home bar |

At 320 x 640 the quiet line (batch, parity) goes first. The words that tell her apart never go.

## What the numbers on frequency change (`../research/02-what-piles-up.md`)

- **"Only one of these" is the wrong picture.** In a 200-sow room two or more faults are open on 9 to 34 days of 100, and two or more pigs to look at on 70. A line that names one place is wrong most weeks. So the walk shows kinds with numbers, and the places come in a list.
- **What piles up depends on the housing.** Stalls: scattered. Pens of 30: three or more in one pen on 46 of 100 days. One large pen: everything in one place. So the edge counts and the list matter in stalls, and the order inside the pen matters in pens.
- **98 of 100 pigs have nothing today.** The plain pig is the normal screen, not the empty one.
- **An own feed amount is a setting, not a job.** 38 to 44 of 100 sows have one where a farm feeds by condition. It gets no mark and no place in a count. It shows only in the feed job itself.
- **One cause can make 43 rows.** A stopped feeding station is one job for the pen, not one per pig. A fault can belong to a pen, a row or the whole room.
- **A feed step comes in pieces.** A batch of 36 stands in five pieces of the lane. A range of pens is never right.
- **A quarter of days have nothing at all** where people log little. "Nothing left to do" is a normal screen.
