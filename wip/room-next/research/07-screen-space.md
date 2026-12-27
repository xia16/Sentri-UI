# 07 · What the phone has room for

Every number here is either measured on the two prototypes, or worked out in the open. **FOUND** has a source. **REASONED** is my inference. **UNKNOWN** needs a farmer, a real phone or the owner.

Short names: **R13** = round 13 (`wip/room-flow/old/round13.html`). **NEW** = the newest prototype (`wip/room-flow/out/build/see.html`). Sizes are written 390 / 360 / 320, meaning 390×844, 360×740 and 320×640. `DS` = `ux/design-system/README.md`, `FL` = `rulings/farm-legibility.md`, `UM` = `rulings/unit-map-execution.md`.

---

## 0. In ten lines

1. **The smallest phone sets the budget.** A card of 40% has 236 px for content on 844, 194 on 740 and 154 on 640. The plain card (top row, headline, one line, one row of keys) needs 169. It fits two phones and misses the third by 15 px.
2. **So an open card has room for one thing.** One headline, one line under it, one row of keys. A second block fits only on the tallest phone, and then at most 52 px.
3. **In two seconds a person reads about 8 words.** The NEW card of a pig with 3 jobs has 19. The breeding card has 25. The list of 12 has 47 on screen. The map at rest has 71.
4. **Bars and keys take most of the card, not the pig.** In NEW with 3 jobs, 178 of 265 px is tabs, keys and the arrow bar. What is wrong with her gets 48 px.
5. **With 3 jobs, one is already hidden.** NEW shows 4 of 5 tabs at 390 and 3 of 5 at 360 and 320. R13 shows 2 of 3 chips at 390 and 1 of 3 at 320. Our own spec work found that 12 things on one stall is legal.
6. **A pen line has 13 letters at a good size, 15 at the smallest legal size.** "Heat due tomorrow", "Pregnancy check due" and "Gate does not close" do not fit.
7. **Loose pigs: 24 / 18 / 12 fit on one screen** when they have the screen to themselves. Under two rows of stalls it is 18 / 9 / 3. Fifty loose pigs are 2 / 2.6 / 3.5 screens. No drawing changes that.
8. **A list of 12 does not belong in a card.** The card holds 4 / 3 / 2 whole rows. A full page holds 11 / 10 / 8.
9. **13 px is a floor, not a good size.** At normal phone distance it is just under the 16-minute reading limit. At arm's length that limit needs about 24 px. So one line per card can be made for arm's length, no more.
10. **The prototypes flatter the space.** They have no home bar at the bottom, no keyboard in search, and almost no crowded sample.

---

## 1. How it was measured

- Playwright, real phone sizes, touch on, no animation. The state is set with `show(room)` and then `__do(action, arg)` on the phone, as the clicks do.
- 40 states × 2 prototypes × 3 sizes = 240 screens. Then 7 more states (a pig with nothing due, other rooms) on two sizes.
- **Data I had to invent, in the page's memory only.** The samples never hold more than 2 small jobs on one pig, or a pen with more than 14 loose pigs. So I put in: 1 to 6 kinds of job in Service 1, 0 to 5 jobs on sow 4829 in B02, 6 / 14 / 30 / 50 loose pigs next to 10 full stalls, 50 loose pigs in a pen without stalls, 12 watches. No file was changed.
- **Readable** = more than half of the tile is in the free part of the map, and its number is whole and not covered.
- **Fact** = one piece of text that stands by itself. "Batch 48 · 1 late" is two facts. A count and its name ("2", "Watch") are two.
- **Box** = a visible area with its own fill, line or shadow. **Colour family** = red, amber, green, blue or violet; white, grey and ink are not counted.
- **Shares of the screen** come from a 4 px grid: what lies on top at each point.
- Raw numbers, pictures and scripts: `scratch/ssm/` (`o390.json` … `n320.json`, `shots/`), `ss-measure.cjs`, `ss-budget.py`. This is a scratch folder and may be cleared.

---

## 2. FOUND: the bands of the screen

| Band | R13 | NEW |
|---|---|---|
| Phone's status bar | 42 px | 42 px |
| Room name and small map | 46 px, ends at 85 | 46 px, ends at 88 |
| Top in all, share of the screen | 10 / 11 / 13% | 10 / 12 / 14% |
| Floating row above the card | full width, 48 px + 10 gap = **58** | "Find", 86 px wide, 44 + 4 gap = **48** |
| Card at rest | 160 px + 9 under it | 152 px + 8 under it. With 5 or 6 kinds at 360 and 320: **202 to 208** |
| Card of a pig with jobs | 264 px, at 320 **290** | 261 to 265 px |
| Tallest open card | piglet processing 302 px = 37 / 42 / **49%** | breeding 329 to 345 px = 40 / 48 / **55%** |
| Record sheet | 396 px = 47 / 54 / **62%** | 360 px = 43 / 49 / **56%** |
| List in the card | 228 px = 28 / 32 / 37% (grouped, closed) | 366 px = 44 / 51 / **57%** (open rows) |
| Finish sheet | 295 px = 35 / 40 / 46% | the same |

**What is left of the map, clear of the floating row**

| State | R13 | NEW |
|---|---|---|
| Room at rest, 5 kinds | 532 / 428 / 328 | 548 / 388 / 288 |
| Pig with 3 jobs | 428 / 324 / 198 | 435 / 331 / 231 |
| Pig in breeding | 436 / 332 / 232 | 371 / 251 / **151** |
| List of 12 | 464 / 360 / 260 | 334 / 230 / **138** |
| Record sheet open | 305 / 201 / **101** | 360 / 256 / 156 |

### The parts of the card, at 390

| Part | R13 | NEW |
|---|---|---|
| Rest: kinds of job | 69 | 62 + 10 top |
| Rest: production tasks | 62 | 60 |
| Pig: top row | batch, parity, Profile: 38 | tabs, plus, cross: 44 to 48 |
| Pig: headline | 26 | 27 |
| Pig: line under it | 19 | 21 |
| Pig: small jobs | chips: 58 with the gap | they are the tabs |
| Answer keys | 58 | 54 |
| Extra block | dose text 52, jobs to tick 60 | dose 58, jobs to tick 60, result block 126 |
| Arrow bar | 72 (keys 56 high) | 76 (keys 60 high) |

NEW, 3 jobs, 265 px in all: tabs 48 + answer keys 54 + arrow bar 76 = **178 px, 67%**. Headline and line: 48 px, 18%. The rest is gaps.

---

## 3. FOUND: what can be read at once

| State | R13 | NEW |
|---|---|---|
| Pens readable, room at rest | 16 / 14 / 10 (**pen codes only**, 15 px) | 14 / 10 / 8 (tag 17 px, code and state 13 px) |
| … of the 54 pens of Service 1 | 30 / 26 / 19% | 26 / 19 / 15% |
| Pig with 3 jobs open | 8 / 6 / 4 | 10 / 8 / 8 |
| Pig in breeding | 10 / 8 / 6 | 10 / 8 / **4** |
| List of 12 open | 14 / 10 / 8 | 8 / 4 / **2** |
| Pen: 10 stalls + 14 loose | 17 / 14 / 11 of 24 | 19 / 17 / 13 of 24, plus the strip of the next pen |
| Pen: 10 stalls + 50 loose | 17 / 14 / 11 of 60 | 22 / 17 / 13 of 60, plus that strip |
| Pen: 50 loose, no stalls | 15 / 12 / 9 | 21 / 17 / 12, plus that strip |

