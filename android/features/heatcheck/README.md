# Heat check

![The map, a pen's stalls, its loose sows, two rows of stalls, moving a sow, where a sow is listed](docs/screens.png)

The design is on the [canvas](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28#page-heat).

## What it waits for

Show `HeatCheckRoute` and the heat check runs. It needs these from the rest of the app:

| What | Interface | Now |
|---|---|---|
| Backend | `HeatCheckApi` | `ExampleHeatCheckApi`: five made-up rooms, nothing is sent |
| Database on the phone | `HeatCheckStore` | `MemoryHeatCheckStore`: forgets everything when the app closes |
| Who is signed in | `worker` of `HeatCheckRepository` | `example-worker` |
| Connection is back | Call `HeatCheckRepository.sync()` | Sends at the next record, and when the heat check opens |
| Tag reader | `scanner` of `HeatCheckDoors`, or `scans` for a reader in the hand | `ExampleScanner` asks which tag is being scanned |
| Actions on a sow | `actions` of `HeatCheckDoors` | `ExampleActions`: four buttons that do nothing |
| Leaving, finishing | `leave` and `finish` of `HeatCheckDoors` | Both put the app in the background. Sows not found should go on to Recount |

## The three backend calls

| Call | When | What it carries |
|---|---|---|
| `rooms(task)` | The heat check opens | Every room with its stalls, pens and doors, the sows, where each one is, and what is recorded so far |
| `save(task, records)` | After every answer, move or count | Records in order, each with an id, time and worker. After a lost connection the same id may come again: save it once |
| `changes(task)` | While it is open | What other workers record |

A record holds one of these:

| Change | Meaning |
|---|---|
| `Answered(sow, answer)` | In heat, signs, or not in heat. Null = taken back |
| `Moved(sow, to)` | She is in this stall or pen now. Null = not found |
| `Counted(pen, counts)` | How many of a pen's loose pigs showed each answer. Null = taken back |
| `Finished` | The check is over, for every room |

An undo is another record, so the last one wins. [`Room.kt`](src/main/java/com/sentri/heatcheck/model/Room.kt) lists every field. `Sow.id` is the backend's id, and `earTag` is what a reader reads.

Without a connection, everything is kept on the phone and sent later in the same order. `HeatCheckRepository.unsent` says how many are waiting. No screen shows that number yet.

## How it is built

One state, `HeatCheck`. One list of things that can happen, `Event`. One function, `HeatCheck.on(event)`, gives the next state. The screen only draws the state and sends events.

| File | What it holds |
|---|---|
| `HeatCheckRoute.kt` | The way in: loading, an error, or the screen |
| `HeatCheckViewModel.kt` | Holds the state, saves what changed |
| `model/Room.kt` | Rows, stalls, pens, doors and sows |
| `model/HeatCheck.kt` | The state, and everything you can ask it |
| `model/Event.kt`, `model/Rules.kt` | What can happen, and what it does |
| `model/Change.kt` | What has to be recorded |
| `data/` | The interfaces above, and the repository that uses them |
| `ui/HeatCheckScreen.kt` | Puts the screen together |
| `ui/Plan.kt` | Where every stall and pen is drawn |
| `ui/Board.kt` | The map and the rows: scrolling, opening a pen, dragging |
| `ui/Keys.kt` | How one stall, pen or sow looks |
| `ui/Panel.kt` | The answers under the thumb |
| `ui/Headings.kt`, `ui/Bars.kt`, `ui/Sheets.kt` | What is on top, at the bottom, and what opens over the room |
| `ui/Parts.kt`, `ui/Pinch.kt` | Small shared parts, and two fingers in and out |

All words are in `res/values/strings.xml`. The rules are tested in `RulesTest.kt`, saving and sending in `RepositoryTest.kt`.

## Rules to keep

- **Numbers** are sows left to check, never totals.
- **Raised keys** are places and pigs you tap to check. Buttons are flat. A number that only tells you something is plain blue text.
- **Colours**: blue is to check, green is done, grey is not in this check, an outline is empty. Amber is kept for late.
- **Next** on a sow still to check records "not in heat". Sows not in this check never get an answer.
- **Moving a sow**: any worker may do it. A sow whose stall is taken by another goes to "not found" until someone scans her.
- **Looking a sow up**: where she is listed, a short message. Anywhere else, only her place and yours stay lit, with two choices: go to her place, or put her here. Close by, the rows stay; further off, the whole room shows; in another room, the way there too.
- **A scan** means she is in front of you, so in an empty stall she goes straight in. **The search** only looks her up and never moves her by itself.
- **Doors** are for finding your way. They are not buttons.

## Not decided yet

- What to save for a tagged sow in a pen that was only counted. Now she is saved as "not in heat", even if the count says one of them was.
- Whether heats counted among pigs without an ear tag count toward the target.
- How farms number the stalls inside a pen. Here they run from the gate, one side and then the other.
- What other workers see when someone finishes the check. Now nothing changes on their phones.
