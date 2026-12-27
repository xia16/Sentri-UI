> **Old brief, kept for the record. Do not work from it.** It led to a round the owner has since refused or replaced ([what happened](../README.md)). What holds now: [RULINGS.md](../../RULINGS.md), [REQUIREMENTS.md](../../REQUIREMENTS.md) and the code in `design/h/`. File names in it are those of that day.

# Explore: the header of the pen drawer as a real widget

Read this first, then `BRIEF.md` for the product, the fixed frame and the owner's rules. **Where the two differ, this file wins.**

## Why there is a second round

The first round ended in plain text in a white card. The owner looked at it and said:

- "these ones are really bad there is no design to it its just a bunch of text ? why didnt they explore more creative ways ?"
- "using like more UI elements graphs , dots idk experiementing more"
- "sub agents should explore them selves too"

That was the fault of the first brief, not of the people who drew. It said that words should beat pictures. **Forget that sentence.** Forget "one fact alone is a good answer", and forget the lists of what was dropped before: an idea that failed as a rough sketch may win when it is drawn well.

## What to do

Design a widget that somebody would want on their phone's Home Screen: seen from two metres away it is a picture with one strong shape, from close by it says what to do at this pen. The picture carries the information; the words only name it.

1. **Explore by yourself.** Nobody hands you a direction. Find at least **12 ideas that do not look alike**: each built on another kind of UI element. The owner named graphs and dots; everything else that a well designed widget can hold is open too. If two ideas are the same thing in another arrangement, throw one away and find a new one. Go and look for ideas: the iOS Home Screen widgets (the owner's main reference), the two pictures named in BRIEF.md, and if you have the tool up to three Mobbin searches.
2. Draw all of them quickly for the usual state, look at the picture, and be honest: which ones would make somebody stop and look?
3. Take the best four and finish them properly: proportions, line weights, spacing, optical alignment, how the shape meets the edge of the card, the odd states, the state when nothing is due. At least three rounds of drawing, looking at the picture and improving.
4. Land on one. Not the safest: the one that is beautiful **and** read in two seconds.

A test for each finished one: cover all words but the name. Does the picture still say something true and useful? If not, it is decoration. And: does it look like a designer made it, or like a form?

## What stays fixed

- The name of the task top left and the action button top right, drawn by `widget.cjs`. When nothing is due: no button, the word when it comes stands there. No black card for that state.
- Everything else in the card is yours: the own zone (326 × 58, or `tall: true` 326 × 100), and the whole area behind the words with `bg` (html or svg, 370 × 124 or 370 × 166, cut to the round corners), for example `widget({ ...TASKS.heat, tall: true, bg: '<svg ...>' }, own)`. `plate` changes the colour of the card. Shapes may run off the edge and pass behind the name, as long as the name and the button stay easy to read.
- Most important information first, never crammed. More room is fine if the picture needs it (tall).
- Colours: the grays and black-green of `C` in parts.cjs and white. Amber `C.late` only for something late or missed. Use the whole range from white to black-green, with clear steps: big dark shapes are allowed, muddy middle grays next to each other are not. No gradients that shine, no glow.
- It is a tool for work, not a game: no mascots, badges, stars, trophies, cartoon pigs, drawn scenes.
- True numbers only (the facts of your task). A graph shows real data of this pig or it does not exist. Never let the colour of a farrowing sow change with the minutes since the last piglet (an earlier ruling of the owner); the minutes themselves may be shown.
- Text at least 13 px, contrast 4.5 to 1. `try.cjs` helps you find faults; a fault it prints is a hint, not a reason to give up a good idea.

## What to hand over

Your file exports `[{ v, n, w, h, m }]` with these values of `v`, in this order:
- `EXPLORED`: all your ideas (12 or more), each once, in the usual state, `n` = the name of the idea in 2 to 4 words. The owner will look at these.
- `PICK <name>`: every state. `PICK in the drawer`: with `phone(...)`.
- `Second <name>`, `Third <name>`, `Fourth <name>`: the usual state, a late or odd one, and nothing due.

Report in at most 150 words: what the pick shows and why it won, what the other three are good at, what you are unsure about. Do not touch any other file.
