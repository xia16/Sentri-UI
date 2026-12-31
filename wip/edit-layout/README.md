# Edit layout: try it and read the code

This folder holds the working version of **Edit layout**, the part of the Sentri console where somebody sets up a farm in 3D: rooms, doors, lanes, pens, and the parts inside a pen. It is a design prototype for developers to use and read. It is not production code, and it is still changing.

## Try it without installing anything

Open <https://xia16.github.io/Sentri-UI/wip/edit-layout/one/> in a desktop browser (Chrome, Edge or Safari). It is the console of this folder as it is on `main`, and no account is needed. The 3D view can take half a minute to appear the first time.

The [design canvas](https://claude.ai/artifact/3d1Q4z2YMnFwmFBXtaCeMm#artboard-OneScreen) has the same console on the board "Try it: one screen". Since 30 December 2026 it shows round 45; this folder is two rounds further: round 46 (Farm view: loose pigs, and rooms and pens that turn to fit the screen) and round 47 (one card for every sow, a list of what needs a look, one design in both modes, and every card of Edit layout on one grid).

## Run it from this repository

You need Node 18 or newer and nothing else: no `npm install`.

```bash
git clone --depth 1 https://github.com/xia16/Sentri-UI.git
cd Sentri-UI
node scripts/serve-ux.cjs 4330
```

Then open <http://127.0.0.1:4330/wip/edit-layout/one/>. (The addresses that the server prints are other pages of this repository.)

The page has to come from a server. Opened as a file, the browser refuses to load its modules. Use Chrome, Edge or Safari on a computer with a mouse or trackpad; the 3D view needs WebGL.

## What to try

Go to **Farm view**, then **Edit layout** in the top bar. The line at the bottom of the map always says what you can drag or click.

1. **Farm.** Drag a room to move it. Click it to open it. *Add room* and *Add path* are in the top bar.
2. **Room.** Drag a wall to change its size, or drag a door to another wall. For a room that is no rectangle, click the pencil beside its name, then *Reshape walls*, and drag a corner. After a change in one farrowing room the farm asks whether the others should follow. Press *Add lane*, click a + on the floor, then drag a pen type from the card onto the new lane.
3. **Lane.** Click a pen. Drag the ring at its side for deeper pens, the ring at the end of a pen for wider ones, and the + past the end for more pens (a click on it adds one).
4. **Pen.** Press *Edit pen*, then drag a feeder, a drinker or a crate to another place. *Add part* has the rest.
5. **Undo** takes back every step. Inside *Edit pen* it covers the changes to that pen; go back to the room for the earlier ones. **Exact sizes** in a card is for typing numbers, and nobody has to open it.

Click outside a room, or press Back, to go up one level: from a room to its section or zone, and from there to the farm. **Done** closes the editor. Changes last until you reload the page: nothing is saved to a server.

## Where things are

| Path | What it is |
|---|---|
| `one/` | The console, ready to open. The build writes `ActLayout3JS.dc.html`, `layout.engine.js` and `pigs.module.js` here. The pages around the editor (`Main.dc.html` and the other tabs) have no other source: edit those here |
| `flow/next/layout.schema.md` | **Start here for the data.** The farm is one JSON document, changed by a list of operations |
| `flow/next/layout.engine.js` | The rules: from that document to every rectangle, door, aisle and pen number. Pure functions with no screen and no dependencies, so it can be imported and tested on its own |
| `flow/next/flow.*.js` | The editor's interface: cards, dragging, the pen editor, paths, room names, devices, rooms that are alike, the direction line |
| `flow/next/ActLayout3JS.dc.html` | The page they are built into: the 3D farm itself (three.js), and pasted copies of the files above |
| `flow/next/tests/` | Unit tests |
| `flow/cases/` | Real rooms, pens and farms that the editor is tested against, each with its source, and a few made up as examples |
| `flow/next/BUILD_LOG.md`, `notes/` | What changed in each round, and why |
| `HANDOFF.md` | For whoever continues the design: how to build, check and publish |

## Change something

For the editor, edit `flow.*.js`, `layout.engine.js`, `pigs.module.js`, `view.r9.js`, `view.pens.js`, `view.devs.js` or `view.find.js` in `flow/next/`. The build pastes them into `ActLayout3JS.dc.html` and overwrites what was changed in those blocks by hand. The page in `one/` is the same one without comments and spare blanks: read the code in `flow/next/`. Then, from the top folder of the repository, build and test:

```bash
sh wip/edit-layout/flow/tools/build.sh
```

```bash
(cd wip/edit-layout/flow/next && node --test tests/*.test.mjs)
```

The build must end with "in sync". Reload the page to see the change.

## Status

Rounds 10 to 45, up to 29 December 2026. Rounds 36 to 45 repair the developers' report on round 34 and what four passes of testers found, and name what is still open: [notes/edit-layout-rounds36-45-2026-12-29.md](notes/edit-layout-rounds36-45-2026-12-29.md). Round 35 shows fewer marks at each step in a room: [notes/edit-layout-round35-2026-12-28.md](notes/edit-layout-round35-2026-12-28.md). Round 34 repairs what the developers reported on round 29: point by point in [notes/dev-feedback-2026-12-27.md](notes/dev-feedback-2026-12-27.md). What was tested and what was not is in [notes/edit-layout-round34-2026-12-27.md](notes/edit-layout-round34-2026-12-27.md) and the notes of the rounds before it. The copy at <https://xia16.github.io/Sentri-UI/demos/console/> is built from `main` and still shows an older version of the editor.
