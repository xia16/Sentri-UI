# Edit layout: carry on from any machine

This is unfinished work, shared with the developers on this branch (their start page is [README.md](README.md)). It stays on branch `claude/edit-layout-flow`, with no PR, until the owner agrees on the canvas. After that it moves into `demos/console/` and this `wip/` folder goes away.

## Where it lives

- **Canvas:** https://claude.ai/artifact/3d1Q4z2YMnFwmFBXtaCeMm#artboard-OneScreen (artifact "Sentri AI-first desktop", slug `15394c53-c767-4178-a99f-287167e3eb10`, public). Rounds 10 to 29 are version `1798186365-f743`, published on 25 December 2026 at the owner's request. Round 9 was version `1797609785-d8b6`.
- **Page "Try it: one screen"** (board `OneScreen.dc.html`): Home › Farm view › Edit layout in the top bar.
- **This folder** has the same layout as the scratch folder it came from, so every tool runs unchanged:
  - `flow/next/` holds the working source.
    - `flow.ui.js`, `flow.drag3d.js`, `flow.ed.js`, `flow.deco.js` and `flow.paths.js` are the Edit layout UI. `flow.net.js` works out the paths of a whole farm (pure functions, no screen), `flow.names.js` the names of rooms on the farm, and `flow.guide.js` the one line that says what to drag or click.
    - `layout.engine.js` holds the layout rules. `layout.schema.md` describes the farm document.
    - `pigs.module.js` holds the pigs. `view.r9.js` is View's pen models and label thinning.
    - `ActLayout3JS.dc.html` is the built page, and `W_*.dc.html` are the state boards.
    - `tests/` holds the tests.
  - `flow/tools/` holds the build, probe, scenario and staging scripts.
  - `one/` is the one-screen bundle: `index.html` › `Main.dc.html` › `ActLayout3JS.dc.html`.
  - `notes/` holds the round 9 to-do list, the judgement calls, the joined-flow plan, rounds 10 to 14 (rooms), rounds 15 to 17 (pens and whole farms) and rounds 19 to 29 (first-time users, dragging, directions), each with what is left for the owner to decide.
  - `flow/cases/` holds what the editor is tested against, each case with its source:
    - 159 real pig rooms and the build plans made from them (`flow/tools/case.cjs` builds them in the page);
    - `pens/`: 156 real pens and their plans (`flow/tools/pen.cjs`);
    - `farms/`: whole farms (`flow/tools/farmcase.cjs`; since round 29 this tool has to be brought up to date before its score means anything: it expects that turning an empty room swaps width and length, and it does not find the width of a path under "Exact sizes"), and three example farms of 400 sows (`two-wings.json`, `h-farm.json`, `l-farm.json`);
    - `walks/`: short walks, one per behaviour.
  - `flow/tools/cold.cjs` plays the mouse and keys of somebody who sees only pictures of the screen: agents who had never seen the editor set up and changed farms with it (rounds 24 to 29).

## Build

`flow/tools/build.sh` works from any folder. It does all of this and checks that the page parses. By hand, from `wip/edit-layout/flow`:

```
node tools/flowui.cjs next          # pastes flow.*.js into the FLOW-UI block of next/ActLayout3JS.dc.html
node tools/inline.cjs next          # syncs layout.engine.js into the page (--check prints "in sync")
node tools/r9_view_patch.cjs next ../one   # pigs.module.js + the VIEW-R9 block; safe to run again
cp next/ActLayout3JS.dc.html next/layout.engine.js ../one/
```

**The built page has to stay under 2 MiB (2,097,152 bytes).** The canvas leaves a larger file blank and says nothing, while the same page works everywhere else. That happened on 25 December: the first publish of round 29 was 14 KB over the limit, and round 9 went back up until it was fixed. `flowui.cjs` now leaves comment lines out of the built page (the `flow.*.js` files keep them), and `build.sh` stops when the page is over the limit. If the room runs out again, the comments of `layout.engine.js` are the next to go (28 KB).

## Check

Keep it quick. The owner wants fast rounds and is the reviewer.

```
cd next && node --test tests/*.test.mjs                 # all pass at round 29, 292 tests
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
4. Open the live page and look at a board that starts in the editor, such as `#play-W_lay_farm`. It takes up to half a minute. A match of the hashes is not enough: see the size limit under Build. If a board stays blank, publish the earlier file again first and look for the cause after that.

## Start here in a new session

1. `git fetch` and check out `claude/edit-layout-flow`; work in a worktree, never on `main`.
2. Read the owner's working notes before anything else: the private artifact "Sentri working notes" (slug `5691b61b-ac18-4215-b6ed-7be1275ec836`). With the claude-artifacts tools, call `read_file` on `memory/MEMORY.md` for the index, then read the notes it points to. Always read `edit-layout-joined-flow.md`, `one-screen-from-home.md`, `voice-items-one-round.md`, `fast-iterations.md` and `only-calls-that-need-me.md`. Copy any you need into this machine's memory.
3. Read `notes/edit-layout-round9-todo-2026-12-18.md`, `notes/edit-layout-rounds10-14-2026-12-22.md`, `notes/edit-layout-rounds15-17-2026-12-24.md` and `notes/edit-layout-rounds19-29-2026-12-25.md`, then wait for the owner's next list.

When a round lands, push this folder again so the branch matches the canvas.

## How the owner works (keep these)

- What the owner says on a call is one to-do list. Write it down, reply in a line, and don't start until told. Then build it all as one round with one quick check at the end.
- Be brief. Don't read proposed logic back. Ask only genuine questions about product, data or scope, never about implementation.
- Rounds should land within about an hour: build (parallel agents are fine), run a quick check, publish. Don't add separate review and fix agent stages.
- Canvas first: nothing goes into `demos/console/`, the atlas, or a PR until the owner agrees on the canvas. Never push to `main`.
- One console: change it only in `Main.dc.html` and `ActLayout3JS` (the editor in the files that are built into it, see Build). The top bar runs full width, the bottom-left bar holds view controls only, and settings go in the side panel.
- Pigs never show in setup. Never enforce space minimums. Touch targets are at least 44 px. Acted-on text is at least 13 px and quiet text at least 11 px. Say a thing once.
- Edit layout rules for every level are in `notes/edit-layout-round9-todo-2026-12-18.md` §1:
  - Levels go Farm › Zone › Room › Lane › Pen type, and a click outside the current level goes up one.
  - The top bar holds Back, the name with ✎, the size, that level's Add buttons, Undo/Redo and Done.
  - Show one card at a time, only when something is picked.
  - Add places things through spots. Move is a drag in 3D. Delete is in the card and can be undone.
  - Since round 29 (the owner, 25 December): everything is placed and sized by dragging, the numbers are in one closed row "Exact sizes", the interaction is the same for every component, and one short line says what to drag or click.

## Open owner call

- Does a stall number ever become a place where an animal is recorded? For now it only shows in the room view.