**Text, counts and colours at 390**

| | R13 | NEW |
|---|---|---|
| Smallest text | 13 px | 13 px; **12 px** in stalls of a pen, and 12 px tab names at 320 with 3 or more jobs |
| Text sizes on one screen, pig with 3 jobs | 6 (13 to 20) | 6 (13 to 21) |
| Facts in the card: at rest / 3 jobs / breeding / list of 12 | 15 / 11 / 10 / 18 | 15 / 11 / 13 / 29 |
| Words in the card: the same four | 20 / 24 / 19 / 28 | 19 / 19 / 25 / 47 |
| Words on the map at rest | 17 | 71 |
| Keys in the card: the same four | 7 / 8 / 6 / 5 | 8 / 11 / 10 / 9 |
| Keys on screen outside the map, 3 jobs | 15 | 15 |
| Boxes outside the map, 3 jobs | 16 | 16 |
| Colour families at rest, 5 kinds | 5 | 5 |
| Different fills / different text colours at rest | 7 / 10 | 12 / 13 |
| Smallest key | 44 px | 44 px |

12 px on a tab name breaks our own rule: text acted on is at least 13 px (`FL:14`, `DS:98`).

**Where the pixels go, 390, in %**

| State | Version | Words | Icons | Pen faces | Floor, aisle, gaps | Blank card | Key faces | Status bar + header | Dimmed |
|---|---|---|---|---|---|---|---|---|---|
| Room at rest (5 kinds) | Round 13 | 6 | 5.2 | 36.9 | 25.9 | 5.4 | 16.1 | 4.4 |  |
| Room at rest (5 kinds) | Newest | 12.3 | 1.7 | 35.4 | 29.6 | 5.1 | 11.9 | 4.0 |  |
| Pig, 3 jobs | Round 13 | 10.6 | 2.6 | 29.1 | 22.3 | 15.4 | 15.8 | 4.1 |  |
| Pig, 3 jobs | Newest | 11.7 | 2.1 | 27.3 | 27.0 | 12.4 | 15.7 | 3.9 |  |
| Pen, 10 stalls + 50 | Round 13 | 10.6 | 1.4 | 38 | 23 | 13.2 | 9.1 | 4.5 |  |
| Pen, 10 stalls + 50 | Newest | 13.4 | 1.6 | 32.9 | 29.3 | 11 | 7.3 | 4.6 |  |
| Pig in heat check | Round 13 | 10.7 | 1.5 | 37.2 | 17.0 | 13.6 | 15.9 | 4.1 |  |
| Pig in heat check | Newest | 14.3 | 2.4 | 33.3 | 20.7 | 11.7 | 13.8 | 3.8 |  |
| Pig in breeding | Round 13 | 12.2 | 1.7 | 33.8 | 17.5 | 12 | 18.5 | 4.1 |  |
| Pig in breeding | Newest | 13.6 | 2.5 | 24.1 | 21.6 | 14.5 | 19.7 | 4.2 |  |
| Result, in heat | Round 13 | 9.8 | 1.6 | 33.8 | 16.7 | 17.5 | 16.3 | 4.1 |  |
| Result, in heat | Newest | 13.7 | 2.6 | 28.2 | 20.7 | 14.1 | 16.9 | 3.8 |  |
| List of 12 watches | Round 13 | 6.2 | 3.8 | 32 | 24.4 | 6.4 | 22.7 | 4.5 |  |
| List of 12 watches | Newest | 14.5 | 1.7 | 18.4 | 24.7 | 5.6 | 30.9 | 4.2 |  |
| Finish sheet | Round 13 | 2.3 | 0.1 | 0 | 0 | 26.1 | 6.5 | 0 | 64.9 |
| Finish sheet | Newest | 2.9 | 0.1 | 0 | 0 | 25.5 | 6.5 | 0 | 64.9 |
| Search, "1" typed | Round 13 | 9.4 | 1.1 | 0 | 0 | 11.4 | 24.3 | 0 | 53.8 |
| Search, "1" typed | Newest | 8.9 | 1.1 | 0 | 0 | 11.5 | 24.7 | 0 | 53.8 |

**The same at 320**

| State | Version | Words | Icons | Pen faces | Floor, aisle, gaps | Blank card | Key faces | Status bar + header | Dimmed |
|---|---|---|---|---|---|---|---|---|---|
| Room at rest (5 kinds) | Round 13 | 8.8 | 5.9 | 24.3 | 26.8 | 7.5 | 21 | 5.7 |  |
| Room at rest (5 kinds) | Newest | 13.8 | 2.3 | 18.3 | 30.2 | 8.8 | 22.1 | 4.6 |  |
| Pig, 3 jobs | Round 13 | 13.1 | 3.9 | 13.9 | 18.7 | 22.9 | 21.9 | 5.6 |  |
| Pig, 3 jobs | Newest | 15.4 | 2.8 | 18.7 | 22.3 | 15.7 | 20.8 | 4.5 |  |
| Pen, 10 stalls + 50 | Round 13 | 12.6 | 2.2 | 27.9 | 22.1 | 16.6 | 12.6 | 5.9 |  |
| Pen, 10 stalls + 50 | Newest | 14.6 | 2.4 | 23.8 | 29.4 | 12.9 | 11 | 6.0 |  |
| Pig in breeding | Round 13 | 16.5 | 2.8 | 20.8 | 15.0 | 15.6 | 23.5 | 5.9 |  |
| Pig in breeding | Newest | 16.5 | 3.4 | 7.6 | 21.3 | 20 | 26.9 | 4.4 |  |
| List of 12 watches | Round 13 | 9.4 | 4.4 | 18.4 | 24.1 | 8.5 | 29.5 | 5.7 |  |
| List of 12 watches | Newest | 18.2 | 2.5 | 6.8 | 22.0 | 8.1 | 37.5 | 4.9 |  |

REASONED. Read "pen faces" and "floor" together as the map without its words. At rest it is 63 to 65% of the screen at 390 and 49 to 51% at 320. In NEW's breeding card at 320 the pen faces are down to 8% of the screen.

---

## 4. FOUND: what breaks when things pile up

