# 06 Components and consistency

Question: which visual parts does the newest room prototype use, how many versions of the same idea are there, which of them does the design system already have, and what is the smallest set that can build every room surface?

**How to read this.** FOUND = read or measured, with its source. REASONED = my inference. UNKNOWN = needs a farmer or the owner.

**Short names for sources**

| Short | File |
|---|---|
| js | `wip/room-flow/room.js` |
| css | same folder, `room.css` |
| DS | `ux/design-system/README.md` |
| SURF | same folder, `SURFACES.md` |
| C/Name | same folder, `components/Name/README.md` |
| OPEN | `claude/room-walk:wip/room/notes/OPEN.md` |
| STEP, UNIT, LEVELS, WALK | same `notes` folder, `rulings/step-room-round10-rulings.md`, `unit-map-execution.md`, `surface-levels.md`, `walking-view.md` |
| audit | `00-audit.json` beside this file |

**What was measured.** The built prototype (`wip/room-flow/out/build/see.html`, built one minute after the last edit of js and css) was opened without a window at 390 x 844 and put through 276 states: every room at rest, every kind, every task, sample pens and pigs, answers, forms. Computed styles were read for every visible element. Pen sizes were also read at 320 x 640. The scripts are in `scratch/` (`measure.cjs`, `pen.cjs`, `count.py`). The design was not judged on a real phone.

---

## 1. The answer in short

1. **The room uses no shared part.** `room.js` calls `SentriUI` 0 times and `SentriIcons` 0 times. `room.css` does not use the design tokens: of 280 different colours in it, 22 are design-system colours. (FOUND, count of js and css)
2. **So every surface drew its own.** About 10 kinds of row, 9 kinds of chip or tile, 32 kinds of button (pens and stalls not counted) with 12 different heights, 13 sizes of the same small mark, about 8 title styles. (FOUND, section 2)
3. **The colours look dirty for a reason that can be measured.** 22 different light green-greys are on screen. A pen with nothing to do, the aisle and a pen that is done differ from the floor by only 1.11 to 1.13 to 1. (FOUND, section 2.4)
4. **16 parts build every room surface.** 7 are groups of design-system components used as they are, 5 are design-system components with one addition, 4 are truly new. (REASONED, section 4)
5. **Five rules cannot be settled by reading.** Main key colour, how a sheet closes, the headline size, whether digits are mono, and whether pens with nothing to say keep a status line. (section 6)

### What went wrong, from first principles

REASONED, from the facts above.

- Each screen was written as its own string of HTML, with its own class and its own CSS. Nothing in the file forces two rows to be the same row.
- A fix was added as a new CSS layer on top of the old one. The palette is set on `.rm` five times (css:2, 294, 318, 361, 447). The main green has had four values: `#25623d`, `#235d3b`, `#305d40`, `#2b5f3d`. The mark `.rm-token` is touched by 52 CSS rules, the button `.rm-b` by 56.
- Many layouts depend on **how many things there are**: kinds have three layouts by count (css:612-620), tabs have two (css:559-569), tasks have a special one for three (css:623-625), and a count of one opens the pen without showing a list (audit, `rulings:open` item 8). This is why "Fix A02" looked fine with one repair and breaks with more. The owner's rule from 9 December, "never design for a fixed number of things" (UNIT:250), was not turned into a part.
- So the check that failed is not a missing look at one screen. There was no list of parts to check a screen against.

---

## 2. Inventory: how many versions of each idea

### 2.1 Totals

FOUND. Rendered values come from the 276 states. CSS values are what the file contains.

| Thing | On screen | In the CSS | Design system |
|---|---|---|---|
| Font sizes | 12 (12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 40 px) | 13 | rows are 16 over 13, titles 22, 20, 16 (DS:53-55) |
| Font weights | 7 (400, 500, 550, 600, 620, 640, 650) without the phone's clock | 8 | 3 (400, 500, 600) (DS:53) |
| Size and weight pairs | 31 without the clock | | |
| Corner radii | 17 | 21 | 5 (10, 12, 14, 18, 22) (DS:71) |
| Fill colours | 37 | 280 colours of every use | one tint, white, `well`, and the status fills (SURF:7-12) |
| Text colours | 46 | | `ink`, `ink-2`, `muted`, and one dark ink per status |
| Icon sizes | 18 | | 14 to 20 for words (C/Icon) |
| Button heights, without pens and stalls | 12 (44, 46, 48, 54, 56, 58, 60, 62, 72, 73, 88, 96) | | 44 or 48, 56 for footers and docks (DS:63) |
| Button kinds, without pens and stalls | 32 | | Button, IconButton, Row, Segment, FilterChips |
| Shadows | 61 different values | | none on cards (DS:70) |
| Mono digits | none | none | tags, pen codes and counts are mono (DS:54) |

