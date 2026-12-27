> **Old brief, kept for the record. Do not work from it.** It led to a round the owner has since refused or replaced ([what happened](../README.md)). What holds now: [RULINGS.md](../../RULINGS.md), [REQUIREMENTS.md](../../REQUIREMENTS.md) and the code in `design/h/`. File names in it are those of that day.

# Brief: the header of the pen drawer as a widget

Sentri is a phone app for people who work on a pig farm. They walk from pen to pen, often with dirty gloves, and tap a pen on the map.
A drawer opens at the bottom: on top the pig's **production task** (the header, what you design), below it small daily tasks, at the bottom the keys to the next pen.
The person reads the header in about two seconds, taps the button and walks on. They do this 50 to 200 times a day.

## What the owner said (their words count more than any idea of ours)

- "I actually like this version, where it's sort of like a clean widget, because some tasks have more information, some tasks have less. … it all needs to fit within the header like a widget, and each task gets its own widget like look."
- "I want the headers to be well designed, and I want the subagents to go and explore different options and possibilities, taking inspiration from iOS widgets, from other apps that have beautifully designed widgets. … see how we can make this part look clean and nice, very structured, and very intuitive for users to look at, while maintaining the same structure … so that the users know where to identify, for example, the task name and the common information, while we have a section where we have some more uncommon information. And that is where you can play around … So the common sections should be the same."
- "Specifically, I like the iOS widgets that are on the iOS homepage."
- **Newest, wins over everything above:** "each agent needs to think about the most important information to show, because screen real estate is limited." · On what is shared: only the name and the action button; below that "it can be based on the case to case basis … it doesn't need to be fixed", it should only "look relatively similar" from task to task. · The title is the name of the task, never a detail of it (Breeding, not 2nd mating; "that is a detailed information that potentially should go at the bottom"). · No black card for a task that is not due.
- **Newest of all**, about a piglet processing card with five labels and a line under them squeezed into the small card: "this is way too much information really crammed if you need to display information then make more space that is fine". So: first cut to what matters; what is left gets air; if it still needs room, the card gets taller.
- Earlier: "clarity is the Number 1 thing, if we present too much information then its like presenting nothing." · "check today … very verbose and redundant" · not flat, a clear visual hierarchy · "it just looks like a bunch of blocks" (no stacks of boxes) · no look of a game · many directions must differ in look, not only in arrangement.

## What is fixed (do not change it, do not draw your own frame)

`widget.cjs` draws the frame: card 370 × 124, name of the task top left, action button top right. When nothing is due the card is pale, without a button, and the word when it comes ("Tomorrow", "16:00", "In 3 days") stands where the button would be: `widget({ t: 'Farrowing', when: 'Tomorrow', wait: true }, own)`.
You fill the **own zone** under the name. Two sizes, like iOS has widget sizes: **326 × 58 px** (the normal one) or, when what matters really needs it, **326 × 100 px** (card 166): `widget({ ...TASKS.piglets, tall: true }, own)`, `card(html, 206)`, `phone(html, { tall: true })`. In the normal size there is room for one hero and two quieter facts, not more. One task uses one size in all its states.
Air is part of the design: at least 10 px between two rows, at least 12 px between two things side by side, 12 px free under the last line, never two rows of labels touching a line of text. The left edge of your zone lines up with the name.
If you are sure that the shared part is wrong for your task, build it as it is and say so in your report.

## First the information, then the look

