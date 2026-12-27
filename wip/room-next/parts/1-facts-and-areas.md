# Facts and areas

23 December 2026. First written before any drawing, after the owner's verdict "20/100, you just piled on information". Corrected to what was built and checked afterwards. Nothing here is approved.

Every case is on the board, drawn by the app itself: `parts/index.html`. To draw and check it again: `node build.mjs dev`, `node parts/capture.cjs`, `node parts/build.mjs`.

## Kinds of facts

Everything the phone knows about a pig or a pen is one of seven kinds. Each kind has one place in each part.

| Kind | What it is | Examples |
|---|---|---|
| **Place** | Where | A13, stall 4 |
| **Who** | Which animal | 1728, blue paint, no tag |
| **Stage** | What she is. Counted in days. True until something happens to her | Weaned 5 d, Bred 1 d |
| **Production** | What the plan wants from her | 2nd mating 09:10, Expected today |
| **Daily** | What is wrong or wanted today | Lame, Amoxicillin, Drinker, Feed 2.4 kg |
| **Record** | What was. Nobody acts on it at the pen | Batch, parity, who reported it |
| **Progress** | How far the round is | 20 expected today |

## Rules

1. **One area, one kind of fact.** An area with nothing to say is left out. Nothing else moves in.
2. **What does not fit goes one tap deeper**, never into another area.
3. **The map says where. The drawer says what.** The drawer lists no places the map can show.
4. **The second line of a pen belongs to the view that is on.** Room map: her stage and nothing else. Task: the sign of the task and what it wants to know. Daily work: the sign of that work and the item.
5. **One fact, one form**, in every view and at every width.
6. **Every kind of daily work looks the same.** Repairs have no colour of their own.
7. **Late and overdue are two things.** Late is our work: "3 d late", amber edge. Overdue is the sow past her date: "2 d overdue", amber words, no edge. Nobody did anything wrong.
8. **The edge says what she does with the pen, the surface says what is known.** Black edge: in the drawer. Green edge: picked. They never mix.
9. **One answer, one colour.** The pen on the map and the result in the drawer have exactly the same green or amber.
10. **One order everywhere.** The signs on a pen, the tags in the drawer and the rows of the sheet follow each other in the same order. Exception, ruled by the owner on D05: on the card of one sow her own problem stands first.
11. **Numbers stand under numbers** in a pen with many pigs, also when only some lines have a sign.
12. **Free words are cut between words**, and do not end on a word that waits for the next one. The whole text is one tap away.
13. **A sign without a word is not understood.** Every key says what it does, or what is with the things it counts: "Turn map", "Whole room", "+ Record", "38 pens", "Next pen B03", "Leave pen". A second, small line on a key says what happens to the rest: "Finish check, rest: no heat", "Finish visit, open work stays", "Pick several, all in one go". Beside the question of a check stands "Nothing seen? Just go on". The same words on the key to the next pen were read as "nothing was seen in the next pen".
14. **A number stands with the thing it counts**: "50 pigs", not "50". A part stands after the whole and says so: "7 pregnant, 3 bred", then "8 in stalls, 2 loose". Both halves are said: "2 of them loose" alone was read as two of the last group, or as two pigs that got out.
15. **An arrow in one place means one thing.** On a row or a key it opens something. On the map it says where. The walking lanes carry none. A row that names a trouble ("Lame, 1 pig, day 3") only says how many: it has no arrow and leads nowhere, also when it is one pig. The map shows where. A row of a feed change has "Record ›" and opens that change with its keys. A key "Show on map" stood on these rows through eight readings and was never understood.
16. **A number on a key counts what the reader sees, or it is not there.** "2 tasks stay open" stood beside five open things and was read as a mistake. The key now says "Finish visit, open work stays", without a number. For a few hours it said only "Finish visit", and new readers were afraid to tap it with work still open.
17. **Expected is about the pig, late is about our work.** "Overdue" beside a task was read as a check that was missed. The drawer of the sow says "Expected 2 days ago"; the row of the check in the room says only how many pigs.
18. **A sheet that goes on says so.** A label with nothing under it was read as a fault. The line above the keys then says "More below".
19. **The black map keys speak like the drawer.** Without a task they show the same signs with the same count. With a task they count pens. A late pen is named, and nothing else stands on that key: five lines on one key were piling up again.
20. **Every count can be found on the screen.** "Fix 2" with one spanner on the map was read as a mistake. The second repair was the fan of the whole room. It has no pen, so it now stands on the floor beside the door.
21. **An empty place in a row of numbers is a question.** Zero is written as 0.
22. **One thing has one name in every view.** A birth that has stopped was "1 needs a look" in the list of rooms, "1 birth to look at" in the drawer and "slow birth" on the map. It is "1 slow birth" everywhere.
23. **A sign stands beside what it is about.** In a pen with many pigs the number in front of a line says for how many pigs the line is true.
24. **A key names what it goes to, an X says what it closes.** A value that is already filled in says where it comes from.