### 2.2 The parts table

Verdicts: **as is** = the design system has it, use it. **extend** = the design system has it, one variant or slot is missing. **new** = nothing in the design system does this job. "Rule broken" is about today's design system. Section 3 says where the owner has since ruled differently.

#### Rows

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Job row (watch, fix, note, treat) | `KindRow` js:1068, `.row` css:631-636. 60 high, title 16/640, line 14/500, 46 px place column | Row, animal and task item (C/Row:37) | as is, with the place code as lead | Row is 68 high, 16 over 13 (DS:55). Weight 640 is not in the scale |
| End-of-lane row | `row2` inside `EndCard` js:1050 | the same Row | as is | a second copy of the job row |
| Feed change | `FeedList` js:1072, `.fd-h` css:638-640. 56 high, title 18/650 | Row, task item | as is | third row form |
| "3 others" opener | `.fd-x` css:641. 44 high, 15/600 | Row, navigation | as is | fourth form |
| Request row | `requestList` js:1078, `.row` with `.mini-b` | Row, task item with one act on the right | as is | same idea, own code |
| Recorded line | `quiet` js:894, `.rm-q` css:593, 742. 44 high, 15/500 | Row or Log entry (C/Log) | as is | fifth form |
| Dose line | `.dose` css:595-597. 58 high, r16, tinted, 17/650 | Row in the card, no box | as is | a box inside the white card (LEVELS:12) |
| Neighbour pen strip | `.nb` css:646-650. 44 high, r12, 15/640 | none needed if the map stays, else Row | drop or Row | sixth form of a pen |
| Sheet option row | `.rm-rw` css:162-190. 60 to 64 high, 16/400 or 500 | ChoiceList, Row | as is | seventh form |
| Form field row | `.rm-fld` css:185, 244-247. 64 high | Stepper row, Field | as is | |
| Tick tiles (piglet jobs) | `.rm-jb` css:110-116, 598. 60 high, 14/500 | ChoiceList with check boxes | as is | |
| Pig's data list | `.pig-data` css:388-392, 403-406 | Facts | as is | |

That is 10 row forms of its own plus two lists. (FOUND, count)

#### Chips, tabs and tiles

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Kinds of walk work | `KindKeys` js:1063, `.kinds` css:612-620, 689-700. 62 high, r16, grey fill. Three layouts by count, two rows on a small phone | FilterChips | extend: a kind mark before the word | A chip row never wraps, it scrolls sideways (C/FilterChips; LEVELS:15). A place name in the chip ("Fix A02") only works for one place |
| Tabs of one pig's open things | `Tabs` js:935, `.tabs` css:559-569, 707, 737. 44 high for two, 48 with icon over name for three or more, and also for two on a small phone | the same chips | extend, same part | Two layouts by count. Icon over name was refused on 13 Dec (LEVELS:15) |
| One open thing, drawn as an outlined tab | `.tabs.on`, css:566 | no chip at all, the headline says it | drop | a control with nothing to choose |
| Production tasks | `Strip` js:1086, `.tasks` css:622-626, 701-702. 60 or 73 high, green tint, own layout for three | Row (lead mark, name, "Batch 49 - Day 5 of 7", what is left) or TaskTile (Home) | as is, Row | a tinted box in the white card; fixed columns |
| Breed choice | `.rm-seg` css:258-260. 52 high, r14, chosen = green fill and green ring | ChoiceList (it records a fact), not Segment (C/Segment:69) | as is | selection is ink, never green (DS:27, SURF:11) |
| Record grid | `.rm-grid`, `.rm-act` css:225-237, 679-680. 88 or 96 high, own icon set drawn in js:1132 | Row tile in `rowGrid` (C/Row:30) | as is | hand-drawn icons in a screen; second set of marks |
| Stalls / Loose | missing in this version (stacked in `Inside`, js:1184) | Segment | as is | the ruled tabs are gone (UNIT:92, OPEN:246) |

#### Floating keys on the map

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Find pill | `LookupButton` js:554, `.rm-fk` css:533. 44 high, r22 | Search button and scan bar (C/Lookup:42) | as is | own copy; the scan is missing |
| Counts at the edge | `Chips` js:887, `.rm-ar` css:534-535. 44 high, r15, dark `#273726`, 15 or 16/650 | none | new (map key) | |
| Way to another aisle | `crossTrack` js:852, `.aisle-link` css:401. 44 high, r18, 14/600 | none | new, same map key | second shape for one idea |
| Corridor label | small pill at the door | PenMap's Entrance band (C/PenMap:27) | extend | |
| Turn round | `.mini-turn` js:880, css:539. 44 high, r15 | IconButton | as is | third shape; hidden until the small map is opened |
| Back to the pen | `.rm-home` css:540. 44 high, r22 | map key | new, same part | |
| Small map | `Mini` js:877, `.rm-mini` css:22-33, 537-538. 46 at rest, up to 88 x 136 (audit, `rulings:open` 13) | PenMap's Whole room is the nearest (C/PenMap:69) | new, drawn from the same data | "to do" is dark green `#427452` beside "done" green `#649352` (css:28, 318, 328): two greens with opposite meaning |

