# What was tried, and what came of it

One row per step of the canvas "Pen drawer, step by step", 25 and 26 December 2026. Every page is still on the canvas.

| Step | What it was | What the owner said | What it taught |
|---|---|---|---|
| Before | Twelve directions for the whole drawer, then "The header is the key" | Picked it, and the gray one | The order of reading matters more than one fixed place for the main key |
| 1 | What the header of the heat check says, several versions | **Picked version D**, "sort of like a clean widget … each task gets its own widget like look" | Testers had rated D lowest, and I had thrown it out. The owner liked exactly that one |
| 2 | One widget for every task, all in one fixed frame | The name and the key stay the same, the rest is "case to case"; the piglet card is "way too much information really crammed" | A fixed line under the title was one step too much. Rank, cut, give air, only then more height |
| 3 | A task that is not due | "it's just a black part"; then, on cards of words, "there is no design to it, it's just a bunch of text" | The wait itself can be the picture |
| 4 and 5 | 81 free ideas by two models, and what each chose | "most of these are really gimmicky and its designs don't help improve understanding" | Asking for many different ideas rewards novelty, not understanding |
| 6 | The week, the line, the lanes | "what is the purpose of putting a calendar thing here?" | The header is about this sow, not about the schedule of the task |
| 7 | What matters most, per task, with Return as the example | Not ruled on; the owner set the order: information, then agents, another model last | The settled facts are in `design/info/INFO.md` |
| 8 | Nine cards from those facts | "why is there no cases for waiting"; "not just piling on text" | Waiting is a state. Readers understand words well, so reading tests alone push every design back to text |
| 9 | All 92 states, one invented form per task | "very gimmicky, I don't understand what is going on" | It replaced the version they had picked. Coloured shapes needed a key. Nobody had compared it with D |
| 10 | Clean D with one picture from real widgets | "really scuffed … it just looks cheap" | The facts and pictures were accepted, the finish was not |
| 11 | The same, redrawn by Apple's guide only | Waiting for the answer | See below |

## What made step 10 look cheap

- The key stood on a margin of its own (8 px), the text on another (22 px).
- A heavy title of 32 px beside a wide block of a key.
- The mark for today and the key had the same dark shape.
- Pairs of label and value all had one weight, so nothing led.
- Boxes in a box, with bevels below.
- The typeface has narrow word spaces, so words ran together, and its figures of equal width give the 1 a foot.

The rules that mend it are in the comment at the top of `design/h/set.cjs`.

## How step 11 was tested

Pairs of old and new without labels, the order mixed, shown to fresh AI judges in three roles (owner, barn worker, iOS designer), seven screens each.

- **Round 1** looked better but was slower to understand in Breeding, Farrowing and Piglet processing: the pictures had lost their named ends.
- **Round 2** kept the finish and brought the named ends back: better made on 21 of 21, never slower.
- **Round 3** mended what the judges and a check of all dates still found. It was measured and looked at, but not judged again.

All of these are AI judges. They tell which of two is clearer. They have been wrong about what the owner likes.

## What readers proved, over all steps

- A picture wins only where it shows what the words do not: where today lies in a window, one of two done, a large count.
- A bar without named ends is a riddle. A bar with an arrow reads as a slider, a ring as a timer.
- "Most likely" days on Return read as a chance of 50 to 60 percent; it is about 10. So they are out.
- "Window" is no barn word, "Heat possible" is.
- A large "12 piglets" on the sow check sends people to count piglets.
- A bare "Sunday" reads as the day to do it, "By Sunday" does not.
- Solid dark bars for the piglet jobs read as "finished".

## Briefs

`briefs/` holds the instructions that helper agents got in each round, in order. They are outdated on purpose: each led to a round that was refused or replaced.
