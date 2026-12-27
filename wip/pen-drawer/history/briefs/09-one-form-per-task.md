> **Old brief, kept for the record. Do not work from it.** It led to a round the owner has since refused or replaced ([what happened](../README.md)). What holds now: [RULINGS.md](../../RULINGS.md), [REQUIREMENTS.md](../../REQUIREMENTS.md) and the code in `design/h/`. File names in it are those of that day.

# Real headers, one per task, through all its states

Read in this order: `info/states.cjs` (every state of every task, waiting included, with key fact, further facts, what is hard to see in words and the action; settled; its sample data is the data you draw), this page, `info/INFO.md` (words and facts), then look at the pictures: `<scratch>/refs/claude-widgets.png`, `refs/apps-widgets.png`, `refs/windows.png`, what was refused `<scratch>/canvas23/nine-cards.png`, and the bar to beat `<scratch>/real0/sheet-1.png`, `real1/sheet-1.png`, `real1/sheet-2.png` (code: `real/sketch.cjs`, `real/sketch2.cjs`).

## The owner, 26 December, about the white cards in nine-cards.png

"for all of these why is there no cases for waiting , for example breeding there is a period in between breeding 1st and 2nd ? walk through all the states for each task . then start to actually make real headers not just piling on text onto the screen"

Earlier words that still hold: "U need to use UI's to help users to be able to better understand the data or information but not gimicky things that dont provide any value" · "most of these are really gmmicky" (fans, rings, sun paths, tally strokes, bottles, clocks) · "I like the iOS widgets that are on the iOS homepage" · "each task gets its own widget like look" · "it just looks like a bunch of blocks" (refused) · "I dont like the version where its flat there is not enough visual hierachy" · "way too much information really crammed if you need to display information then make more space that is fine" · about a plain week calendar in the Return card: "is that the most important information ? ... this is a task screen inside a pig context" · "I do not like the fact that that tasks that don't need to be done, it's just a black part".

## The idea of this round

**One instrument per task.** Not a new card per state: one picture that belongs to the task and carries the sow through all its states. Waiting, due, late, begun, done are positions in that picture. A worker who has seen it due can read it while it waits. So the wait between two matings is not an empty card; it is the space between two matings, and it shrinks.

First ask what the instrument measures: the time between two matings, her possible days, the rhythm of the counts, the days each job is allowed, how many of how many. If a task has no such relation in a state, use a strong plain form (a large value in a well built composition), never an invented graph.