#### Buttons

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Main key in the card | `b1` js:890, `.rm-b` css:572. 54 high, r16, 16/620, green | Button, primary | as is | ink, 56 high, r12 (DS:27, 63, 71) |
| Main key in a sheet | `.rm-b` css:103-108. 58 high, r14, 17/600, green | Button, primary | as is | same key, other height, corner and size |
| Second key | `.rm-b.q` css:573. White, 1.5 px line | Button, secondary | as is | |
| Answer keys | css:576-581. In heat and Pregnant outlined green, Returned and Not pregnant red, Signs and Recheck blue; three more fills when pressed | Button, secondary | as is | colour before anything is known. Six more colour pairs |
| Small key ("Finish", "Start") | `.mini-b` css:627. 44 high, r14, 15/600 | Button, tool, or Row's act | as is | |
| Icon key | `ib` js:893, `.rm-ib` css:550, 621. 44 high r14, and 46 wide x 62 high r16 at rest | IconButton, 48 x 48 | as is | the + changes size between two states of one card |
| Word key (Undo, Change) | `word` js:892, `.rm-w`, `.res .rm-w` css:589. 14/600 in sheets, 15/600 in results | Button, text | as is | two sizes |
| Rail arrows | `Rail` js:1041, `.rm-key` css:602-604. 86 x 60, r18. Filled green when going on is the usual next step | none | new (rail) | a dead arrow is pale text on pale fill (css:604); "disabled is not faded" (DS:101) |
| Way on in the rail | `.rm-on` css:133-135, 609 | none | new, state of the rail | |
| Stepper keys | three looks: sheet css:179-184, result css:591, dose line | Stepper | as is | |
| Number pad | `padKeys` js:1109, `.rm-pad` css:255-256. 56 high, r12, tinted, 22/500 | Numpad and Measure | as is | keys are white with a line, digits mono 21 (C/Numpad:13) |
| Hold to finish | `holdBtn` js:1113 | Button, hold | as is | |

#### Marks and states

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Kind mark | `mark` js:762, `.rm-token` css:454-466 and 40 more rules; `.rm-tl` css:44-46, 228-238, 679. Boxes of 18x17, 20, 20x22, 21, 22, 24, 24x22, 26, 28, 32, 36, 34, 46 | ConditionTag mark, Row icon tile (34) | extend: kinds of work beside conditions | 13 sizes for one part |
| Kind colours | 7 kinds, 6 hues; feed and production are both green (css:461, 463); the Record sheet greys some and recolours others (css:679) | care colours in ConditionTag | extend: one kind table | none is a token. "Watch" pink `#f9e1e6` and "bad result" pink `#f9e4e2` are almost the same colour |
| Pen state colours | about 8 separate copies: pen css:488-499, stall css:669-672, neighbour css:649, stalls seen from outside css:510-520, result css:584, small map css:28-30, 315, 327-328, marks css:464-466, pressed keys css:579-581 | Status colour map and PenMap levels | extend: one state table | copies drift: "late" is `#fff1d1` on a pen, `#f3c564` on a stall seen from outside, `#fff2d6` on a result and `#cb8426` on the small map. "Done" is `#d9ebd0`, `#a9cf99`, `#e4f0dc` and `#649352` |
| Cannot be chosen | `[data-unfit]` opacity .42, css:500, 672 | disabled face | as is | never opacity (DS:77, 101) |
| Selected pen | 2.5 px green ring | ink ring (SURF:45) | as is | selection is ink |
| Status words | `wordsFor`, `shortOf`, `tinyOf` js:815-817: three wordings of one status by width | Status word | extend: one short form per status | the same sow reads differently on two phones |

#### Titles, cards and sheets

