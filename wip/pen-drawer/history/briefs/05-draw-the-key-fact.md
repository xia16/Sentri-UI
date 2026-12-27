> **Old brief, kept for the record. Do not work from it.** It led to a round the owner has since refused or replaced ([what happened](../README.md)). What holds now: [RULINGS.md](../../RULINGS.md), [REQUIREMENTS.md](../../REQUIREMENTS.md) and the code in `design/h/`. File names in it are those of that day.

# Drawing the key fact of each task

Read first, in this order: `info/INFO.md` (what each card says in every moment; settled, do not add to it), then this page, then `widget.cjs`, `parts.cjs` and `return.cjs` (one card as an example of the code). Look at `<scratch>/refs/windows.png` and `<scratch>/refs/claude-widgets.png`.

A worker taps a pen on the map. The drawer opens with this card on top. In two seconds they must have the one thing that matters about **this sow** and know what to do. Then they tap the button and walk on, 50 to 200 times a day, with dirty gloves, in bad light.

## The owner's words, newest first. They win over every idea.

- "work and iterate on ideas for each task thinking about what is the most important information and balance space + information (very important things can be shown and utilize more space the widget is not a fixed hieght thing even though it should aim to be the same size)."
- About a calendar strip in the Return card: "what is the purpose of putting a calendar thing here ? is that the most important information ? we are not looking at a task screen , this is a task screen inside a pig context".
- "U need to use UI's to help users to be able to better understand the data or information but not gimicky things that dont provide any value".
- About 81 free ideas (fans, rings, sun paths, tally strokes, bottles, clocks): "most of these are really gmmicky and its designs dont help improve understanding".
- About cards that were only lines of words: "these ones are really bad there is no design to it its just a bunch of text".
- About five labels plus a line squeezed into one card: "this is way too much information really crammed if you need to display information then make more space that is fine".
- "clarity is the Number 1 thing , if we present too much information then its like presenting nothing." · "I dont like the version where its flat there is not enough visual hierachy." · "it just looks like a bunch of blocks."
- Shared in all cards: the name of the task top left, the action button top right. Everything below "can be based on the case to case basis", but should "look relatively similar".

## The two ditches

Words only, all of one size: rejected. Pictures that decorate: rejected. The road between them is **typography with a clear order, plus a UI element only where it makes a relation visible that words make you work out**: where today lies in a window, how close the likely day is, which job runs out first, how long the last gap is compared with the ones before, how many of how many.

**The hide-it test, for every drawn thing:** cover it. If nothing is lost, delete it. If the words next to it already say the same, delete one of the two. A drawn thing must be read by a new worker without a legend; put the word at the mark ("Today", "Likely"), not in a key. Never a picture of the number (12 dots for 12 piglets), never a picture of the topic (bottle, moon, clock, pig).

## Space

The normal card is 370 × 124 (own zone 326 × 58) and the taller one 370 × 166 (own zone 326 × 100). `tall` may also be a number (own height in px), for a card that truly earns it. `tall: 0` is a card of one line (name and when), for a waiting card with nothing to add. Aim for the normal size; spend height only on the key fact, and say in the report what the extra room buys. The usual moment and the odd moments of one task keep one height where possible; a moment that needs less may be shorter only if the drawer does not jump while the worker walks through pens with the same task.

Rhythm: at least 10 px between rows, 12 px between things side by side, 12 px free under the last line. The left edge lines up with the name. Sizes from this ladder only: 13, 15, 17, 20, 24, 28, 34. One thing is clearly the largest under the name; the second level is clearly smaller; no third weight without need.

## Rules

- Colours: white card, pale card when nothing is due (`wait: true`, no button, the word when it comes stands at the right of the name), ink #262A2B, quiet #56595A, light grays, amber #FEDE82 with dark ink only for something late. Nothing else. A farrowing is never coloured by minutes.
- Words exactly as in `info/INFO.md`. Shorter is allowed when the meaning stays. Never "not yet", no instructions, no questions, no "Morning check", no "check 5 of 14", no calendar of the week.
- Say each thing once: not in the name, the button, the pen on the map above and again in the card.
- Type at least 13 px; nothing in the zone may look like a button.
- Samples agree with each other. Today is Friday 25 December 2026, 07:10.

## How to work

1. For your tasks write down per moment: the key, what else is shown, and which relation (if any) is hard to see in words.
2. Draw at least four versions per task that differ in **what they make easy to see**, not in decoration. Always include the plainest good one (type only, with real hierarchy) as the yardstick: a drawn version must beat it, or it dies.
3. Draw them for the usual moment, the likely or last day, late, something odd, and nothing due. Real extremes from `info/INFO.md` too.
4. Draw with `node try.cjs explore/<your file>.cjs <scratch>/explore/<your name>/r1` (in the folder `steps/`), look at the pictures with Read, squint. What is seen first? Is it the key? Mend every printed fault or say why it is right (white words on a dark mark are a false alarm of the tool).
5. At least three rounds. Kill versions openly: one line each, why.

Your file exports `[{ v: 'Heat 1, name', n: 'Usual', w: 410, h: zone + 106, m: card(widget({ ...TASKS.heat, tall: 100 }, own), h) }, …]`, one row (`v`) per version, the best version first per task, at most three versions per task at the end. `card(html, h)`: h = own height + 106. Keep drawing functions small and named, other people read them.

Write only your own file in `explore/` and into your OUT folder. Touch nothing else, no git, no canvas, no servers, no other agents.
