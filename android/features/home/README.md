# Home

Home opens the app. The top half is the farm map, the bottom half is your day. The map only helps you find your way: tap a room to see what's in it. It doesn't try to show everything at once.

It runs on [`ExampleFarm`](src/main/java/com/sentri/home/examples/ExampleFarm.kt): five buildings and 42 rooms, made big on purpose to check the map at farm size. The scheduler will send the real day.

## Steps

The day is a list of **steps**, in order. A step is grouped in one of two ways:

| Grouped | What it is | Inside the step |
|---|---|---|
| By task | One job across several rooms (Heat check in S1, G1, G2) | The rooms in walking order, numbered 1, 2, 3. A room appears once per step |
| By room | Several jobs in one room (Farrowing 5: wean, treat, water) | The jobs as a checklist, in any order |

The day list sets the order of the steps. Each step sets the order of its own rooms. A room can come up again in a later step (Farrowing 4 has the morning check, Amoxicillin and the afternoon check), but never twice within one step. So the map never needs "1, 3, 1".

## What the map shows

| State | Map | Sheet |
|---|---|---|
| Your day | The next step's rooms have a dashed ring. Rooms that are finished get a tick. No numbers | Good morning: what's done, **Next** with Start, **Then** for the rest |
| A step opened | The step's rooms stay, others fade. By task: numbers 1, 2, 3. By room: one ring | Rooms in order, or the jobs, with Start |
| Doing a step, by task | The room you're in is a solid blue 1, the next is dashed, done rooms get a tick | You're in … , then Done in … , which moves to the next room |
| Doing a step, by room | One ring | The job checklist. The last tick finishes the step |
| Room tapped | That room has an ink ring | The room, who's there, and every step that visits it today |

## Lock-on and panning

- The camera **locks on** to what the sheet is about: the next step's rooms, the step's rooms, or where you are now and the room after it. When that changes, the map glides there (520 ms).
- It frames those rooms as close as fits, but never so far out that a room is smaller than a finger (44 dp). If they don't fit, it frames the first room, and an edge mark points to each one off screen. Tap the mark to go there.
- Dragging or pinching **unlocks** the map. A pill under the search bar, with the step's name, brings it back.
- Only the map pans. The sheet is a separate surface. Drag its handle up to read the whole day; the map stays where you left it.
- The building chip names the building in the middle of the view. Tap it for every building with its rooms, colour by kind, a face for who's working there, and a ring on the next step's rooms.

## Code

| Package | What goes in |
|---|---|
| `model` | `Farm` (buildings, rooms), `Step`, `Day` (state and events) and `Camera` (framing). No Android code: see the tests |
| `ui` | `HomeScreen` (sheet, lock-on, overlays), `FarmMap`, `Sheet`, `BuildingList`, `Paint` |
| `examples` | The example farm and day |

To open the heat check instead of Home (until there is navigation): `adb shell am start -n com.sentri.app/.MainActivity --es room S1`.