| Part | Prototype version(s) | Design-system part | Verdict | Rule it breaks today |
|---|---|---|---|---|
| Titles | room name 17/650, card 19/650, picked card 21/650, rail 20/650, feed 18/650, inside pen 17/650, sheet 20/500 centred, Record 20/500 left, Find 20/500 left | Header, Heading: 22 page, 20 sheet, 16 section (DS:53) | as is, plus one headline size for the card | about 8 styles for 3 jobs. The owner asked on 13 Dec not to use bold freely (LEVELS:14) |
| Room name key | `Header` js:884, `.rm-ti` css:530-532. The whole chip is Back | Header: Back 48 and title | extend for a page over a map | reads as a title, acts as an exit; it also stays inside a group pen (audit, `rulings:open` 6) |
| Floating card | `Card` js:941, `.rm-pn` css:543-547. 8 px from the edge, r24, shadow | none; TaskDock is a docked bar | new (room card) | "never floats" is for drawers (DS, drawer convention). The owner chose the floating white card on 10 Dec (UNIT, round 30 feedback) |
| Boxes in the card at rest | 3 to 10 filled boxes, by room (measured, table 2.3) | none | drop | nothing boxed inside level 1 (LEVELS:12) |
| Result card | `Res` js:940, `.res` css:582-591. r16, 5 tones, round 30 icon | TaskReceipt (36 disc, title 14, line 11) | extend: tone and a next key | the one box the owner asked for (OPEN:299, 311) |
| Sheet | `sheetWrap` js:1111. r28, ✕ right in every sheet, Back only in some footers | Sheet | as is | four header layouts: form, Record, Find, side |
| Find | `LookupSheet` js:577, css:347-352. Drops from the top, floating, at most 356 high | Lookup, a full page | as is | "Do not use it as a drawer" (C/Lookup:23-26) |
| Pig's record | `animalProfile` js:1119 | Facts, Log, ConditionTag on a Sheet | as is | |
| Message | `ToastHTML` js:1192. With an Undo key 48 high | Toast | as is | no buttons in a toast (C/Toast:17) |

### 2.3 What the card at rest holds

FOUND, measured at 390 x 844. "Boxes" are filled buttons inside the white card.

| Room | Kinds | Tasks | Boxes | Card height | Card height at 320 x 640 |
|---|---|---|---|---|---|
| Gestation 1 | 6 | 3 | 10 | 165 | 212 |
| Service 1 | 5 | 2 | 8 | 152 | 208 |
| Farrowing 1 | 5 | 2 | 8 | 152 | 208 |
| Gestation barn | 4 | 2 | 7 | 152 | 152 |
| Gestation 3 | 3 | 2 | 6 | 152 | 157 |
| Service 2 | 3 | 2 | 6 | 152 | 157 |
| Nursery 1 | 4 | 1 | 6 | 152 | 152 |
| Quarantine 1 | 2 | 2 | 5 | 152 | 157 |
| Sick room | 2 | 0 | 3 | 84 | 89 |

### 2.4 Why the colours look dirty

FOUND. Contrast computed from the final CSS colours. The floor is `#eff3e9`.

| Surface | Colour | Against the floor | Against white |
|---|---|---|---|
| Pen, nothing here | `#e2e9d9` | 1.11 | 1.24 |
| Pen, to do | `#ffffff` | 1.12 | 1 |
| Pen, done | `#d9ebd0` | 1.11 | 1.25 |
| Aisle | `#dde8d3` | 1.13 | 1.27 |
| Feed mark | `#d9ead0` | 1.12 | 1.26 |
| Production mark | `#e3eedb` | 1.07 | 1.20 |
| Task tile | `#e6f0de` | 1.04 | 1.17 |
| Result box | `#e4f0dc` | 1.05 | 1.18 |
| Open tab | `#e6eee0` | 1.06 | 1.19 |
| Kind tile | `#f3f6ee` | 1.03 | 1.09 |

- 22 different light green-greys are on screen across the 276 states. The design system allows one tint and calls any other a bug (SURF:12).
- Colour distance (CIE76, smaller is closer): task tile to result box 1.3, open tab to task tile 2.2, empty pen to aisle 3.1, watch mark to a bad result 3.8, feed mark to production mark 4.7, empty pen to done pen 7.0. The design system itself notes that its washes at a distance of 2.8 "read grey at tile size, so an area takes a fill" (SURF:18).

REASONED. Nothing has one meaning. Green-grey is the ground, the aisle, a resting pen, a tile, a tab, a mark, a result and a key at the same time. The eye cannot sort them, and with pink, orange, purple and blue marks on top it reads as dirt. Fewer surfaces would help more than better greens.

### 2.5 Home and the room beside each other

FOUND. There are three things called Home. (a) The interactive one named in the background to this task, `http://127.0.0.1:43763/Home.html`, last built 20 December. (b) The board on the canvas that landed 16 December. (c) The tile overview of 19 October in the repo (`features/workbench/overview-redesign.md`). I looked at (a) at 390 x 844.

