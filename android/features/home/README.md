# Home

Home opens the app: the farm map, and the daily plan in a drawer at the bottom. It is built from the canvas board "Home round 17" (HomeThirdDrawer, on the [phone canvas](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28#page-home)). The board and this code show the same farm and the same day, so they can be compared phone by phone.

It runs on [`ExampleFarm`](src/main/java/com/sentri/home/examples/ExampleFarm.kt): five buildings, 42 rooms and a six-step plan, made big on purpose to check the map at farm size. The console will send the farm's layout and the scheduler the day's plan.

## Two ways to work

| | The map | The drawer |
|---|---|---|
| **Plan up** (every new day starts here) | The picked step's rooms numbered in the order to walk them; the room in view (its card in the middle of the row) is blue and ringed, done rooms ticked, rooms outside the step faded. Who else is working shows on rooms where a face fits | At half: a progress ring, "Daily plan" and a chevron that minimises it. One step open at a time; tap any step to pick it, in any order, and the map frames its rooms |
| **Plan minimised** (chevron, or a swipe down) | Exactly what the plan showed: minimising only gives the map the screen | One bar: the ring and the step and room in view ("Heat check · Gestation 1"). A tap (or a swipe up) puts the plan back as it was |
| **Free flow** (close the open step) | Not following the plan: each of your rooms with work shows how many jobs it has left (a circle; small rooms a dot), no order, nothing blue, nobody else shown | Every step closed. The bar reads "Any order · 10 rooms with work". Finishing a room keeps you free; tap any step to follow the plan again |

## The plan

- **Steps**, in order, under the name of the building they're in. One rail runs down the day in each building's colour and breaks into dots where you walk between buildings.
- **Progress** is one ring beside "Daily plan": steps done out of all, in one colour; a tick once the day is done.
- **Steps have no number.** On the rail a step is a tick once done, blue while you're on it, an empty square ahead.
- **Done steps stay where they were**, keeping their icon (greyed) and saying what done means: "Done · 3 rooms", "Round 1 done · next 14:00" (a task done more than once a day), "Done for today · back tomorrow" (a task that runs over days: farrowing watch, heat check). The plan never ends a task; its days do. A step just finished stays in view, with the next one open under it, until the next room is done. The only number is a room's place within its step: 1, 2, 3 on the map and on the cards.
- A step is grouped **by task** (one job through several rooms: Heat check in S1, G1, G2) or **by room** ("Room jobs": each room's own jobs).
  - Opened, either kind: one row of cards, one card wide with its neighbours peeking. Swipe it: the card that settles in the middle is the room in view, and the map moves to that room. Finishing a room slides the next one in.
  - A task card (every task, one look, one height): the room and its place in the step; one big figure, what this round still has for you there ("9 to check", "10 pens left"), the other counts small beside a dot of their status's colour (red late, amber keep an eye, green through); a progress bar once started; Start or Continue, green on the room in view of the step you're on. Done for the round: a tick and what it means ("Checked", "All 9 in heat") and what comes next ("Next round 14:00", "Back tomorrow, day 3", "Off the heat check from tomorrow"). A task step's line carries its day and round ("Day 2 of 5 · round 1 · 08:30").
  - A room-jobs card is a glance: the name and stage, the daily check-in's marks (four at most, then +n), and the jobs in a white tray. One job says its name; several always say how many, side by side while two fit, else stacked (three at most, then +n). A finished room greys and keeps its tick; an empty room is hatched.
- "Room jobs" is a word of the plan only. Inside a room every job is its own row.
- Steps open and close in place. Opening one pulls the drawer to half and brings it up under its building's name.

## A room

Tap a room on the map or its card. The drawer shows the room's page, as high as it needs up to half:

- On top: code, name, its batches, stage and days on one line ("B42, B37 · Lactating · 18–19d"), who's in, and **✕**, which puts back the plan (or the bar) as you left it. A swipe down does the same.
- One card: **only what the check-in has recorded** (a category with nothing is left out; with nothing at all the area is gone), then the readings. Tap it to go in.
- **Today here**: every job of yours in this room today, each its own row with Start or Done. Only one Start is green: the first job of the room you're on next.

The room on the map gets an ink ring.

## The drawer and the map

- The drawer has **two stops**: half, where it scrolls, or the plan minimised to its bar. At the top of the list, a swipe down (or a tap or drag on the handle) minimises it; a room's page closes instead.
- While a finger moves the map, the drawer **fades** to a ghost so the farm shows through; it comes back when the finger lifts.
- The map **locks on** to what the drawer is about (the rooms still to do in the step, the room you're at, a room's page) and glides there (520 ms). It never frames rooms smaller than a fingertip (44 dp); if a step's rooms don't fit, it frames the first.
- Dragging or pinching **unlocks** it. The place pill (the building in the middle, or the farm's name) brings it back.
- One round **zoom button** on the right, just above the drawer, two stops for one hand: out to the whole farm from wherever you are, then back onto the plan (which recentres it too).
- Pinched all the way out is the **farm view**: the whole farm, short building names where the full name doesn't fit (FB2), people by building names on the plan. A tap there goes in to that building.

## Code

| Package | What goes in |
|---|---|
| `model` | `Farm` (buildings, rooms, people), `Plan` (steps, jobs), `RoomState` (the check-in's counts, readings, batches), `Home` (the whole state, what the map shows, and the events) and `Camera` (framing, the farm view, pinch). No Android code: see the tests |
| `ui` | `HomeScreen` (map, top bar, zoom button, drawer, glide), `FarmMap`, `Plan` (the drawer's plan, its ring and the minimised bar), `RoomPage`, `Paint` (colours, icons, faces) |
| `examples` | The example farm and day, and the moments the board shows |

`HomeScreen(start, doors)`: `HomeDoors.start` gets a Start (a step and a room), `HomeDoors.goIn` a tap on a room's card. Until those are connected, Start ticks the room done for that step and going in says the room would open.

## Try a moment

The board's phones, on the emulator:

    adb shell am start -n com.sentri.app/.MainActivity --es home min

`open:4:0` (Heat check, round 1, picked), `swipe:4:G1` (swiped to Gestation 1), `fin:4:G2` (Gestation 2 done for the round), `done:4` (round 1 done), `dawn:F4` (the morning check still on), `free` / `free:min` (free flow), `end` (the day done), `last/fin:6:S1` (the heat check's last day), any moment + `:min` (minimised), `room:F4`, `room:F3`, `room:F4:min` (a room over the bar), `farm` (pinched out). Nothing = a new day. To open the heat check instead: `--es room S1`.

## Not here yet

- Custom checks inside the morning and afternoon checks (sample N pigs, water and equipment) will live on the unit page, not on Home.
- The unit page itself, and what Start opens for each kind of job.
- Real data: the farm's layout, the plan, the check-in's counts and who works where.
