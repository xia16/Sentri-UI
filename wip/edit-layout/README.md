# Edit layout: try it and read the code

This folder holds the working version of **Edit layout**, the part of the Sentri console where somebody sets up a farm in 3D: rooms, doors, lanes, pens, and the parts inside a pen. It is a design prototype for developers to use and read. It is not production code, and it is still changing.

## Try it without installing anything

Open the [design canvas](https://claude.ai/artifact/3d1Q4z2YMnFwmFBXtaCeMm#artboard-OneScreen) in a desktop browser. The board "Try it: one screen" is the same console as in this folder.

## Run it from this branch

You need Node 18 or newer and nothing else: no `npm install`.

```bash
git clone --depth 1 --branch claude/edit-layout-flow https://github.com/xia16/Sentri-UI.git
cd Sentri-UI
node scripts/serve-ux.cjs 4330
```

Then open <http://127.0.0.1:4330/wip/edit-layout/one/>.

The page has to come from a server. Opened as a file, the browser refuses to load its modules. Use Chrome, Edge or Safari on a computer with a mouse or trackpad; the 3D view needs WebGL.

## What to try

Go to **Farm view**, then **Edit layout** in the top bar. The line at the bottom of the map always says what you can drag or click.

1. **Farm.** Drag a room to move it. Click it to open it. *Add room* and *Add path* are in the top bar.
2. **Room.** Drag a wall to change its size, or drag a door to another wall. *Add lane* starts a row: drag a pen type onto it.
3. **Lane.** Click a pen. Drag the dot at the end for more pens and the dot at the side for deeper pens.
4. **Pen.** Press *Edit pen*, then drag a feeder, a drinker or a crate to another place. *Add part* has the rest.
5. **Undo** takes back every step. **Exact sizes** in a card is for typing numbers, and nobody has to open it.

Click outside a room, or press Back, to go up one level. **Done** closes the editor. Changes last until you reload the page: nothing is saved to a server.

## Where things are

| Path | What it is |
|---|---|
| `one/` | The console, ready to open. It is built, so do not edit `ActLayout3JS.dc.html` here |
| `flow/next/layout.schema.md` | **Start here for the data.** The farm is one JSON document, changed by a list of operations |
| `flow/next/layout.engine.js` | The rules: from that document to every rectangle, door, aisle and pen number. Pure functions with no screen, so it can be used and tested on its own |
| `flow/next/flow.*.js` | The editor's interface: cards, dragging, the pen editor, paths, room names, the direction line |
| `flow/next/ActLayout3JS.dc.html` | The page the interface files are built into (three.js) |
| `flow/next/tests/` | Unit tests |
| `flow/cases/` | Real rooms, pens and farms that the editor is tested against, each with its source |
| `flow/next/BUILD_LOG.md`, `notes/` | What changed in each round, and why |
| `HANDOFF.md` | For whoever continues the design: how to build, check and publish |

## Change something

Edit the files in `flow/next/`, never the copy in `one/`. Then build and test:

```bash
sh wip/edit-layout/flow/tools/build.sh
```

```bash
cd wip/edit-layout/flow/next && node --test tests/*.test.mjs
```

The build must end with "in sync". Reload the page to see the change.

## Status

Rounds 10 to 29, up to 25 December 2026. What was tested and what was not is in [notes/edit-layout-rounds19-29-2026-12-25.md](notes/edit-layout-rounds19-29-2026-12-25.md). The copy at <https://xia16.github.io/Sentri-UI/demos/console/> is built from `main` and still shows an older version of the editor.
