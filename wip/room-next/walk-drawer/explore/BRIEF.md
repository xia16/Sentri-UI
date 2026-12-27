# One drawer, many versions

Sentri is a phone app for people who work in pig barns. This brief is about **one** component: what the phone shows when a worker walks through a room, no task switched on, and taps one pen on the map. She stands in front of the pen, one hand on the phone, often a glove, half light, two seconds.

**What the drawer is for, in the owner's words (25 December):** "This screen is only used so that the users can choose what to do on that pen." It shows where she is in production and what is open there, and also other open work "that is not production related". "The production section should be very clearly visually separated from the non-production tasks." With nothing due it shows what comes next, "with no task button next to it because it's awaiting it". "We can use truncation to make sure we don't show way too many things, and if there's more, users can somehow scroll or do something else."

**What the owner said about the look (25 December, newest, wins over everything older):** "you can also do new artistic or visual directions, as long as it doesn't stray too far. It's not just how you place things, it's the entire direction of it. I did like the version that you made last night where the drawer is more like an overlay on top of it instead of an explicit drawer. You can play around with it a bit." Last night's version: `../../sow-drawer/set/choices/0-all-drawers.png` (look at it). Liked: the drawer has no edge, the map runs out into it, the words stand on the scene itself. Rejected on the same day as "making it like a game … it doesn't provide additional value": photographed barns, lamps, 3D pigs, glowing keys. So: real art direction, yes; a game or decoration without use, no.

Earlier words that still hold: "clarity is the Number 1 thing, if we present too much information then its like presenting nothing." Drafts were turned down as "doesn't look like it has any design to it at all" and as "very similar in terms of design". "Take inspiration but form our own visual identity."

## The facts
`facts.cjs` holds the twelve pens every version is drawn with, from the pen with nothing to do (most of them) to eight open things. **The texts are settled. Title = what it is. Description = who (only if not the pig in front of you), then when. Button = what can be done now, one verb.** You may set them in any size, order, place and form, draw a time as a shape as well (n, unit, date, k, of are the same time in pieces), split "Expected in 52 days, 15 Feb" over two places. You may not add facts, explain anything, write headings such as "Production" or "Other", repeat what the pen on the map already says ("Preg 62 d", the pen number) or invent words. A sign (icon) may stand beside its words, never instead of them in this drawer.

Some lines have no button: `wait` = its time has not come, `open` = goes on (she is lame), `know` = only to know (kicks people). These must look different from work that can be done, without looking broken or switched off. A tap on any line opens it; a tap on the button starts the job. `late` is the one state that may be loud.

## Rules for every version
1. Two parts that nobody can mix up: production first, everything else second. With only one part there is no empty place for the other.
2. The way on is always there and never moves, to the pixel, over all twelve pens: `back` A07 on the left, `on` A09 on the right, both at least 56 high, and her number (`record`, opens her record; a pen without numbers shows the pen number) between or near them. Close (X), search, scan and "Record" (plus, to record something new) exist and can be reached, small and quiet. Their form and place are yours.
3. The height follows the content. Pen 1 to 3 must be low and calm: one thing and the way on. Nothing empty that looks like a mistake. The tapped pen always stays visible above; everything together takes at most 55 % of the screen, the rest scrolls or folds, and one sees that there is more.
4. Buttons sit in one column or one place that a thumb learns. Buttons at least 48 high, everything else that can be tapped at least 44 x 44. Text that is read to act at least 15 px, nothing under 13. Contrast at least 4.5 to 1, also where words stand on the map or a gradient: she reads this in a barn.
5. The map keeps its meaning and stays the map of today: pens as they are, the tapped one marked. You may fade, tint, blur, dim, zoom or let it run out under the drawer, when it helps to see the pen and to read the words. Say in your notes what it does for the worker.
6. Colours come from the tokens in `../../../../ux/design-system/tokens.css` (paper, ground, ink, well, amber for late, progress blue for going on now, green only for done, red only for danger to life) and from tones mixed out of them; a version may give one of them a much bigger role than today. Typeface: Plus Jakarta Sans, and IBM Plex Mono for numbers and codes if it fits. The two may be used in any size and in weights 400 to 600.
7. Not wanted: a timeline or a row of production stages, history, sentences that explain the app, headings over the parts, counters such as "3 jobs", tabs, a box inside a box inside a box, coloured bars at the left edge of cards, a small sign above a small word in a grid of equals, photos, emojis, exclamation marks, glow, decoration that means nothing.

## How to work
Folder: this one. `render.cjs` explains itself in its first lines, `v00.cjs` is an example of how a version is written (and what the owner has today: not a model for the look). Write only your own files `vNN.cjs`. Change nothing else, nothing in git, no network. Render with `node render.cjs vNN.cjs`, then **look at the png with the Read tool** and repair. At least four rounds of looking and repairing per version, the last ones on single phones at double size: `ONE=1 node render.cjs vNN.cjs scratch/dr/vNN.png 4,11` writes `…/vNN-4.png` and `-11.png`. Read the lines the renderer prints: what is over the edge, under 44 px, under 13 px, keys that move.
The module must not use node inside `draw`: the best ones will be put into a page that runs in a browser.

## What makes it top quality
- It has a point of view one can say in one sentence, and everything on the screen follows from it. Next to the other seventeen versions nobody would take it for the same app screen with other margins.
- One glance: what is it with this pen, and is there something for me to do. Squint: the loudest thing is the right one, on pen 1 as on pen 11.
- All twelve pens look like the same component.
- Optical care: few sizes of type with real differences, one grid, equal gaps, aligned baselines, nothing almost aligned. Pen 11 is as well made as pen 1.
- It is honest about its price: every version gives something up. Name it.