## How much stands on a view

Written on 24 December 2026, after the owner asked to be careful with information density, on the picture of the heat check with B09 open. The earlier repairs had answered every doubt of a reader with one more word. That made each word clear and the view full.

25. **A repair takes something away or puts it in order.** It adds a word only when nothing else works.
26. **A key says one thing.** What follows from it is said after the tap, with Undo. A small second line stands only where readers did not dare to tap without it, or did not know what the tap does.
27. **What all of them share is said once**, in the head of the list or of the sheet, not on every row or key.
28. **A fact stands in one place per view.** If the pen on the map says it, the drawer does not say it again, except for the pig that is in the hand.
29. **Black is the work that is on.** Signs of other work stay in their place in grey. They are not hidden: hiding costs a tap and the thought that something is missing.
30. **How many is said in the room, not in the list of rooms.**
31. **No sentences that explain the app.**
32. **A date stands there only when it changes what somebody does**: a dose is good until tomorrow, not until the end of the week.
33. **The room gained by leaving words out goes into size**, first the answer keys and the walking keys, then the second line of a pen (14 instead of 13). 15 was tried: it silently cut "2nd since 08:20" to "2nd since". `scan/lost.mjs` now finds every line that loses a time or a number.

### Limits

No study gives a best number of items for a phone screen, and the standards do not agree on one. These limits are our own: they stand just above the fullest view after the cut, so that later repairs cannot add up unseen. `node parts/scan/density.mjs out.json` counts, `node parts/scan/limits.mjs out.json` compares. A piece is one run of text or one sign.

| Where | Limit | Fullest before | Fullest now | Usual before | Usual now |
|---|---|---|---|---|---|
| One pen | who, where, one line, at most 3 signs | the same | the same | | |
| Drawer of a pig or pen | 23 pieces, 31 words | 27 pieces, 38 words | 23 pieces, 31 words | 27 words | 22 words |
| Drawer of the room or a task | 30 pieces, 44 words | 29 pieces, 44 words | 29 pieces, 40 words | 29 words | 28 words |
| Sheet | 45 pieces, 60 words | 54 pieces, 115 words | 43 pieces, 57 words | 34 words | 34 words |
| Head | 12 words | 12 words | 12 words | | |
| Share of the screen that is filled | 26% | 26.8% | 25.1% | 20.0% | 20.0% |

"Usual" is the middle view. The drawer of one pig became clearly lighter. The drawer of the room hardly did: its fullest view, the feed change in Gestation 1, needs both reasons.

Before the cut 36 views were over a limit, after it none. Then new readers read the shorter version, and it was understood less well: 74 of 98 views were clear before the cut, 62 and 65 after it. Comparing the same places over six readings showed why: nearly every wording that failed had been changed since a reading in which it had no problem. So the proven words came back: "All 37 by day" on the heat check, "Details" before an arrow, "Part done, say what is left", "Pick several, all in one go", "open work stays", "pens" on the black key, the ticked dose in the list of doses. Three limits went up a little for them. Words that only commented stayed out.

Two rules follow from it. Before a wording is changed, look at how the same place did in earlier readings; a place that was clear keeps its words. And a key that is misread in five readings is a wrong idea, not a wrong word: take it away.

### What the research says

Six searches and two checks of what they found, 24 December 2026. It is direction, not proof: nobody tested gloves, poor light, a second language or pigs in stalls.

- **No best number.** Official ceilings for the filled share of a screen run from 25 to 60 percent and count different things. 12 to 16 stalls are not too many by themselves: 24 cells with one plain sign each were searched in under two seconds (Lim and Feria 2012).
- **Number and order both count.** On a desk screen 40 against 119 icons took 4.7 against 9.9 seconds, good against poor grouping 6.1 against 8.4 (Moacdieh and Sarter 2017).
- **What must stand out matters more than how much there is.** On real sea charts a target that stood out nearly cancelled the clutter (Beck 2010, abstract). So: one strong sign per pen that needs work, the rest quiet.
- **Grey out, do not hide.** On battlefield maps, bringing a hidden layer back cost more time than the emptier map saved (Yeh and Wickens 2001, abstract). What is unknown or urgent is never greyed.
- **State, question and answers stay together in one view.** Nurses found values faster on the fuller screen than by paging between screens (Staggers, in a later review).
- **Large answer keys.** Walking, targets of 9.5 mm (about 60) were the best of three sizes for a bare thumb (Schildbach and Rukzio 2010). Ours are 56, the size the owner ruled.