1. Write down every fact one could show for your task (from the facts you are given and the PRDs).
2. For each one ask: **does it change what the worker does in the next minute at this pen?** If they would do the same without it, it does not belong here. Facts that are only nice to know live on the pig's page, one tap away.
3. Ask what the screen already says: the name, the button, the pen card on the map right above (it carries the pig's state, for example "Weaned 5 d", "Preg 113 d", "Litter 3 d", "Farrowing 1 h"). Do not spend room on it again.
4. Rank what is left. Number 1 is the hero. Keep number 2 and 3 only if they pass the test in 2. One fact alone is a good answer.
5. The ranking may change with the state (late, last day, a sign seen yesterday): then the hero changes too, in the same place.

## References (look at the pictures first)

- `<scratch>/refs/claude-widgets.png`: widgets made by Claude's own iOS widget tool. Small label over one big value; one zone for what is special; capsules in two tones; a tile for the one thing you look for.
- `<scratch>/refs/apps-widgets.png`: Ladder, Todoist, Transit, Gentler Streak, MacroFactor, American Airlines, Jomo, Nike, Ultrahuman, Fitbit.
- Apple's own Home Screen widgets, the main reference: Weather (one big number, below it a strip of hours: small time, sign, value), Calendar (small weekday, very large date, events with a thin colour bar), Batteries (a ring per device with its sign inside), Reminders (big count, list name, rows with an empty ring), Fitness (rings beside three values), Stocks (name, small line, value right), Clock, Screen Time (value over small bars), Maps, Photos.
- You may make one Mobbin search (`search_screens`, mode `standard`, limit 8) if you need it. No other web use. Take the idea, never the look of another product.

What makes those widgets good, use it: one hero, everything else quieter; few sizes (13, 14, 16, 18, 24, 28, 32); small quiet label with a strong value; space instead of lines and boxes; a graphic only when it says what words don't (history, share, place in time), with true positions and lengths; every edge lines up; nothing decorative.

## Rules from the owner's earlier decisions

- Colours: white card, ink #262A2B, quiet #56595A, light grays between, `C` in parts.cjs. Late = amber #FEDE82 with dark ink #26241A, only for something late. Green only for done. No other colour, no gradient, no glow, no emoji, no pictures of pigs.
- Say each thing once. No instruction sentences, no "not yet", no "check today", no questions.
- Only facts from the list below or the PRDs. Invent no number that the farm would not have; examples must agree with each other (today is Friday 25 December 2026, 07:10).
- Name a boar never by name, only by ID (last four digits); semen doses by batch number like JY001; no natural mating. Say pigs, sow, piglets.
- A past thing is not a status. No history, no "what comes after this task". Watching is never "completed". No line of production stages.
- Type at least 13 px, 14 or more for what one acts on. Nothing in your zone may look like a button unless it is one, and your zone needs no buttons.
- The zone keeps its size in every state of your task, so the drawer never jumps between pens.

## How to work

1. Read this, `widget.cjs`, `parts.cjs`, the two pictures and the PRDs named for you. Do the ranking above for every state, odd cases too (late, last day, first day, long numbers, nothing due).
2. Round 1: at least **six versions that really differ** in idea and in look (not six arrangements of the same text). Draw them for every state you are given.
3. Look at the picture yourself. Be strict: squint, what is seen first? Would a worker who has never seen it get it in two seconds? Is it as clean as Apple's? Throw out half, say why.
4. Rounds 2 and 3: improve the best three, take over good parts from the others, polish spacing, sizes and optical alignment pixel by pixel. Look again after each round.
5. Land on **one**. Test it in all hard cases and once in the drawer (`phone`).

Tool: `node try.cjs sub/<your file>.cjs <scratch>/sub/<your name>/r1` (run it in this folder) draws your versions and prints every fault. Mend all faults, or say why one is right. Look at the PNG with Read. Your file exports a list `[{ v: 'V1 name', n: 'heat', w: 410, h: 164, m: card(widget(TASKS.heat, own)) }, …]`; `phone(widget(...))` is 390 × 520.
If a script of yours writes a separate page, keep it in OUT, not here.

At the end your file must export exactly this, in this order: `PICK …` (all states and hard cases of the one you land on), `PICK in the drawer` (one phone), then `Second …` and `Third …` (the two best others, main states only). Keep the drawing functions small and named; other people read them.

Write only your own file in `sub/` and into your OUT folder. Do not touch parts.cjs, widget.cjs, step files, the canvas, Figma or git, start no other agents, start or stop no servers.

Report in at most 250 words: your ranking of the facts (what is the hero, what is second, what you left out and why), what the pick shows and why it won, what the other two do better or worse, the ideas you dropped and why (one line each), faults left, and any fact you were unsure of.
