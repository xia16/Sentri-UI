> **Old brief, kept for the record. Do not work from it.** It led to a round the owner has since refused or replaced ([what happened](../README.md)). What holds now: [RULINGS.md](../../RULINGS.md), [REQUIREMENTS.md](../../REQUIREMENTS.md) and the code in `design/h/`. File names in it are those of that day.

# Brief: one visual on the clean header

Sentri is a phone app for workers who walk through a pig barn. They tap a pen, a drawer opens, and its header says what this sow needs from one task. You draw that header for ONE task.

**The base is fixed.** The owner picked the clean header D (`refs/D.png`): task name big at the left, one dark button at the right, facts as a small quiet label over a bold value. Their words about it: "this version is good as a clean version but it also does not have visuals and designs, that's why I asked you to check widgets for references". So keep D as it is and add ONE visual, taken from how good widgets do it.

**What they refused, so do not go there:**
- text only: "there is no design to it, it's just a bunch of text"
- decoration: "you added unnecessary design", "very gimmicky, I don't understand what is going on", "it's designs don't help improve understanding"
- crammed: "way too much information really crammed, if you need to display information then make more space, that is fine"
- a visual that is not about this pig: "what is the purpose of putting a calendar thing here? is that the most important information?"

**What good widgets do** (look at every picture in `refs/`: time.png, days.png, ring.png, line.png, and sketch.png, my own first sketch, which sets the level and the language):
1. One visual, in a form everybody knows from a phone: a line between two times, a row of days, a ring, a few bars, a row of round marks with ticks. Never a form that needs a key to its colours.
2. The facts name the visual. In BitePal "Started" and "Goal" are the ends of the ring; in Lyft the two ends of the line are the two places. No fact is said twice, once in words and once in the picture beside it.
3. One colour (G, a black-green) on a pale empty track (T). Black and gray for words. Amber only for late, as the chip; red (#B3261E) only for overdue animals and deaths.
4. Much empty room. Two sizes of value at most, two weights.
5. The most important fact is the biggest thing after the name. While there is nothing to do, it stands at the right in the button's place ("In 23 h"); when there is something to do, the button stands there.

**Hard rules**
- Draw with `w/kit.cjs` (read it first, it is short): `card(name, right, body, h)`, `key`, `big`, `fact`, `facts`, `chip`, `txt`, `val`, `el`, `abs`. Card 370 wide, body 334 wide. Height 113 to 170, the same height for all states of one version if you can.
- No sentence, no instruction, no explanation of the visual, no legend. A fact is a label and a value, or a value alone. At most three facts besides the name and the button.
- The name of the task never changes with the state. Which mating it is, is a detail below.
- While a task is on, do not say what comes after it, no history of checks.
- Plain words: "Heat expected", "1st mating". Never the words "not yet", "dose" for semen, never a name for a boar. Now is Friday 25 December, 07:10, unless the state says another time. Every number must follow from the state's sample facts; make nothing up.
- Type at least 13 px, contrast at least 4.5, numbers tabular (the kit does it).
- The data of the states is in `info/states.cjs` (task, state id, sample facts, "key" = the one fact). It is right; use it.

**How to work**
1. Look at the pictures. Decide what the ONE thing is that a worker has to see for this task, and which known widget form shows exactly that.
2. Write `w/<file>.cjs` exporting a list of `{ v: '<version name>', n: '<state id>', w: 370, h, m: card(...) }`: THREE versions that differ in the form of the visual, each for all the states you are given.
3. `node try.cjs w/<file>.cjs <scratch>/w-<file>` draws sheets and lists measured faults. Look at the sheet with the Read tool. Compare each card with D and with the real widgets: is it as calm, as finished? Mend and look again, at least twice. Zero faults at the end.
4. Put the version you would show first, and say honestly which ones are weak.
Touch only your own file. Do not start servers, do not publish, do not commit.