The real limit has to come from the barn: time and errors for "find the next pen that needs work" and "answer for this pig", with gloves, walking, this version against a fuller one.

## The pen

| Area | Takes |
|---|---|
| Who, top left | last four digits; in a pen with many pigs the pen |
| Daily signs, before the place | up to 3 (2 on the smallest phone), then +n. Dark: to do. Outlined: to know |
| Place, top right | the pen |
| Second line | by rule 4. With many pigs each line starts with a number |

| Surface | Means |
|---|---|
| White | work for the view that is on |
| Flat | nothing here now |
| Green | recorded, good |
| Amber | recorded, somebody has to do something about it |
| Amber edge | our work is late. On the room map only for a missed dose and a birth that stands still |
| Blue | a birth is going on, only in the farrowing view |

## The drawer

The same four areas for a pig, a pen, the room, a task and a kind of work.

| Area | Takes |
|---|---|
| 1 How it is | stage as the headline, batch, one quiet line, at most one key at the right end |
| 2 What else is open | one row of tags that slides sideways: sign and name |
| 3 The work | one of four: rows that open something; a question with its keys; a result; the next planned task in grey |
| 4 The way on | the pen before, who is in hand, the pen after |

The drawer stays white. Only the result is coloured, as one card inside it, with Undo and the next step on it. The owner, 20 December: "the card shouldn't take over the entire drawer, it should just be inside the body of it".

The row of the task that is on is marked and does nothing on a tap. The X ends a task.

## The sheet

| Area | Takes |
|---|---|
| 1 What and who | the job, and below it pig and pen when it is not clear from the map |
| 2 Facts or choices | label and value, at most five |
| 3 Things to open or to compare | rows. The pen stands in front. A pen with its own feed amount stands here, not among the facts |
| 4 Keys | fill the last row |

Finish opens a sheet only when it writes something for pigs that have no mark. Finish of a visit writes only that somebody was here: a message with Undo.

## Axes

Each case is drawn in three views (room map, its task, its daily work) and on three phones (390, 360, 320).

| Axis | Values |
|---|---|
| What stands there | sow, gilt, boar, litter, pen without tags, empty stall |
| Stage | every step from weaned to farrowed |
| View that is on | room map, her task, another task, a kind of daily work, plan |
| Relation to that task | due, late, over her date, waiting, done, not in it |
| Daily items | none to six, in any mix, some of them just closed |
| Pigs in the pen | 1, 2 to 10, 50, 130 |
| State in the hand | at rest, in the drawer, picked, just answered |
| Who recorded it | me, somebody else, both in the room |
| Time | morning, afternoon, next day, round not finished |
| Place | in sight, out of sight, room turned round, seen from far away |
| Signal | on, off |
| Words | short, long, without a break |

Added in the second pass, after reading the parts next to each other: words that lie on each other, letters that lose their tail, two shades in one card, another colour on the pen than in the drawer, another order in the sheet than in the tags, the same fact twice in a sheet, a sign hidden behind a number although it would fit.

`parts/capture.cjs` checks all of this for every case, view and phone.

## Prices accepted

1. Giving a dose takes one tap more than in round 5. The list of pigs left the drawer, the map leads to her.
2. The second mating of a late sow has one tap more outside the reach of the thumb, for the same reason.
3. A birth that stands still is one tap further away. The amber key on the map names her pen.

## Not settled

1. Amber edge on the room map only for a missed dose and a birth that stands still. Both looks are on the board under "To decide".
2. The task sign stands on every pen that is due, not only once at the top. Both looks are on the board under "To decide".
3. Finish room asks nothing. It says what is still open and offers Undo.
4. A stopped fan is counted under Fix like every other repair. It has no card on Home and no sign beside the name of the room. On the map it stands beside the door.
5. Long pens are not to scale (D03, D24, D25).
6. What comes after the heat check has ended for a sow that was never in heat.
7. Whether the check after birth is a task on this phone.