| Idea | Home (a) | Room | Same? |
|---|---|---|---|
| Signs for work | filled dot = production, ring = walk, both = dot in a ring, tick = done (legend at the top) | coloured square icons per kind; production has no sign on the map in the walk | no |
| Bottom surface | docked to the edge, r25, drag bar | floats 8 px off the edge, r24, no drag bar | no |
| Next thing | one row: room tile, name, job, arrow | tiles and keys | no |
| Floating pills | "5 rooms", "Detail": about 44 high, r23, icon and word | Find: 44 high, r22, icon and word | nearly |
| Room colour | Service rooms are green, farrowing peach, nursery blue | green everywhere | n/a |
| Title | 20 at weight 670 | 17 at weight 650 | no |
| Weights | 450, 500, 550, 600, 620, 640, 650, 670, 700 | 400, 500, 550, 600, 620, 640, 650 | neither follows the design system |

REASONED. Home's tokens are the design system's own (it loads them), but its sizes and weights drift the same way. The room should not copy Home's exact numbers. What must match is the meaning: the sign for production, walk and done, and the look of a pill and a row.

---

## 3. Design-system rules the room breaks, and what the owner has said since

"Owner's words" = a quote in the notes. "Note" = a designer wrote it down from his feedback.

### 3.1 The owner has ruled differently for the room

These are not mistakes in the prototype. The design system is behind and needs its own change.

| Design-system rule | Owner's later ruling | Date and source | State |
|---|---|---|---|
| Every primary button is ink, green is never a button fill (DS:27) | "color of button, I don't like black" (his words). Green everywhere was proposed; he has not picked | 20 Dec, OPEN:314, OPEN:14 | **open** |
| A tile shows only the pen code (C/PenMap:29, 105, 114) | "There is no status under each pig" was his complaint (his words). Note: "Every pig has her status under her number, always" | 20 Dec, OPEN:35, 64 | ruled. The 22 Dec complaint about repeated "Heat due" limits what the line may say (audit, `trace:heat`) |
| Map lives in a drawer (C/PenMap:87) | The map is the room's page; it can be dragged at every depth | 20 Dec, OPEN:129 | ruled |
| Sizes pressed together, at most 1.68 times (C/PenMap:59, owner 3 Nov) | "everything should be to scale" (his words) | 20 Dec, OPEN:122 | ruled, against his own earlier ruling. The prototype follows neither |
| Tiles at least 56 x 56 (C/PenMap:145) | "all pens should be tappable easily" (his words). A designer's note sets 44 (OPEN:137) | 20 Dec, OPEN:135 | ruled |
| Entrance always on top (C/PenMap:46) | He turns the room himself; doors are landmarks (UNIT:161, 9 Dec). In the room "ahead" is up and the door is below | 30 Nov and 9 Dec | ruled for the room; the design system still differs |
| Severity never adds a colour (C/PenMap:116) | each kind of walk work has its own sign and colour, also in a task (note) | 20 Dec, OPEN:68 | ruled |
| Blue = in progress, waiting = no colour (DS:43) | note: "White is to do, green is good, amber needs somebody, in every task" | 21 Dec, OPEN:33 | followed only in part: the prototype has blue for Signs and pink for a "no" |
| Back in the footer, no ✕ on a drawer without levels (DS:120-125) | "back-left with a centred title looks weird" (12 Dec, STEP:30); level 2 = centred title, square button on the right (13 Dec, LEVELS:13) | 12 and 13 Dec | ruled for the ✕ on the right. Whether Back stays as well is **open** (OPEN:377) |
| No card on card (DS:70, C/Panel) | He repeated it: "i dont like card on card style" (10 Dec, UNIT) and "nothing boxed inside" (13 Dec, LEVELS:12). One exception: a result is a coloured card inside the body, with the next step on it (20 Dec, OPEN:299, 311) | 10, 13, 20 Dec | ruled |
| Drawers sit on the bottom edge (DS, drawer convention) | the resting state is a floating white card | 10 Dec, UNIT round 30 | ruled, level 1 only |
| Tags whole, never cut (C/Lookup:73) | last four digits on cards and keys | 8 Dec, UNIT:84, 89 | ruled for the room |
| Tags and codes in mono (DS:54) | "Use a less noisy bold for the ID number" (his words); the designer answered with Plus Jakarta Sans 600 | 9 Dec, UNIT:144, 151 | **not ruled**: the font swap is the designer's |
| No Undo in a toast (C/Toast:17) | Undo is wanted, on the result card (his words, 20 Dec, OPEN:299). A notice with Undo is a designer's note only (ROUND9.md:84) | 20 Dec | Undo belongs to the result, not the toast |

### 3.2 The room breaks the rule and no ruling covers it

