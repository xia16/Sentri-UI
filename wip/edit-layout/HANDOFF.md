# Edit layout: carry on from any machine

This is unfinished work. It stays on branch `claude/edit-layout-flow`, with no PR, until the owner agrees on the canvas. After that it moves into `demos/console/` and this `wip/` folder goes away.

## Where it lives

- **Canvas:** https://claude.ai/artifact/3d1Q4z2YMnFwmFBXtaCeMm#artboard-OneScreen (artifact "Sentri AI-first desktop", slug `15394c53-c767-4178-a99f-287167e3eb10`, public). Round 9 is version `1797609785-d8b6`.
- **Page "Try it: one screen"** (board `OneScreen.dc.html`): Home › Farm view › Edit layout in the top bar.
- **This folder** has the same layout as the scratch folder it came from, so every tool runs unchanged:
  - `flow/next/` holds the working source.
    - `flow.ui.js`, `flow.drag3d.js`, `flow.ed.js`, `flow.deco.js` and `flow.paths.js` are the Edit layout UI.
    - `layout.engine.js` holds the layout rules. `layout.schema.md` describes the farm document.
    - `pigs.module.js` holds the pigs. `view.r9.js` is View's pen models and label thinning.
    - `ActLayout3JS.dc.html` is the built page, and `W_*.dc.html` are the state boards.
    - `tests/` holds the tests.
  - `flow/tools/` holds the build, probe, scenario and staging scripts.
  - `one/` is the one-screen bundle: `index.html` › `Main.dc.html` › `ActLayout3JS.dc.html`.
  - `notes/` holds the round 9 to-do list, the judgement calls and the joined-flow plan.

## Build

Run these from `wip/edit-layout/flow`:

```
node tools/flowui.cjs next          # pastes flow.*.js into the FLOW-UI block of next/ActLayout3JS.dc.html
node tools/inline.cjs next          # syncs layout.engine.js into the page (--check prints "in sync")
node tools/r9_view_patch.cjs next ../one   # pigs.module.js + the VIEW-R9 block; safe to run again
cp next/ActLayout3JS.dc.html next/layout.engine.js ../one/
```

## Check

Keep it quick. The owner wants fast rounds and is the reviewer.

```
cd next && node --test tests/*.test.mjs                 # 83 pass at round 9
```

Browser checks need Playwright. Set `PW` to its folder (`<repo>/node_modules/playwright`, after `npm i` and `npx playwright install chromium`):

```
PW=... ROOT=$PWD/../one OUT=/tmp/shots DAY=1 node tools/r9_merge_walk2.cjs   # walk through the one screen
PW=... ROOT=$PWD/../one OUT=/tmp/shots DAY=1 node tools/r9_view_probe.cjs    # View: labels, pen models, pigs
PW=... ROOT=$PWD/../one OUT=/tmp/shots node tools/r9_merge_probe.cjs         # doors, a lane that grows the room, wall height
```

`DAY=1` forces the day look. Without it you get the darker look the owner sees. Look at the screenshots, not only the counts.

## Publish

1. Put the changed files in a new staging folder. Copy `tools/stage10.cjs` if `canvas.json` notes need to change, and keep earlier boards and notes: add, never remove.
2. Call `list_files` on the slug to get the live version.
3. Call `publish_files` with `mode "patch"`, `base_version` set to the live version, `shared_live "public"`, `artifact_title "Sentri AI-first desktop"`, and each file `as: project/<file>`.

## Start here in a new session

1. `git fetch` and check out `claude/edit-layout-flow`; work in a worktree, never on `main`.
2. Read the owner's working notes before anything else: the private artifact "Sentri working notes" (slug `5691b61b-ac18-4215-b6ed-7be1275ec836`). With the claude-artifacts tools, call `read_file` on `memory/MEMORY.md` for the index, then read the notes it points to. Always read `edit-layout-joined-flow.md`, `one-screen-from-home.md`, `voice-items-one-round.md`, `fast-iterations.md` and `only-calls-that-need-me.md`. Copy any you need into this machine's memory.
3. Read `notes/edit-layout-round9-todo-2026-12-18.md`, then wait for the owner's next list.

When a round lands, push this folder again so the branch matches the canvas.

## How the owner works (keep these)

- What the owner says on a call is one to-do list. Write it down, reply in a line, and don't start until told. Then build it all as one round with one quick check at the end.
- Be brief. Don't read proposed logic back. Ask only genuine questions about product, data or scope, never about implementation.
- Rounds should land within about an hour: build (parallel agents are fine), run a quick check, publish. Don't add separate review and fix agent stages.
- Canvas first: nothing goes into `demos/console/`, the atlas, or a PR until the owner agrees on the canvas. Never push to `main`.
- One console: change it only in `Main.dc.html` and `ActLayout3JS`. The top bar runs full width, the bottom-left bar holds view controls only, and settings go in the side panel.
- Pigs never show in setup. Never enforce space minimums. Touch targets are at least 44 px. Acted-on text is at least 13 px and quiet text at least 11 px. Say a thing once.
- Edit layout rules for every level are in `notes/edit-layout-round9-todo-2026-12-18.md` §1:
  - Levels go Farm › Zone › Room › Lane › Pen type, and a click outside the current level goes up one.
  - The top bar holds Back, the name with ✎, the size, that level's Add buttons, Undo/Redo and Done.
  - Show one card at a time, only when something is picked.
  - Add places things through spots. Move is a drag in 3D. Delete is in the card and can be undone.
  - Sizes are typed as numbers.

## Open owner call

- Does a stall number ever become a place where an animal is recorded? For now it only shows in the room view.