**Four looks, the same in every task** (from the sketch; make them better, do not make others): act on it now (dark), still to come (outline or track), done (pale), late (amber #FEDE82, dark ink). Nobody should have to learn them twice.

## What makes it a real header and not text in a box

- It is composed: one dominant form and one dominant word, then little. Squint: you see a shape, not lines.
- The form carries data. Position, length and size are values from the state's data. Cover it: something is lost.
- The words sit in or at the form, never in a list beside it.
- It uses its surface. A value of 20 px in the corner of an empty white card is what was refused.
- It is not a stack of equal boxes. If every task ends as two rounded blocks with a word in each, you have made the refused "bunch of blocks". A block must earn itself by being a thing: a mating, a check, a job, a group of piglets.
- Nothing that is no button looks like one. The one button is top right, dark, with its word. A dark form in the card must look like a surface, not like a second button: size, corner, place, no centred single verb.
- It looks well made at arm's length in a barn: thick forms, few, exact alignment, generous air.

## Fixed

- 370 wide. Name of the task top left, 20 to 24 px bold, left edge 22. Button top right, 42 high, or nothing when nothing can be done. Everything else is yours. Height 124 to 210; aim for 166; a task keeps ONE height in all its states unless there is a reason, so the drawer does not jump.
- White card when something can be done; a pale card (#EEF1EF or your better one) without shadow when she waits. Never black, never sunk.
- Colours: black-green #26302C, its paler greens and greys, white, ink #262A2B, quiet #56595A, amber #FEDE82 for late. White words on dark, dark words on light, never black on green. No red, no new hue. Farrowing is never coloured by minutes.
- Font Plus Jakarta Sans. Words 13 px at least, words to act on 15 at least. Tabular numbers.
- Words as in states.cjs, shorter where the instrument already says a part of it. No instructions, no questions, no "not yet", no "Morning check 3 of 14", no stages of production, no boar, no picture of the topic (moon, bottle, clock, pig), no picture of a number (12 dots for 12 piglets).
- Said once. The pen on the map right above says number and state ("Bred 20 d", "Litter 3 d"); the card does not repeat it.
- Today is Friday 25 December 2026, 07:10. Samples agree with each other.

## How to work

1. For each of your tasks write one sentence: this instrument measures ... . Then name the state it is worst at.
2. Draw two or three instruments per task that differ in what they measure or how, each through at least these states: the longest wait, the last hours of a wait, due, late, begun or in between, something found, done. No version that only works for the best state.
3. `node try.cjs real/<your file>.cjs <scratch>/real/<your name>/r1` in the folder `steps/`; look at every sheet with Read; mend; at least four rounds. After each round answer for yourself: is it still words in boxes? what is seen first? does the wait look like the same thing as the due state? does anything look like a button or a slider?
4. Kill to ONE instrument per task and draw ALL its states from states.cjs with it, `n` = the id there, in the order she lives through them, extremes included (long semen number, 0 piglets, 1 piglet, 18 piglets, 1 h, 23 h, 52 days).

Use `real/kit.cjs` for frame, name, button, colours and type (`header`, `abs`, `text`, `right`, `mid`, `put`, `X`). If something is missing there, write it in your own file.

Your file exports rows `[{ v: 'Breeding', n: '<state id>', w: 410, h: H + 40, m: html }, …]` (one row `v` per task, states in the order of life; put(…) in the sketch shows the form) and `module.exports.WHY = { Breeding: 'one sentence what it measures, one what was killed and why' }`. Small named drawing functions, shared ones on top.

Write only your own file in `real/` and your OUT folder. No git, no canvas, no servers, no other agents.


## Decided after the first look at all states together (26 Dec, 05:42). This is binding and wins over everything above.

1. **To the edge.** Every form runs to the edge of the card: from its left edge, from its right edge, or down to its lower edge, as in Breeding, Heat, Weaning. No slab that lies inside the card with a white margin around it (Pregnancy and Farrowing before the first piglet do this now; change it). The text keeps its left edge at 22.
2. **The end of a task is the first state of the next one.** These six are not drawn a second time, `real/all.cjs` takes the drawing of the next task: Breeding `done` = Return `before`; Return `over` = Pregnancy `before`; Return `returned` = Breeding `first`; Farrowing `finished` = Sow check `before`; Piglet processing `done` = Weaning `before`; Weaning `done` = Heat `before`. Leave them out of your file. Pregnancy `pregnant` stays in the form of Farrowing `weeks`. Pregnancy `not` is a Heat header: the form of Heat `any` in its waiting look.
3. **The states have changed.** Read `info/states.cjs` again. A missed round is no state any more (known per room, never per sow). "No heat this morning" is "No heat seen" and only in Heat. Heat `last` says "Expected 2 days ago", there is no last day in Heat. Pregnancy `unclear` has no last day. Piglet processing `two` shows only the two open jobs, never those of tomorrow; the waiting states do show what comes. Heat `before` is now a sow weaned today. New: Weaning `left`.
4. **Overdue is not late.** Late is our work: amber (`X.late`). Overdue is the sow past her farrowing day: `X.over`, a deep red with white words. Only in Farrowing `overdue` and `inducedLate`.
5. **No tones without a meaning.** Steps of tone inside one slab (one tone per day) are not understood. One slab, one tone; if days must be told apart, a thin line and a word.
6. **No word lies across the border of two tones.** Move the word or the border's label, never the border.
7. **A dark slab that holds only two words** (Pregnancy `due`, Breeding `first`) is the plainest state and may stay so, as long as it is the same slab that shrinks, moves or fills in the states before and after.