| Rule | Where the room breaks it |
|---|---|
| Selection is ink, never green (DS:27, SURF:11) | pen ring, breed choice, chosen kind, open tab |
| Disabled is never faded (DS:101) | `opacity:.42` css:500, 672; arrows `#b4c1aa` on `#f4f7f1` css:604; Record grid css:236 |
| One tint (SURF:12) | 22 light green-greys |
| Weights 400, 500, 600 (DS:53) | 550, 620, 640, 650. The owner asked again on 13 Dec for no free bold (LEVELS:14) |
| Footer and dock buttons 56 (DS:63, owner 12 Oct) | 54 in the card, 58 in sheets, 60 in the rail |
| One icon registry, nothing drawn in a screen (C/Icon) | all icons, and a second set in js:1132 |
| Find is a page with scan (C/Lookup:23-26, 42) | a card from the top, no scan |
| Segment for fixed views, FilterChips for sets that change (C/Segment:69) | kinds and tabs change layout by count |
| One row height across the product (DS, "The row") | 44, 56, 58, 60, 64, 72 |
| Pens "A14, B15, C7, with no zero padding", never "Pen 14" (owner, 8 Nov, `rulings/pens-are-lane-labels.md`) | "A02", "B04", "Pen A02" |
| Say it once (owner, 20 Oct) | see audit, `trace:heat` |

### 3.3 The design system disagrees with itself

Settle these before the room copies them.

| Point | One place | Another place |
|---|---|---|
| Drawer colour | DS:25 says content and input drawers are white with tinted cards (12 Oct) | SURF:3-7 says every drawer is the tint (3 Nov, "replaces 12 Oct") |
| Smallest target | DS:63 says 44 | DS:100 says 48; the token `tap-min` is 48 |
| Smallest text | DS:98 says nothing under 11, acted-on text 13 | Status chip and ConditionTag 10 (C/Status:28, C/ConditionTag:12); TaskDock label 12 (C/TaskDock:13) |
| Chosen look | SURF:11 says ink, never a green fill | TaskChoice: chosen is `green-wash` (C/TaskChoice:9) |
| Dock button | DS:63 says 56 | TaskDock says `tap-min` tall (C/TaskDock:13) |
| Search and scan | Lookup says two pages | Home does both on one page (owner, 22 Oct, C/Lookup:21) |

---

## 4. The smallest set

REASONED. This is a list of parts and their limits, not a drawing. Sizes are design-system tokens where one exists. Where the owner has not ruled, the size is marked "open".

### 4.1 Ladders every part shares

| Ladder | Steps | Replaces |
|---|---|---|
| Text | headline 22, sheet title 20, body 16, small 13 | 12 sizes. Headline is open: DS has 22, the 20 Dec notes say 24 (OPEN:307) |
| Weight | 400, 500, 600. 600 only for the headline, the pig or pen she stands at, and the main key | 7 weights |
| Height | 44 for a quiet word, 48 for a chip, tab, icon key or map key, 56 for a main key and the rail, 68 for a row | 12 heights |
| Corner | 10 segment, 12 keys, 14 inset and marks' tiles, 18 cards | 17 radii |
| Surface | ground, white, `well` for a dead place, one line colour | 22 green-greys |
| State colour | one table, below | about 8 copies |
| Kind colour | one table, below | 3 copies (css:456-463, 516-519, 679) |

**State table (one for map, stall, loose pig, small map, result, row).**

| State | Look | Basis |
|---|---|---|
| Nothing here, or not in this task | flat, close to the ground, with a line | OPEN:33; audit `trace:heat` asks for a clearer step than today |
| To do | white | 21 Dec, OPEN:33 |
| Good answer | `done-fill` | 21 Dec |
| Needs somebody (late, a "no", signs) | `amber-fill` | 21 Dec. "Signs" by name is not ruled |
| Waits for a time ("2nd mating 07:20") | outline, no fill, words say what and when | DS:43; STEP:185 |
| Empty | `well`, dashed | C/PenMap |
| Cannot be chosen | dashed line, dark text | DS:77, 101 |
| She stands here | ink ring | SURF:45 |
| Picked, one of several | green tick box | SURF:11, the one green choice |

**Kind table.** Fix, watch, treat, note, feed, measure or ask, production. One sign and one hue each. A kind's hue may not be a state's hue. Today three clash: feed and production with "good" green, watch with the "no" pink, fix with "late" amber.

### 4.2 The 16 parts

**Used as they are (7; numbers 3, 6 and 7 group several design-system components)**