| Pile | R13 | NEW |
|---|---|---|
| Kinds of job at rest, 1 to 6 | Card stays 160 px at every size | Card 152 px up to 4 kinds. At 5 kinds it folds into two rows at 360 and 320: +56 px, and **2 pens fewer** in sight |
| 3 production tasks (Gestation 1) | Third one is cut at the edge | All three show; at 320 "Return check" breaks into two lines and the card is 212 px, 34% |
| Jobs on one pig | Chips slide sideways. Whole chips for 1 to 5 jobs, 390: 1, 2, **2, 2, 2**. At 320: 1, 2, **1, 1, 1** | Tabs slide sideways. The tabs also hold Feed and Breed. Whole tabs for 1 to 5 jobs, 390: 3 of 3, 4 of 4, **4 of 5, 4 of 6, 4 of 7**. At 360: 3, 3, 3, 3, 3 |
| 5 tagged pigs in one pen (Sick room C01) | Not in the card: "Select a pig" | Number chips. Card 246 px at 390, **296 px = 48%** at 320 |
| 12 watches | Grouped in 2 rows, closed | 12 rows of 60 px = 720 px in a window of 274: 4.5 rows |
| "1" typed in Gestation 1 | 73 hits, 3.6 rows in sight | **40 hits, the other 33 are left out without a word**, 3.6 rows in sight |
| A pig with nothing due (A04, Farrowing 1) | Card 198 px: "Due in 3 days, Day 112" | Card 138 px with one fact, "Parity 4". The next task is not there |

What reality can bring, from the other reports: **12 things on one stall is legal** (`05-daily-work.md`, section 3.1). A room can have 203 pigs in 206 pens (same file, 3.2). The owner's rule is to never design for a fixed number, and to show none, one, the usual and many (`UM:250`).

---

## 5. The floors, and what a hand and an eye need

### 5.1 Our own rules

| Rule | Number | Source |
|---|---|---|
| Text acted on | at least 13 px | `FL:14`, `DS:98` |
| Quiet text | at least 11 px | `FL:15`, `DS:98` |
| Footer and dock keys | 56 px high | `FL:19`, `ux/design-system/tokens.css:137` |
| Every other key | at least 44 | `FL:19`, `DS:63` |
| … but the design system also says | 48 × 48 for every target | `DS:100` |
| Pen tile in the shared pen map | at least 56 × 56, 8 px apart | `components/PenMap/README.md:29, 58` |
| Room under the last key | 28 px, for the home bar | `DS:64`, `tokens.css:85` |
| Contrast | 4.5 to 1, and 7 to 1 for main values | `DS:99` |
| Marks on a pen | up close at most 5, then 4 + "+n". From far at most 2, then 1 + "+n". 20 px each | `UM:244` |
| Greatest height of the card | "The drawer has a max height, so the map always shows." **No number** | `step-room-round10-rulings.md:73` |

The 40% comes from my task text. I found no written ruling with that number.

### 5.2 A key and a finger

1 px is 0.159 mm on Android (160 to the inch) and 0.166 mm on an iPhone 14 (460 dots per inch, 3 dots to a px).

