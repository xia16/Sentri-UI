# Directions: how one drawer shows what there is to do at a pig

A worker on a pig farm walks along the pens, phone in one gloved hand. On the room map they tap a pen; the lower part of the map sinks into one plain ground and the words stand in it. The drawer answers: what is this pig's task of production, do I do it now, what else is there, where do I go next.

## The owner's words (they win over everything)

- "what I like about sunken into the map is that it's very clear that it says heat expected today, and you can click on it"
- "the heat expected today and check today, it should be like the main header. That is the most important thing about that pig. And the task below, I think it's fine that it's like a list. But there's scenarios where ... There might be like 3 or 4. In that case, I'm okay with there being a scroll area, either side scroll or up and down scroll."
- "what I don't really like is that the search and the record is down at the bottom"; later: "for the scan, barcode, and add, I think we need to find another placement"
- "It seems like we can only use base colors ... very neutral colors like gray or black." "let's just do gray and ... the black green one you had before". White words. Black letters on green looked "really dirty".
- "really focus on ... trying to perfect the layout, and in different circumstances. So like heat, other ones, other production statuses."
- "You shouldn't have different like ones with like 2 rows and ones with 1, because when users are looking at it, they get visually confused. The structure should be very similar." "you can have unique components, but it needs to seem like a coherent bunch. or you can use more unique elements inside it, instead of just all utilizing cards and things like that, because it just looks like a bunch of blocks."
- Then: "u need to explore more layouts and directions of how to present the information. it seems like we are on the right path"
- **Newest, about a version with the same information as plain lines on one ground: "I dont like the version where its flat there is not enough visual hierachy. this screen shot i think is better than the flat view but anyways still explore around and lets see".** The screenshot (dirs/liked.png, look at it) shows raised planes for the tasks, filled keys one step lighter than their plane, an amber tag behind the late words, the keys to the pens on plates of their own. So: real depth, clear ranks. Flat lists, bare rules and rings on one ground are out.
- Earlier: "clarity is the Number 1 thing , if we present too much information then its like presenting nothing." "these directions all look very similar in terms of design" (so: be really different). "Why are you making it like a game?" (no game look, no gauges for show). "action part too big, almost around half". The production part "should be very clearly visually separated from the non-production tasks". "if there is no current outstanding tasks, we would show what is next ... with no task button next to it ... For example, due in like how many days."
- Rulings: say a thing once; no picture-only meaning for something a new worker cannot know (a sign may stand beside a word); no line of production stages, no history, no timeline of what comes later; no questions, no instruction sentences; no titles such as "Production"; keys to a place name the pen; the next pen's key never moves; one drawer, nothing opens on top of it; late is amber, danger red, everything else neutral; words settled (use the texts of the facts as they are; you may split them, drop the comma, put the verb in front, but invent nothing).

## What to make

One file `dirs/NN.js` per direction. It holds for ALL 54 pens (38 statuses of production, 15 hard mixes, one empty pen), with one and the same structure: whoever has read one pig can read every pig. Think of the order of reading first, then of beauty: the level of the best apps, calm, exact distances.

**Hierarchy is the measure.** With eyes half closed (blur the picture by 8 px) at least three ranks must stand clearly apart: first the main task and the one key to press, then what else can be done, then what is only to know and the way to other pens. Ranks come from steps of lightness between planes, from size and weight, from space and from what lies above what (a plane may overlap another, a well may be sunk, the ground may go down in steps; soft shade is allowed). But no pile of equal blocks: what is the same is built the same, what differs in rank differs clearly.

Exactly one key per pig is white (amber when late): the next thing to do; with nothing to do that is the key to the next pen. The other keys are filled one step lighter than their plane. Rather a strong idea carried through than a mixture.

## The contract

```js
window.DIR = { name: 'Short name', idea: 'One sentence: how it shows the information and why that helps in the barn.' };
window.DRAW = (X) => { const V = X.vars || {}; /* colours, see below */ const B = SUNK(X); /* the present drawer: B.css, B.mapCss (colours as CSS variables on the phone and the way the map sinks), use what you need */
  return { mapCss: B.mapCss, css: `...`, draw(s, h) { ...; return { room: 104, onmap: '...', top: '...', panel: '...' }; } }; };
```

- Read `../draw.js` (the present drawer, complete example, planes on the ground: you start from this level of hierarchy and must be at least as clear), `../phone.js` (what a tap does, scrolling, the walk) and run `node ../facts.cjs` (all pens in words).
- Colours only through the CSS variables that B.mapCss sets on the phone and that reach into the drawer: --g ground, --txt white, --soft second words, --key/--keyt filled key and its words, --p0 low plane, --p1 raised plane, --p2 key on a raised plane, --line fine line, --ring ring, --sign tile, (steps between them with color-mix are fine), --late/--latet amber and words on it, --x sign on the map. So it works in gray and in black-green.
- `s`: pen, no, map (her stage in short), many, empty, lines, side, w, h, pick. `s.lines[i]`: part ('prod' | 'rest'), icon, title, when, who, btn ('' = nothing to do now), state (late | due | wait | open | know), late (the late words inside `when`), wait {verb, long, at} for what is still to come ("Expected", "in 52 days", "15 Feb").
- `h`: ic(name, size, stroke) a sign; sub(l) who · when with the late words in <em>; plan(s) → { prod, rest (sorted: warning, late, today, days left, only to know), any, at(l) }; way(s, -1 | 1, class, sizeOfArrow) the keys to the pens; who(s) the words of the key to her record.
- `panel` is the drawer (stands at the bottom, its height is measured), `onmap` hangs at her pen (position absolute, the box is her pen), `top` goes into the head of the screen (search, scan, record; also possible in the panel, but not at the bottom).
- Marks the phone and the test need: `data-title` on the one main title; `data-line="i"` around everything that belongs to line i; `data-key="act"` on its key; `data-next` on the one filled key (also on the key to the next pen when that one is filled: wrap or class it yourself, e.g. `h.way(...).replace('<button', '<button data-next')`); `data-key` close, record, find, scan, add; `data-scroll="y"|"x"` on an area that scrolls. `data-pick="i"` on something that switches the drawer itself: draw is called again with s.pick = i (null when a pen is opened), the map stays.
- Type at least 14.5 px, titles of lines 16 px and more, keys at least 48 px to touch (56 for the main one). Phones 360 to 430 px wide. The drawer at most about 45 % of the screen (390 x 844), for one task clearly less.

## Tools (S = scratch/dr)

- build into your own folder: `cd .. && node build.cjs $S/<yours> dirs/NN.js` → phone-NN-gray.html, phone-NN-green.html
- a few whole screens: `node $S/shot.cjs $S/<yours> NN-gray out.png "A03,A01,B09,C10,C15,B03"` (`>` after a pen: lists scrolled to their end)
- eyes half closed, sharp next to blurred: `node $S/squint.cjs $S/<yours> NN-gray,NN-green out.png "A03,B09,C10"`
- all pens, lower part: `node $S/all.cjs $S/<yours> NN-gray $S/<yours>/x 6` → x-1.jpg to x-3.jpg
- the test: `node $S/dircheck.cjs $S/<yours> NN-gray,NN-green` must end with ok six times

Look at all pictures with Read, at every pen. No git commands. Write only your own files in `dirs/` and your own folder in $S.