| # | Component | Job in the room | Slots | Fixed sizes | States | Never varies |
|---|---|---|---|---|---|---|
| 1 | **Row** (with ChoiceList for picking in a form) | one job, one task, one change, one search hit, one record | lead (place code, tick or mark), title, one line, one thing on the right | 68 high, 16 over 13, lead column one width | to do, done, dead (reason instead of the line), pressed | one right-hand thing. Left informs, right acts. Same row in the card, a sheet and Find. Any number of rows, the list scrolls |
| 2 | **Segment** | Stalls / Loose | 2 options, each a word and an optional count | 48 high, track r10 | chosen, normal, none left | never scrolls, never records, order fixed |
| 3 | **Button, IconButton, word key** | answers, main step, close, add, undo | label (icon optional) | 56 main and second, 48 x 48 icon, 44 word. r12 | normal, pressed, dead, hold, working | one filled key per card. Keys keep their place when the pig changes. An answer has no colour before it is given |
| 4 | **Sheet with Header** | all of level 2: record grid, forms, lists that open, finish, pig's record | title, one line, body of white cards, footer with at most 2 keys | title 20, footer 56, caps 42 / 58 / 76 / 85 % | normal, waiting, saving | tint, white cards, one header layout, never a sheet on a sheet. Exit is open |
| 5 | **Lookup** | find a pig or pen, scan | field with scan sign, results by place, scan bar | field 52, bar in the field's place | empty, typed, none found, scanning, waiting for the reader | scan is always beside search. One field everywhere |
| 6 | **Form parts**: Stepper, Measure with Numpad, Field, PickerField, action tiles (Row tile) | numbers, doses, words, choosing an action | see each card | keys 48, pad keys 56, tile 48 well over a 13 word | see each card | no second pad, no second stepper, one icon registry |
| 7 | **Toast** and **Facts + Log** | a result that is off screen; the pig's record | text; pairs and days | 56 high, 3 seconds | shown, gone | no keys in a toast |

**Extended (5)**

| # | Component | Extends | Job | Slots | Fixed sizes | States | Never varies |
|---|---|---|---|---|---|---|---|
| 8 | **Room map** | PenMap, as a page | where things are, and the way she walks | floor (lanes, aisle, doors), pens, overlay keys | 8 px between pens, smallest pen 44 (20 Dec) | whole room or near, turned or not, inside a pen | scale in a room, shape and order of pens, the door's side. No pen moves when a task starts |
| 9 | **Pen face** | PenMap's tile | one place or one pig | id, second id (pen code or number of pigs), up to 2 marks then +n, one status line | three sizes only: lane pen (158 x 66 today), upright stall, loose pig | the state table | the order of the slots and the state table. One wording per status, no second or third short form. Same part on the map, inside a pen and as the lead in Find |
| 10 | **Kind mark** | ConditionTag mark and Row tile | what kind of work | sign, optional done tick | 2 sizes: 22 on a pen, 34 in a row or chip | open, done | one sign and one hue per kind, everywhere, also in the Record grid. It is never a button |
| 11 | **Work chips** | FilterChips | the kinds of work in the room; the open things of one pig | mark, name, optional count | 48 high, one row, scrolls sideways | normal, chosen (ink), all done | one layout for 1 to n. The name is the condition when it is a pig ("Lame"), the kind when it is the room. No place name in the chip. With one thing on a pig there is no chip row |
| 12 | **Result** | TaskReceipt | what was just recorded, what it means, what comes next | round mark, meaning, time or next date, Undo, optional next key | mark 36, text 16 over 13, key 56 | good, needs somebody, waits for a time | the only box allowed inside the room card. Undo is always here. It stays until the next step is recorded |

**New (4)**

| # | Component | Job | Slots | Fixed sizes | States | Never varies |
|---|---|---|---|---|---|---|
| 13 | **Room card** | level 1: everything about the room, the task or the pig in hand | head (chips or name, + and ✕), headline, body, keys, rail | r18, padding 16, one maximum height, then the body scrolls | room at rest, kind open, task, pen, pig, end of a lane, picking several | white, nothing boxed inside except the Result. ✕ always goes one level back. The keys sit right above the rail and never move. Finish is never in the way of a pig |
| 14 | **Walk rail** | go to the one before and the next | back, who or where, on | 56 high, always the last thing on the screen | normal, end of the lane, way on | same spot in every state. It only moves, it never records. One identifier in the middle. A dead arrow is outlined, not pale |
| 15 | **Map key** | something about the map that is not a pen | sign, word or number | 48 high, one shape | count ahead (dark), a way on or a tool (white) | never covers a pen's id. Dark is only for counts, as on the old map (20 Dec, OPEN:60; 8 Dec, UNIT:98) |
| 16 | **Small map** | where the screen is in the room | the room's outline, the window | at most 56 x 88 (as built after the owner called it too big, OPEN:32, 35) | moving, resting | drawn from the same data and state table as the Room map |

Status (words) and ConditionTag are not counted. They are the text inside Row, Pen face and Work chips.

### 4.3 Test: every surface is built from the set