| Key | mm | Compared with studies |
|---|---|---|
| 44 px | 7.0 to 7.3 | Under every number below |
| 48 px | 7.6 to 8.0 | |
| 56 px | 8.9 to 9.3 | About the 9.2 mm found best for one tap with a bare thumb ([Parhi and others, 2006](https://www.microsoft.com/en-us/research/?p=155150)) |
| 63 px | 10 | [Nielsen Norman Group](https://www.nngroup.com/articles/touch-target-size/): 1 cm |
| 100 px wide | 15.9 | Keys above 15.9 × 9.0 mm did better (Gao and Sun, in the [W3C summary](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size)) |
| 126 px | 20 | No more gain above this (Duff, Chen, same summary) |

**These are bare hands.** I found no curve of errors against key size for gloves. One small military study (6 people, search summary only, page not opened) says gloves lower first-try hits.

REASONED. 56 px high is right for the main key, and it should be at least 100 px wide. 44 px is for keys that are used seldom, stand alone, or are a whole row wide. Two 44 px keys side by side that do opposite things are a risk.

### 5.3 Text and distance

People hold a phone about 36 cm away to read a message ([Bababekova and others, 2011](https://pubmed.ncbi.nlm.nih.gov/21499163/)). Arm's length is 50 to 60 cm (my assumption). A capital in our typeface is 0.745 of the text size (measured). The international display standard is widely quoted as 16 minutes of arc at least, 20 to 22 for comfort; [one study](https://link.springer.com/10.1111/opo.13170) that uses the standard set text to 22 to meet it. I did not see the standard itself.

| Text size | At 36 cm | At 50 cm | At 60 cm |
|---|---|---|---|
| 11 px | 12.4′ | 8.9′ | 7.5′ |
| 13 px | **14.7′** | 10.6′ | 8.8′ |
| 15 px | 16.9′ | 12.2′ | 10.2′ |
| 17 px | 19.2′ | 13.8′ | 11.5′ |
| 20 px | 22.6′ | 16.3′ | 13.6′ |
| 24 px | 27.1′ | 19.5′ | 16.3′ |
| **Needed for 16′** | **14.2 px** | **19.7 px** | **23.6 px** |

Sum for one cell: 13 × 0.745 × 0.159 mm = 1.54 mm. 1.54 / 360 = 0.00427 rad = 14.7 minutes.

REASONED. Three steps follow, and they agree with the owner's "size follows hierarchy":

- **20 to 24 px**: the one thing to know at arm's length. One line on a card.
- **15 to 17 px**: what is read to act, phone in hand.
- **11 to 13 px**: names, times and units. Never the only place where something needed is said.

### 5.4 Words in two seconds

Quiet reading is about 238 words a minute ([Brysbaert, 2019](https://www.gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf)), so about 4 words a second and **8 in two seconds**, before any time to find the place. Loose labels are read slower than sentences (REASONED).

| On screen, 390 | Words | Time to read all |
|---|---|---|
| R13 map at rest | 17 | 4 s |
| NEW map at rest | 71 | 18 s |
| NEW pig with 3 jobs, card | 19 | 5 s |
| NEW breeding, card | 25 | 6 s |
| NEW list of 12, card | 47 | 12 s |

REASONED. A map of 14 pens is never read, it is scanned. It can only work if few pens differ from the rest. NEW's heat check at rest has 9 of 14 pens white: then white says nothing about where to go first.

### 5.5 Colours

A rule of thumb quoted in [Healey, 1996](https://www.cs.ubc.ca/sites/default/files/tr/1996/TR-96-10_0.pdf) is no more than five to seven colours at a time. Our kinds of job use five families, and the states of a pen use white, green and amber again. With 6 kinds the palette is full before a single task has started.

---

## 6. The budgets, with the sums

### 6.1 One pen tile (two lanes side by side)

**Width.** The aisle and the edges leave a tile of 158 / 145 / 129 px. Inside its padding: **132 / 121 / 113 px** (measured in NEW at 390 and 320; 360 is taken as 12 px a side).

**Height.** Tag 17 px on a 20 px line + state on a 16 px line + 8 + 8 = **52 px**. With a 5 px gap the step is **57 px**. One line alone: 44 px, step 48.

**First line.** Tag 42 + gap 6 + pen code 27 + gap 6 = 81. Left for marks: 51 / 40 / 34 px. A mark is 20 px plus 4: **2 / 1 / 1 marks**. NEW squeezes in 2 at 320 by making them smaller. If only one of the two names stands there, it is 3 / 3 / 2. On a line of their own it is 5 / 5 / 4, and the tile grows by 24 px. This is the same as the owner's five up close and two from far.

**Second line, letters.** Wide words such as "Heat due tomorrow" take 7.2 px a letter at 13 px, 7.75 at 14 and 8.3 at 15.

| | 390 | 360 | 320 |
|---|---|---|---|
| 13 px | 18 | 16 | **15** |
| 14 px | 17 | 15 | 14 |
| 15 px | 15 | 14 | **13** |

**Which words fit 113 px** (measured, 13 px, middle weight)

| Fits | px | Does not fit | px |
|---|---|---|---|
| 2nd in 23 h | 65 | Heat due tomorrow | 121 |
| Weaned 5 d | 73 | Gate does not close | 125 |
| Off feed · day 1 | 93 | 2nd mating due now | 125 |
| Ready to breed | 95 | Pregnancy check due | 134 |
| Signs yesterday | 99 | Next: Return check, Thu | 145 |
| Mating 2 at 08:44 | 108 | 1 not pregnant · 13 to check | 166 |
| 2nd mating in 23 h | 110 | | |

> **Budget, pen tile:** 52 px or taller, step 57. **2 lines. 3 facts** (who, where, how she is) **and marks.** Marks 20 px: 2 at 390, 1 at 360 and 320, then "+n". State at most **13 letters**, never over 15. **1 key**, the tile itself. **1 ground colour** for the state, and the marks' own colours.

**Rows of pens in sight** over a 40% card, with 88 px of top and a 48 px floating row: 844 − 88 − 338 − 48 = 370; 740 → 308; 640 → 248. At a step of 57: **6 / 5 / 4 rows, so 12 / 10 / 8 pens.** The least a worker needs is her own row and one on each side: 3 × 57 = 171 px. NEW is under that at 320 in breeding (151), in lists (138) and in Record (156). R13 is under it in Record (101).

### 6.2 The open card, at most 40% of the screen

| | 844 | 740 | 640 |
|---|---|---|---|
| 40% | 338 | 296 | 256 |
| − top padding 10, arrow keys 56 + 8, bottom 28 (`DS:64`) = 102 | **236** | **194** | **154** |
| The plain card: top row 44 + 8, headline 28, line 21, gap 12, keys 56 = **169** | 67 left | 25 left | **15 short** |
| What the rest is good for | one block of at most 52, with its gap | one more line of 21 | nothing. The line under the headline has to go: 148, 6 left |

With an iPhone's 34 px home bar ([390×844: 47 at the top, 34 at the bottom](https://useyourloaf.com/blog/iphone-13-screen-sizes/)) each of these loses 6 more.

**Letters**

| | 390 (350 px) | 360 (320 px) | 320 (280 px) |
|---|---|---|---|
| Headline, 20 px, 11.0 a letter when wide | 31 | 29 | **25** |
| Line, 15 px, 8.3 | 42 | 38 | **33** |
| 1 key, 16 px, 8.8, padding 32 | 36 | 32 | 28 |
| 2 keys, each 171 / 156 / 136 px | 15 | 14 | **11** |
| 3 keys, each 111 / 101 / 88 px | 9 | 8 | **7** |

Three keys at 320 are 88 px = 14 mm wide, under the 15.9 mm above. "Temperature" (11 letters) does not fit as one of three even keys at any size. NEW makes the three keys unequal: 133, 74 and 128 px.

**How many things can stand in a card as rows?** Inside, less the top row 52, in steps of 48: 844 → 184 / 48 = 3; 740 → 142 / 48 = 2; 640 → 102 / 48 = 2. So a card can **show** 2 or 3 things, and must **count** the rest.

> **Budget, open card:** at most 40%, and 3 rows of pens stay in sight. **1 headline of at most 25 letters**, 20 to 24 px. **1 line of at most 33 letters**; none at 640. **1 row of answer keys, 2 keys** of at most 11 letters; 3 only at 7 letters or fewer. **At most 8 keys** in the card: 2 arrows, her number, 2 answers, 3 in the top row. **At most 8 facts, and the first 8 words must be enough to act.** **2 colour families**: the state, and the green of the key. **No boxes** but the keys and at most one block. More than 3 jobs: a number and a list, never something cut at the edge.

### 6.3 The card at rest

One kind of job needs 44 + 4 px. Beside a plus key (46 + 8) there is room for **6 / 5 / 4 kinds** in one row, without it 7 / 6 / 5. NEW needs a second row at 5 kinds on 360 because its keys are wider than 44. A second row costs 56 px, two pens. The names must fit 44 px: "Watch" is 42 px at 13 px, so 5 or 6 letters is the end. Two production tasks side by side are 171 / 156 / 136 px: at 320 that is (136 − 28) / 8.8 = 12 letters, and "Pregnancy check" has 15. Three are 111 / 101 / 88 px: 7 letters at 320.

> **Budget, rest:** at most **170 px**. **1 row of kinds**, 4 at 320 and 6 at 390, then "+n". **1 row of production tasks**, 2 side by side. More of either is a list, not another row. At most 1 word of warning per task.

### 6.4 A list row, and a list

**Height.** Title 16 px on a 22 px line + 18 px line + 2 × 10 = **60 px**. One line only: 48. The design system's own row is 68 at least (`tokens.css:139`) and its chooser row 56 (`:140`).

**Width.** 350 / 320 / 280, less the pen or tag 48 + 12 and an arrow or tick 24: **266 / 236 / 196 px**. Title: 30 / 26 / **22 letters**. Second line: 36 / 32 / **27**.

| Rows of 60 px | 390 | 360 | 320 |
|---|---|---|---|
| In a 40% card, under the row of kinds (40% − 8 − 10 − 70) | 250 → 4 | 208 → 3 | 168 → 2 |
| On a full page (screen − top 88 − 12 − 28) | 716 → 11 | 612 → 10 | 512 → 8 |
| 12 rows = 720 px, in full pages | 1.0 | 1.2 | 1.4 |

> **Budget, row:** 60 px. **2 lines. 4 facts** (where, who, what, one detail). Title at most 22 letters. **1 key**: the row, or a tick of 44, not both. **1 mark, 1 colour.** **A list with more than 2 rows does not fit a card on every phone.** Say how many there are, and never leave rows out without saying so.

### 6.5 Inside a pen: 10 stalls and the loose pigs

**Space.** Top 88, a small card 163, floating row 48: leaves 545 / 441 / 341. The pen's own heading or tabs: 56. **Left: 489 / 385 / 285.** (A home bar takes 8 to 20 more.)

**Stalls.** 5 side by side: (358 − 20) / 5 = 68 / 62 / 54 px wide. Slot number, tag, state: 62 px high. "Bred 20 d" is 55 px and needs a stall of at least 63 px. It breaks into two lines at 360 and 320, and the stall is then 78 px. Letters that fit on one line: 8 / 7 / **6**. Two rows of stalls with gaps: 140 / 172 / 172.

**A loose pig.** Tag 20 + state 16 + 16 = 52, step 58. Three side by side: 115 / 105 / 92 px, state at most 14 / 12 / **11 letters**. Four side by side: 85 / 78 / 68 px, tag and a mark only, step 50.

| Loose pigs in sight | 390 | 360 | 320 |
|---|---|---|---|
| Together with the 10 stalls, 3 side by side | 6 rows = **18** | 3 = **9** | 1 = **3** |
| Alone, 3 side by side | 8 rows = **24** | 6 = **18** | 4 = **12** |
| Alone, 2 side by side (as in the built Android app, 64 high there) | 16 | 12 | 8 |
| Alone, tag only, 4 side by side | 36 | 28 | 20 |
| Tag only, 44 × 44, no gap to spare | 63 | 42 | 25 |

**Screens needed, loose pigs alone, 3 side by side** (rows × 58 / space left)

| Loose | Rows | px | 390 | 360 | 320 |
|---|---|---|---|---|---|
| 6 | 2 | 116 | fits | fits | fits |
| 14 | 5 | 290 | fits | fits | 1.0, just over |
| 30 | 10 | 580 | 1.2 | 1.5 | 2.0 |
| 50 | 17 | 986 | 2.0 | 2.6 | 3.5 |

Even the 63 on the big phone are 50 loose four-digit numbers with nothing said about any of them. REASONED: a loose pig has no fixed place, so her place in the grid helps nobody. Past one screen, drawing more tiles does not help. What helps is order (those with something to do first), a count, and a way to go straight to one pig.

> **Budget, pen:** 1 heading of 56 px, with the number in stalls and the number loose. Stalls and loose pigs share a screen only up to **3 loose at 320, 9 at 360, 18 at 390**. Loose alone: **12 / 18 / 24** at once. Tile: **2 facts and 1 mark**, state at most **11 letters**; in a stall **6**. **1 key** a tile. Over one screen: the number out of sight must be written.

### 6.6 Finish sheet

Handle 24 + title 60 + gap 24 + rows + gap 24 + foot 101 = **233 + 60 for each row**.

| Rows | px | 844 | 740 | 640 |
|---|---|---|---|---|
| 1 (today) | 293 | 35% | 40% | 46% |
| 3 | 413 | 49% | 56% | 65% |
| 5 | 533 | 63% | 72% | 83% |
| 9 (Service 1: 9 sows expected in heat) | 773 | 92% | 104% | 121% |

> **Budget, finish:** at most 70% of the screen: **5 / 4 / 3 rows**, then "and n more" with a way in. **2 keys** (finish, close) and the rows. Title at most **20 letters** (`DS:163`, the title shares its line with the corner keys). "Finish heat check?" is 18. "Finish morning heat check?" is 26, so the word morning needs a second line or its own place. **At most 8 words before the rows.**

### 6.7 Search

Top 48 + title 58 + field 50 with its gaps = the first row starts at 172. The keyboard is **not drawn** in either prototype. If it is 260 to 336 px high (my assumption, no source found), the rows of 60 px that are left: 5 to 6 / 3 to 5 / **2 to 3**. At 640 the sheet ends at 404 and a keyboard of 260 starts at 380: the last row is under it.

> **Budget, search:** plan for **3 results in sight** on the small phone. Row: pen, tag, state, 1 mark. **1 field, 1 clear, 1 close, 1 scan.** Say how many were found.

### 6.8 Result, task at rest, header

| Surface | Now | Budget |
|---|---|---|
| **Result card** | R13 234 to 263 px, NEW 274 to 278 px, 7 to 9 facts, 10 to 15 words | Not taller than the card it replaces, so nothing jumps. 1 result of at most 25 letters, 1 line, Undo, **1 next key** |
| **Task at rest** | R13 117 px, NEW 157 px, 5 or 6 facts | At most 170 px. Name, how far, what is left: **3 facts**. Finish and one way on |
| **Header** | R13 85 px, NEW 88 px | At most **88 px with the status bar** (the owner asked for less than round 8's 150, `OPEN.md:261`). Room name at most 15 letters at 320: 320 − edges 20 − small map 46 − gap 8 − one more key 52 − arrow and padding 48 = 146, at 9.4 a letter. 1 line. At most 3 keys |

---

## 7. The hard budgets on one page

Set by 320×640 unless it says otherwise.

| Surface | Height | Lines | Facts | Keys | Colour families | Letters |
|---|---|---|---|---|---|---|
| Header with status bar | ≤ 88 | 1 | 2 | ≤ 3 | 0 | 15 |
| Map left in sight | ≥ 171 (3 rows) | | | | all the map together ≤ 5, white and grey not counted | |
| Pen tile | ≥ 52, step 57 | 2 | 3 + 1 to 2 marks | 1 | 1 ground + marks | state 13, never over 15 |
| Stall in a pen | 62; 78 if the state wraps | 2 + slot number | 2 + 1 mark | 1 | 1 | state 6 |
| Loose pig in a pen | ≥ 52, step 58 | 2 | 2 + 1 mark | 1 | 1 | state 11 |
| Card at rest | ≤ 170 | 2 rows | 4 kinds + 2 tasks | ≤ 7 | the kinds' own | kind 5 or 6, task 12 |
| Open card | ≤ 40% | headline + 1 (none at 640) + keys | ≤ 8 | ≤ 8, of which 2 answers | 2 | 25 / 33 / key 11 |
| Extra block in it | ≤ 52, only on 844 | 2 | 3 | 1 | 1 | |
| List row | 60 | 2 | 4 | 1 | 1 | 22 / 27 |
| List in a card | ≤ 40% | 2 rows | | | | more goes to a page |
| Full-page list | | 8 / 10 / 11 rows | | | | |
| Finish sheet | ≤ 70% | 3 rows, then "n more" | ≤ 8 words first | 2 + rows | 1 | title 20 |
| Search | above the keyboard | 3 rows | 4 a row | 4 + rows | 1 | |
| Floating row | ≤ 48 | 1 | 1 | ≤ 2 | 0 | |

**Chinese** takes a full square for each sign, so at 320 the same places hold: pen state 113 / 15 = **7**, headline 280 / 20 = **14**, line 280 / 15 = **18**, one of two keys 104 / 16 = **6**. This is arithmetic only. No Chinese screen was measured.

**Whole screen:** at most 11 keys outside the map (8 in the card, 3 above). Text in at most 4 sizes: 20 to 24, 17, 15, 13. Today the main screens have 4 to 8.

**How today's screens stand against this**

| Budget | R13 | NEW |
|---|---|---|
| Open card ≤ 40% on every phone | No. Fails at 320 for a pig with jobs, breeding, farrowing, results; processing fails at 360 too | No. The same at 320. At 360 breeding, farrowing, processing and all lists fail. At 390 two of the three lists fail |
| First 8 words are enough | No: batch, parity and "Profile" come first | Nearly: tab names come first, then the headline |
| Nothing cut at the edge | No, from 3 jobs | No, from 3 jobs, or 2 at 360 |
| ≤ 8 facts in the card of a pig | 6 to 11 | 5 to 13 |
| ≤ 8 keys in the card of a pig | 5 to 9 | 6 to 13 |
| 3 rows of pens stay | All but Record at 320 | Fails at 320 in breeding, lists, Record |
| Loose pigs out of sight are counted | Yes: "10 stalls · 50 loose" | No |

---

## 8. Where our own rules pull against each other

1. **40% against the four-part card at 640.** 169 px do not go into 154. Either the line goes, or the top row and the arrow bar become one, or the card may be 42% on the smallest phone. The breeding card needs its dose in sight, so it cannot simply lose the line. *Owner's call.*
2. **44 or 48 px.** `FL:19` and `DS:63` say 44. `DS:100` says 48 for every target. With 48, the kinds row at 320 holds 4, or 3 beside a plus key: (280 − 54 + 4) / 52 = 4.4, so 4 still fits. The top row of the card grows by 4 px and is then 19 px short at 640.
3. **A pen tile of 56 × 56 with 8 px gaps** (`PenMap/README.md:29`) against the room map's tiles. They are drawn 1 px apart in R13 and 6 px in NEW, and the areas that take a tap touch each other. At 320 they are 46 px high in R13 and 53 in NEW. The strip of the next pen in NEW is 44.
4. **"Every pig keeps a status line"** and **"icons for everything, up to about six"** (`UM:238`) do not both fit in 52 px. A line of marks adds 24 px, which costs 2 rows of pens at 390 (370 / 81 = 4 in place of 6).
5. **28 px under the last key** (`DS:64`) against 20 px in both prototypes. On an iPhone the arrow keys reach 14 px into the home bar's 34 px.
6. **Keys at the thumb, text at the eye.** Two arrow keys of 56 px are 22% of the 40% card at 640. They are always there, also when nobody steps.

---

## 9. UNKNOWN

**Only a farmer can say**
- Which phones are used, and how large the text is set. 320×640 decides most of these budgets. If nobody has one, the open card gets 40 px more. If people use larger text, all letter counts drop by the same share.
- At what distance the phone is really read: in the hand, in a holder, on a trolley.
- What gloves: thin rubber or thick. Whether wet gloves work on the glass at all.
- How often a pig really has more than 2 things at once, and how often a pen has more than 14 loose pigs.
- Whether a worker looks for a pen by its code or by where it is. That decides which name may be big.

**Needs a test**
- Error rates for keys of 44, 56 and 64 px in gloves. I found no study to lean on.
- How fast loose labels are read in barn light.
- The real height of the keyboard on the phones in use.

**Needs the owner**
- Is 40% the limit? I found "a max height", and no number.
- What gives way at 640 (point 1 of section 8).

---

## 10. Limits of this report

- Counting facts, boxes and colour families is done by a script. Two people could count one or two differently. Compare states with each other, not with a number elsewhere.
- "Readable" says the text is whole and uncovered. It does not say a worker can read it in a barn.
- Tiles that belong to pens drawn far off screen are not counted; the map draws only what is near.
- The invented jobs all sit on one stall in Service 1. Other pigs will have other words of other lengths.
- Glove, standard and keyboard numbers are the weak ones: two come from search summaries, one is assumed. They are marked where they stand.

---

## Appendix A. Every state, three sizes

Card height is from the top of the card or sheet to the bottom of the screen. Map left: from the top row to the card, and in brackets clear of the floating row. "Of n" is what the map draws at 390, not the whole room. Facts, words, keys, boxes and colours are at 390.

### Round 13

| State | Card or sheet height, share of screen | Map left (clear of the floating row) | Pens or pigs readable / in reach by scrolling | Facts, words, keys in the card | Boxes card+top / map | Colour families |
|---|---|---|---|---|---|---|
| Room at rest (5 kinds) | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 15, 20, 7 | 9 / 22 | 5 |
| 1 kind | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 7, 12, 3 | 8 / 20 | 2 |
| 2 kinds | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 9, 14, 4 | 8 / 21 | 3 |
| 3 kinds | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 11, 16, 5 | 8 / 22 | 4 |
| 4 kinds | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 13, 18, 6 | 8 / 22 | 4 |
| 5 kinds | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 15, 20, 7 | 8 / 22 | 5 |
| 6 kinds | 169 (20%) / 169 (23%) / 169 (26%) | 590 (532) / 486 (428) / 386 (328) | 16 / 14 / 10 of 32 | 17, 22, 8 | 8 / 23 | 5 |
| Pig, only a production task | 206 (24%) / 210 (28%) / 212 (33%) | 553 (495) / 445 (387) / 343 (285) | 8 / 6 / 6 of 24 | 7, 12, 5 | 12 / 13 | 1 |
| Pig, 0 small jobs | 207 (25%) / 207 (28%) / 233 (36%) | 552 (494) / 448 (390) / 322 (264) | 8 / 8 / 6 of 20 | 8, 16, 5 | 12 / 11 | 1 |
| Pig, 1 job | 273 (32%) / 273 (37%) / 299 (47%) | 486 (428) / 382 (324) / 256 (198) | 8 / 6 / 4 of 16 | 10, 21, 6 | 14 / 14 | 2 |
| Pig, 2 jobs | 273 (32%) / 273 (37%) / 299 (47%) | 486 (428) / 382 (324) / 256 (198) | 8 / 6 / 4 of 16 | 11, 24, 7 | 15 / 15 | 3 |
| Pig, 3 jobs | 273 (32%) / 273 (37%) / 299 (47%) | 486 (428) / 382 (324) / 256 (198) | 8 / 6 / 4 of 16 | 11, 24, 8 | 16 / 15 | 3 |
| Pig, 4 jobs | 273 (32%) / 273 (37%) / 299 (47%) | 486 (428) / 382 (324) / 256 (198) | 8 / 6 / 4 of 16 | 11, 24, 8 | 16 / 15 | 3 |
| Pig, 5 jobs | 273 (32%) / 273 (37%) / 299 (47%) | 486 (428) / 382 (324) / 256 (198) | 8 / 6 / 4 of 16 | 10, 21, 8 | 16 / 15 | 4 |
| Pen, 8 in stalls + 2 loose | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 10 / 10 / 10 of 12 | 3, 7, 3 | 9 / 13 | 1 |
| Pen, 14 loose | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 14 / 12 / 9 of 14 | 3, 7, 3 | 9 / 15 | 1 |
| Pen, 10 stalls + 6 | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 16 / 16 / 11 of 16 | 3, 7, 3 | 9 / 17 | 1 |
| Pen, 10 stalls + 14 | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 17 / 14 / 11 of 24 | 3, 7, 3 | 9 / 15 | 1 |
| Pen, 10 stalls + 30 | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 17 / 14 / 11 of 40 | 3, 7, 3 | 9 / 17 | 1 |
| Pen, 10 stalls + 50 | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 17 / 14 / 11 of 60 | 3, 7, 3 | 9 / 17 | 1 |
| Pen, 50 loose | 166 (20%) / 166 (22%) / 166 (26%) | 593 (535) / 489 (431) / 389 (331) | 15 / 12 / 9 of 50 | 3, 7, 3 | 9 / 15 | 1 |
| Pig inside a pen | 206 (24%) / 210 (28%) / 212 (33%) | 553 (495) / 445 (387) / 343 (285) | 10 / 10 / 6 of 12 | 9, 16, 5 | 10 / 13 | 1 |
| Heat check at rest | 126 (15%) / 126 (17%) / 126 (20%) | 633 (575) / 529 (471) / 429 (371) | 18 / 14 / 12 of 36 | 6, 16, 1 | 10 / 18 | 1 |
| Breeding at rest | 126 (15%) / 126 (17%) / 126 (20%) | 633 (575) / 529 (471) / 429 (371) | 18 / 14 / 12 of 36 | 6, 12, 1 | 9 / 9 | 1 |
| Pig in heat check | 235 (28%) / 235 (32%) / 235 (37%) | 524 (466) / 420 (362) / 320 (262) | 10 / 8 / 6 of 20 | 6, 10, 5 | 12 / 6 | 2 |
| Watched pig in return check | 269 (32%) / 269 (36%) / 263 (41%) | 490 (432) / 386 (328) / 292 (234) | 10 / 8 / 6 of 20 | 7, 14, 6 | 13 / 5 | 3 |
| Pig in breeding | 265 (31%) / 265 (36%) / 265 (41%) | 494 (436) / 390 (332) / 290 (232) | 10 / 8 / 6 of 20 | 10, 19, 6 | 12 / 7 | 1 |
| Sow farrowing | 285 (34%) / 285 (39%) / 285 (45%) | 474 (416) / 370 (312) / 270 (212) | 6 / 6 / 4 of 6 | 7, 11, 6 | 14 / 5 | 1 |
| Piglet processing | 311 (37%) / 311 (42%) / 311 (49%) | 448 (390) / 344 (286) / 244 (186) | 6 / 4 / 4 of 6 | 10, 17, 9 | 17 / 4 | 1 |
| Pig in pregnancy check | 210 (25%) / 210 (28%) / 210 (33%) | 549 (491) / 445 (387) / 345 (287) | 12 / 9 / 6 of 14 | 6, 9, 6 | 11 / 13 | 3 |
| Result, in heat | 272 (32%) / 272 (37%) / 272 (42%) | 487 (429) / 383 (325) / 283 (225) | 10 / 8 / 6 of 20 | 7, 10, 5 | 13 / 6 | 1 |
| Result, mated | 243 (29%) / 243 (33%) / 261 (41%) | 516 (458) / 412 (354) / 294 (236) | 10 / 8 / 6 of 20 | 8, 13, 5 | 12 / 7 | 1 |
| List of 12 watches | 237 (28%) / 237 (32%) / 237 (37%) | 522 (464) / 418 (360) / 318 (260) | 14 / 10 / 8 of 28 | 18, 28, 5 | 13 / 9 | 3 |
| List of 5 doses | 237 (28%) / 237 (32%) / 237 (37%) | 522 (464) / 418 (360) / 318 (260) | 5 / 5 / 4 of 5 | 13, 18, 4 | 11 / 7 | 3 |
| List of 2 feed changes | 233 (28%) / 233 (31%) / 233 (36%) | 526 (468) / 422 (364) / 322 (264) | 14 / 10 / 8 of 34 | 20, 32, 8 | 12 / 5 | 5 |
| Finish sheet | 295 (35%) / 295 (40%) / 295 (46%) | dimmed | none, dimmed | 3, 12, 2 | 6 / 0 | 1 |
| Search, empty | 164 (19%) / 164 (22%) / 164 (26%) | dimmed | none, dimmed | 2, 8, 2 | 3 / 0 | 1 |
| Search, "1" typed | 356 (42%) / 356 (48%) / 356 (56%) | dimmed | none, dimmed | 12, 22, 6 | 13 / 0 | 1 |
| Record sheet | 396 (47%) / 396 (54%) / 396 (62%) | 363 (305) / 259 (201) / 159 (101) | 6 / 4 / 2 of 16 | 13, 18, 10 | 18 / 13 | 5 |
| Temperature form | 610 (72%) / 610 (82%) / 544 (85%) | dimmed | none, dimmed | 18, 24, 16 | 19 / 0 | 1 |

### Newest prototype

| State | Card or sheet height, share of screen | Map left (clear of the floating row) | Pens or pigs readable / in reach by scrolling | Facts, words, keys in the card | Boxes card+top / map | Colour families |
|---|---|---|---|---|---|---|
| Room at rest (5 kinds) | 160 (19%) / 216 (29%) / 216 (34%) | 596 (548) / 436 (388) / 336 (288) | 14 / 10 / 8 of 28 | 15, 19, 8 | 18 / 17 | 5 |
| 1 kind | 160 (19%) / 160 (22%) / 165 (26%) | 596 (548) / 492 (444) / 387 (339) | 14 / 12 / 10 of 28 | 7, 11, 4 | 9 / 10 | 2 |
| 2 kinds | 160 (19%) / 160 (22%) / 165 (26%) | 596 (548) / 492 (444) / 387 (339) | 14 / 12 / 10 of 28 | 9, 13, 5 | 11 / 11 | 3 |
| 3 kinds | 160 (19%) / 160 (22%) / 165 (26%) | 596 (548) / 492 (444) / 387 (339) | 14 / 12 / 10 of 28 | 11, 15, 6 | 13 / 12 | 4 |
| 4 kinds | 160 (19%) / 160 (22%) / 160 (25%) | 596 (548) / 492 (444) / 392 (344) | 14 / 12 / 10 of 28 | 13, 17, 7 | 15 / 18 | 4 |
| 5 kinds | 160 (19%) / 216 (29%) / 216 (34%) | 596 (548) / 436 (388) / 336 (288) | 14 / 10 / 8 of 28 | 15, 19, 8 | 17 / 18 | 5 |
| 6 kinds | 160 (19%) / 210 (28%) / 210 (33%) | 596 (548) / 442 (394) / 342 (294) | 14 / 10 / 8 of 28 | 17, 21, 9 | 19 / 19 | 5 |
| Pig, only a production task | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 12 / 10 / 6 of 30 | 5, 11, 6 | 12 / 7 | 1 |
| Pig, 0 small jobs | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 12 / 10 / 8 of 24 | 5, 10, 6 | 11 / 8 | 2 |
| Pig, 1 job | 269 (32%) / 273 (37%) / 273 (43%) | 487 (439) / 379 (331) / 279 (231) | 10 / 8 / 8 of 24 | 10, 17, 10 | 15 / 8 | 2 |
| Pig, 2 jobs | 273 (32%) / 273 (37%) / 273 (43%) | 483 (435) / 379 (331) / 279 (231) | 10 / 8 / 8 of 24 | 9, 15, 9 | 14 / 9 | 3 |
| Pig, 3 jobs | 273 (32%) / 273 (37%) / 273 (43%) | 483 (435) / 379 (331) / 279 (231) | 10 / 8 / 8 of 24 | 11, 19, 11 | 16 / 9 | 3 |
| Pig, 4 jobs | 273 (32%) / 273 (37%) / 273 (43%) | 483 (435) / 379 (331) / 279 (231) | 10 / 8 / 8 of 24 | 11, 20, 12 | 17 / 9 | 3 |
| Pig, 5 jobs | 273 (32%) / 273 (37%) / 273 (43%) | 483 (435) / 379 (331) / 279 (231) | 10 / 8 / 8 of 24 | 11, 20, 13 | 18 / 9 | 4 |
| Pen, 8 in stalls + 2 loose | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 11 / 11 / 11 of 13 | 5, 13, 5 | 10 / 23 | 2 |
| Pen, 14 loose | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 15 / 15 / 13 of 15 | 5, 12, 5 | 10 / 25 | 2 |
| Pen, 10 stalls + 6 | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 17 / 17 / 12 of 17 | 5, 13, 5 | 10 / 27 | 2 |
| Pen, 10 stalls + 14 | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 20 / 18 / 14 of 25 | 5, 13, 5 | 10 / 29 | 2 |
| Pen, 10 stalls + 30 | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 23 / 18 / 14 of 41 | 5, 13, 5 | 10 / 30 | 2 |
| Pen, 10 stalls + 50 | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 23 / 18 / 14 of 61 | 5, 13, 5 | 10 / 27 | 2 |
| Pen, 50 loose | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 22 / 18 / 13 of 51 | 5, 12, 5 | 10 / 25 | 2 |
| Pig inside a pen | 171 (20%) / 171 (23%) / 171 (27%) | 585 (537) / 481 (433) / 381 (333) | 11 / 11 / 10 of 13 | 6, 13, 6 | 10 / 23 | 2 |
| Heat check at rest | 165 (20%) / 165 (22%) / 165 (26%) | 591 (543) / 487 (439) / 387 (339) | 14 / 12 / 10 of 28 | 6, 15, 4 | 11 / 16 | 3 |
| Breeding at rest | 165 (20%) / 165 (22%) / 165 (26%) | 591 (543) / 487 (439) / 387 (339) | 14 / 12 / 10 of 28 | 5, 10, 4 | 10 / 16 | 4 |
| Pig in heat check | 239 (28%) / 239 (32%) / 258 (40%) | 517 (469) / 413 (365) / 294 (246) | 14 / 12 / 8 of 28 | 8, 16, 7 | 13 / 15 | 4 |
| Watched pig in return check | 239 (28%) / 241 (33%) / 241 (38%) | 517 (469) / 411 (363) / 311 (263) | 14 / 10 / 8 of 28 | 8, 13, 9 | 15 / 7 | 3 |
| Pig in breeding | 337 (40%) / 353 (48%) / 353 (55%) | 419 (371) / 299 (251) / 199 (151) | 10 / 8 / 4 of 20 | 13, 25, 10 | 16 / 13 | 3 |
| Sow farrowing | 307 (36%) / 307 (41%) / 307 (48%) | 449 (401) / 345 (297) / 245 (197) | 8 / 7 / 6 of 10 | 7, 10, 8 | 15 / 13 | 2 |
| Piglet processing | 307 (36%) / 311 (42%) / 311 (49%) | 449 (401) / 341 (293) / 241 (193) | 10 / 8 / 4 of 10 | 12, 21, 13 | 19 / 13 | 2 |
| Pig in pregnancy check | 239 (28%) / 239 (32%) / 241 (38%) | 517 (464) / 413 (360) / 311 (260) | 15 / 14 / 10 of 15 | 8, 14, 8 | 12 / 25 | 3 |
| Result, in heat | 282 (33%) / 286 (39%) / 286 (45%) | 474 (426) / 366 (318) / 266 (218) | 12 / 10 / 6 of 24 | 8, 12, 9 | 18 / 14 | 3 |
| Result, mated | 286 (34%) / 290 (39%) / 290 (45%) | 470 (422) / 362 (314) / 262 (214) | 12 / 10 / 6 of 24 | 9, 15, 9 | 16 / 14 | 3 |
| List of 12 watches | 374 (44%) / 374 (51%) / 366 (57%) | 382 (334) / 278 (230) / 186 (138) | 8 / 4 / 2 of 16 | 29, 47, 9 | 17 / 7 | 3 |
| List of 5 doses | 374 (44%) / 374 (51%) / 366 (57%) | 382 (334) / 278 (230) / 186 (138) | 4 / 4 / 2 of 4 | 26, 52, 8 | 14 / 8 | 3 |
| List of 2 feed changes | 325 (39%) / 375 (51%) / 366 (57%) | 431 (383) / 277 (229) / 186 (138) | 8 / 4 / 2 of 24 | 25, 44, 11 | 21 / 7 | 5 |
| Finish sheet | 295 (35%) / 295 (40%) / 295 (46%) | dimmed | none, dimmed | 4, 17, 2 | 6 / 0 | 1 |
| Search, empty | 164 (19%) / 164 (22%) / 164 (26%) | dimmed | none, dimmed | 2, 8, 2 | 3 / 0 | 1 |
| Search, "1" typed | 356 (42%) / 356 (48%) / 356 (56%) | dimmed | none, dimmed | 12, 21, 6 | 15 / 0 | 2 |
| Record sheet | 360 (43%) / 360 (49%) / 360 (56%) | 360 (360) / 256 (256) / 156 (156) | 10 / 8 / 6 of 24 | 14, 19, 12 | 15 / 12 | 5 |
| Temperature form | 610 (72%) / 610 (82%) / 544 (85%) | dimmed | none, dimmed | 18, 24, 16 | 19 / 0 | 1 |

### Text sizes at 390, round 13

| State | On the map | In card, header, floating row |
|---|---|---|
| Room at rest (5 kinds) | 13 px × 1, 15 px × 16 | 13 px × 8, 15 px × 2, 16 px × 7, 17 px × 1 |
| Pig, 3 jobs | 13 px × 16, 19 px × 8 | 13 px × 1, 14 px × 6, 15 px × 2, 17 px × 1, 20 px × 2 |
| Pen, 10 stalls + 14 | 13 px × 19, 14 px × 1, 15 px × 6, 18 px × 9 | 15 px × 2, 16 px × 1, 17 px × 3 |
| Pig in breeding | 13 px × 18, 19 px × 10 | 13 px × 1, 14 px × 2, 15 px × 3, 17 px × 2, 18 px × 1, 20 px × 1, 23 px × 1 |
| List of 12 watches | 13 px × 1, 15 px × 14 | 13 px × 6, 14 px × 2, 15 px × 3, 16 px × 4, 17 px × 2 |

### Text sizes at 390, newest prototype

| State | On the map | In card, header, floating row |
|---|---|---|
| Room at rest (5 kinds) | 13 px × 29, 17 px × 14 | 13 px × 3, 14 px × 5, 15 px × 7, 16 px × 2, 17 px × 1 |
| Pig, 3 jobs | 13 px × 24, 17 px × 11 | 13 px × 4, 15 px × 3, 16 px × 3, 17 px × 1, 20 px × 1, 21 px × 1 |
| Pen, 10 stalls + 14 | 12 px × 5, 13 px × 19, 14 px × 1, 15 px × 1, 16 px × 5, 17 px × 15 | 14 px × 1, 15 px × 3, 17 px × 1, 20 px × 1 |
| Pig in breeding | 13 px × 20, 17 px × 10 | 14 px × 1, 15 px × 5, 16 px × 4, 17 px × 2, 20 px × 1, 21 px × 1 |
| List of 12 watches | 13 px × 17, 17 px × 8 | 13 px × 3, 14 px × 8, 15 px × 5, 16 px × 11, 17 px × 1 |
