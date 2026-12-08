# Home

Home opens the app: the farm map, and the daily plan in a drawer at the bottom. It is built from the canvas board "Home round 17" (HomeThirdDrawer, on the [phone canvas](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28#page-home)). The board and this code show the same farm and the same day, so they can be compared phone by phone.

It runs on [`ExampleFarm`](src/main/java/com/sentri/home/examples/ExampleFarm.kt): five buildings, 42 rooms and a six-step plan, made big on purpose to check the map at farm size. The console will send the farm's layout and the scheduler the day's plan.

## Two ways to work

| | The map | The drawer |
|---|---|---|
| **Plan up** (every new day starts here) | The step's rooms numbered in the order to walk them (rounded squares: blue for the next room, a tick once done). Who else is working shows on rooms and, pinched out, by building names | At half: a progress ring, "Daily plan" and a chevron that minimises it. The step you're on is open |
| **Plan minimised** (chevron, or a swipe down) | Still the plan, given the screen to look around. Each of your rooms shows how many jobs it has today (a circle, the next room's in blue); small rooms and the farm view show a dot. Nobody else is shown | One bar: the ring and what's next. A tap (or a swipe up) puts the plan back as it was |

## The plan

- **Steps**, in order, under the name of the building they're in. One rail runs down the day in each building's colour and breaks into dots where you walk between buildings.
- **Progress** is one ring beside "Daily plan": steps done out of all, in one colour; a tick once the day is done.
- **Steps have no number.** On the rail a step is a tick once done, blue while you're on it, an empty square ahead.
- **Done steps stay where they were**, keeping their icon (greyed) and saying "Done · 3 rooms". The plan rests on the step you're on with the done ones above it; scroll up to see them. A step just finished stays in view, with the next one open under it, until the next room is done. The only number is a room's place within its step: 1, 2, 3 on the map, on the walk and on the room cards.
- A step is grouped **by task** (one job through several rooms: Heat check in S1, G1, G2) or **by room** ("Room jobs": each room's own jobs).
  - By task, opened: the rooms on a dotted route, with who's working with you. **Start** sits under the room you'd walk into: green on the step you're on, quiet on a step opened ahead.
  - Room jobs, opened: a strip of room cards. A card is a glance: the name and stage, the daily check-in's marks (four at most, then +n), and the jobs in a white tray. One job says its name; several always say how many, side by side while two fit, else stacked (three at most, then +n). A finished room greys and keeps its tick; an empty room is hatched. The strip rests on the next room with the edge of the one before showing.
- "Room jobs" is a word of the plan only. Inside a room every job is its own row.
- Steps open and close in place. Opening one pulls the drawer to half and brings it up under its building's name.

## A room

Tap a room on the map, on the walk or its card. The drawer shows the room's page, as high as it needs up to half:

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

`min` (plan minimised), `done:2` (room jobs just finished), `end` (the day done), `open:3` (Heat check opened ahead), `open:3:1` (on Heat check, Service 1 done), `open:2:2` (room jobs, two rooms done), `open:4:0` (an empty room), `room:F4`, `room:F3`, `room:F4:min` (a room over the bar), `farm` (pinched out). Nothing = a new day. To open the heat check instead: `--es room S1`.

## Not here yet

- Custom checks inside the morning and afternoon checks (sample N pigs, water and equipment) will live on the unit page, not on Home.
- The unit page itself, and what Start opens for each kind of job.
- Real data: the farm's layout, the plan, the check-in's counts and who works where.