| Surface | Today (function) | Built from |
|---|---|---|
| Room at rest | `WalkBar`, `KindKeys`, `Strip` | 8, 9, 10, 13, 14, 15, 16. In the card: 11 for the walk, 1 for each production task |
| One kind open | `KindList`, `FeedList`, `requestList` | 13, 11, 1 |
| A pen or a pig | `PenCard`, `Tabs`, `JobBody`, `FeedBody` | 13, 11, 3, 14 |
| Inside a group pen | `Inside`, `Cell` | 2, 9, 5 |
| A production task, nothing picked | `TaskBar` | 13, 3 |
| Heat, return and pregnancy answers | `TaskBody`, `answers` | 13, 3, 12 |
| Breeding and dose | `BreedBody`, `DoseList` | 13, 1, 3, 12, 4 |
| Piglet processing | `ProcBody` | 13, 1, 6, 12 |
| End of a lane | `EndCard` | 13, 1, 14, 15 |
| Picking several | `PickCard` | 9 (picked), 13, 3, 5 |
| Record | `SheetHTML` record | 4, 6 |
| Forms | `SheetHTML` form | 4, 6 |
| Finish | `SheetHTML` finish | 4, 1, 3 (hold) |
| Find and scan | `LookupSheet` | 5 |
| Pig's record | `animalProfile` | 4, 7 |

No surface needed a 17th part. Not tested: farrowing in progress, weaning and moves between rooms, because the prototype has no screens for them.

### 4.4 Two size checks

REASONED, by arithmetic.

- **Pen face at 390.** 158 wide, 26 padding, so 132 for line one. A four-digit tag at 16 is about 39, a code at 13 about 24, two 22 px marks with gaps about 59. Sum 122. A third mark does not fit, so "+n" is needed. The prototype never shows more than 2 marks on a pen in its samples (measured), so a third was never tested.
- **Pen face at 320.** 129 wide and 53 to 54 high (measured), so 103 for line one. A tag, a code and **one** mark take about 91. Two marks do not fit without dropping the code.
- **Production tasks as rows.** At 68 each, one task takes 68, two take 136, three take 204. Today's strip takes 60 for up to three. The room card would need its maximum height and a scroll, or fewer rows shown. This has to be settled with the screen-space work, not here.

---

## 5. What a check could enforce

REASONED. Each of these would have caught a complaint without anyone looking at a picture.

| Check | Catches |
|---|---|
| No colour, font size, weight or radius outside the tokens | dirty colours, eight title styles |
| Every element on a surface belongs to one of the 16 parts | new row forms |
| Each part is shown with 0, 1, 3 and 50 items and with its longest words | "Fix A02", 50 loose pigs |
| A part has one layout. Count may only change scrolling | icon over name for three, two rows for five |
| The same state has the same colour on the map, in the row and in the result | two greens on the small map, four different "late" colours |
| No word on more than half of the pens at once | "Heat due tomorrow" 22 times |
| At most one filled key and one box in the card | tiles in tiles |

---

## 6. UNKNOWN

**For the owner**

1. Main key: green, or the colour of its card? Ink is refused (20 Dec), nothing is picked. The rule then changes for the whole app.
2. A sheet closes with ✕ on the right, Back in the footer, or both? He chose the ✕ on the right on 12 and 13 December. The design system says Back only.
3. Headline in the card: 24 semibold as in the 20 December notes, or 22 at 500 as in the design system?
4. Tags and pen codes: mono, or the text font with even digits?
5. May a pen with nothing special show no line under its number in a task? This is between "status under every pig, always" (20 Dec) and the complaint about repeating (22 Dec).
6. Is "Signs" amber (needs somebody) or blue?
7. Which Home is the one to match? Three exist.
8. True scale, or pressed together? He has ruled both, 3 November and 20 December. The later one is true scale.

**For a farmer**

9. Can the seven kind signs be told apart at arm's length, in glare, at 22 px on a pen? Nobody has tested it. The smallest today are about 18 px.
10. Are pink, amber, purple and blue marks useful on the map, or is one "something here" mark enough until she stands there?
11. Do gloves hit a 44 px pen, or is 56 the real floor? The two rules differ.
12. Does she look for the tag or the pen code first? It decides which of the two is the large one on the pen face.

---

## 7. Limits of this report

- Counts of "about 8" or "about 10" are by reading: what counts as a version is a judgement. Counts from the measurement (sizes, weights, colours, heights) are exact for the 276 states and the 390 px phone.
- 276 states are not all states. Rare ones (a dead sow, a full 50-pig pen, Chinese words) were not measured.
- Of the components, ChoiceList, Field, Measure, PickerField, FilterSheet and Icon were only skimmed. Photos, WeekBoard, TaskTable, TaskPhone and RangeSlider were not needed.
- Line numbers are those of 22 December.
