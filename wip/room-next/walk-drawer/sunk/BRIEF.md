# Colour and light for the drawer "Sunk into the map"

Sentri is a phone app for people who walk through pig barns. They tap a pen on the room map; the map sinks away below that pen and the words stand in it. No edge, no card. The owner chose this version out of three and said:

- Liked: it is very clear that it says "Heat, expected today" and that one can press it. Search, scan and record small and compact.
- "What I didn't like about this is maybe like the coloring, the color hues. I don't particularly like this dark. I do understand that dark is maybe potentially required for this look, but let's work on this a little bit more."
- Newest words, they win: about a light green ground with black letters: "The green one doesn't really work well with the black letters. It looks really dirty. We need to find some better color variants. I think the reason why the black-green one looked good was because it was white text. I don't know. Just play around for a little bit."
- Earlier: whole visual directions are welcome "as long as it doesn't stray too far". An overlay that melts into the map is liked. Rejected for good: anything like a game (glow, lamps, barns, 3D, shine).

The structure is settled. Do not change it: header = task of production, large, with its key; under it the other tasks in an area that scrolls; the way on lowest. Your work is the **colour, the light and the material** of it: what the map sinks into, how it gets there, how words, keys and bands sit in it.

## How a look is written

One file `looks/<id>.cjs`: `module.exports = { name, idea, list: 'up' | 'side', tools: 'between' | 'above', vars: {...}, css: '', mapCss: '' }`. Read `draw.js` once to see where each colour is used.

- `vars` (plain hex): `g` ground the words stand in, `m` the hue the map passes through on its way down, `txt` strong words, `soft` small words and what still waits, `key`/`keyt` the one strong key and its words, `k`/`kt` keys of the litter, `band` a row of other work, `bandk` the key in it (words `kt`), `tile` the keys of the way, `late`/`latet` what is late, `x` the close sign on the map.
- `css` is added to the drawer (shadow root), `mapCss` to the page. Use them for the light: more than one stop, a second colour, a grain, a hairline, a shadow. The fade is `.is-open::after`; it can be replaced in `mapCss`. `--ph` is the height of the panel, `--room` (128 px) the height of the fade above it.

## Rules

0. Words are white (or very nearly) on a clean, clearly coloured ground, unless your task says otherwise. Never dark letters on green, sage, khaki or olive. "Dirty" is the word to beat: no greyed-out tones, no dark-on-middle, small words light enough (soft is a tint of white, not a grey), bands and keys are cleaner or lighter steps of the same colour with clear steps between them.

1. Words on the ground 4.5 : 1, the header 7 : 1. `node contrast.cjs looks/<id>.cjs` must say ok. People read it in a dim barn and in bright doors, with gloves and a dirty screen.
2. Amber means late and nothing else. No other yellow or orange key anywhere near it. Red means danger, green tick means done. The `late` plate must be the first thing one sees after the header.
3. One strong key only: the header's. If nothing can be done, the way on is strong (`.go .on`).
4. The map above stays as it is: light green floor, white pens, dark words. Your ground must grow out of that map and not look like a foreign screen under it. No visible edge, no muddy grey in between.
5. Other work (bands) must be clearly apart from production (header, litter keys).
6. No live blur, no glow, no gradients on keys, no pictures from the web, no new typefaces, sizes of words stay.

## How to look at it

`node build.cjs <your own out dir> looks/<id>.cjs` then `node $SHOT <your own out dir> <id> <out.png> "A01,A03,A04,A09,A12,A07"` (absolute paths). A01 nothing to do, A03 one late and one repair, A04 four other tasks, A09 the fullest, A12 waits while other work is due, A07 only things to know. `A09>` shows the lists scrolled to their end. `GLARE=1` before the command shows it in bright light. Open the picture with Read and judge it like a demanding art director; go round at least three times.
