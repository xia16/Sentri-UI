# Edit layout: carry on from any machine

This is unfinished work, shared with the developers (their start page is [README.md](README.md)). Until 29 December 2026 it was only on branch `claude/edit-layout-flow`; that day the owner asked for this folder to be merged into `main`, where the developers find it now. Go on from `main`, on a new branch. The demo in `demos/console/` was left as it was: this work moves there when the owner agrees on the canvas, and then this `wip/` folder goes away.

## Where it lives

- **Canvas:** https://claude.ai/artifact/3d1Q4z2YMnFwmFBXtaCeMm#artboard-OneScreen (artifact "Sentri AI-first desktop", slug `15394c53-c767-4178-a99f-287167e3eb10`, public). Rounds 35 to 45 (28 and 29 December) are version `1798598790-aec1`, published on 30 December 2026 at the owner's request; this folder is two rounds further (rounds 46 and 47, not on the canvas yet). The version before it, with rounds 30 to 34, is `1798528862-da02`. The live version id can be newer than that without a change to the design, because the canvas app updates its own files after a publish. Earlier versions, to go back to: rounds 10 to 29 `1798186365-f743` (25 December), round 9 `1797609785-d8b6`.
- **Page "Try it: one screen"** (board `OneScreen.dc.html`): Home › Farm view › Edit layout in the top bar.
- **This folder** has the same layout as the scratch folder it came from, so every tool runs unchanged:
  - `flow/next/` holds the working source.
    - `flow.ui.js`, `flow.drag3d.js`, `flow.ed.js`, `flow.deco.js` and `flow.paths.js` are the Edit layout UI. `flow.net.js` works out the paths of a whole farm (pure functions, no screen), `flow.names.js` the names of rooms on the farm, and `flow.guide.js` the one line that says what to drag or click. Since round 30: `flow.twins.js` (rooms that are alike, and making one like another), `flow.seat.js` (where a dropped or new room goes), `flow.yard.js` (a zone's own edges), `flow.devs.js` (devices and the letters of the lanes) and `flow.edge.js` (the map moves on when something is dragged to its edge). Since round 34: `flow.wheel.js` (mouse or trackpad, and what the wheel does) and `flow.shape.js` (Reshape walls: rooms that are not rectangles). Since round 35: `flow.focus.js` (which marks an open room shows at each step, in one table). Since round 36: `flow.keys.js` (right click, Esc and Enter mean the same everywhere).
    - `layout.engine.js` holds the layout rules. `layout.schema.md` describes the farm document.
    - `pigs.module.js` holds the pigs: their models, and how any number of them stands in a pen. `view.r9.js` is View's pen models and label thinning, `view.pens.js` who lives in which pen and what an open pen does, `view.devs.js` the devices and the lane's card in Farm view.
    - `ActLayout3JS.dc.html` is the built page, and `W_*.dc.html` are the state boards.
    - `tests/` holds the tests.
  - `flow/tools/` holds the build, probe, scenario and staging scripts.
  - `one/` is the one-screen bundle: `index.html` › `Main.dc.html` › `ActLayout3JS.dc.html`.
  - `notes/` holds the round 9 to-do list, the judgement calls, the joined-flow plan, rounds 10 to 14 (rooms), rounds 15 to 17 (pens and whole farms), rounds 19 to 29 (first-time users, dragging, directions), rounds 30 to 32 (whole jobs, from opening to leaving), round 33 (pigs in View), the developers' report on round 29 (`dev-feedback-2026-12-27.md`) round 34 that repairs it, round 35 (fewer marks at each step), the developers' report on round 34 (`dev-feedback-2026-12-28.md`), rounds 36 to 45 (that report and four passes of testers) and round 46 (Farm view: loose pigs, the turned view), each with what is left for the owner to decide.
  - `flow/cases/` holds what the editor is tested against, each case with its source:
    - 159 real pig rooms and the build plans made from them (`flow/tools/case.cjs` builds them in the page);
    - `pens/`: 156 real pens and their plans (`flow/tools/pen.cjs`);
    - `farms/`: whole farms (`flow/tools/farmcase.cjs`; since round 29 this tool has to be brought up to date before its score means anything: it expects that turning an empty room swaps width and length, and it does not find the width of a path under "Exact sizes"), and three example farms of 400 sows (`two-wings.json`, `h-farm.json`, `l-farm.json`);
    - `walks/`: short walks, one per behaviour.
  - `flow/tools/cold.cjs` plays the mouse and keys of somebody who sees only pictures of the screen: agents who had never seen the editor set up and changed farms with it (rounds 24 to 32).

## Build

`flow/tools/build.sh` works from any folder. It does all of this and checks that the page parses. By hand, from `wip/edit-layout/flow`:

```
node tools/flowui.cjs next          # pastes flow.*.js into the FLOW-UI block of next/ActLayout3JS.dc.html
node tools/inline.cjs next          # syncs layout.engine.js into the page (--check prints "in sync")
node tools/r9_view_patch.cjs next ../one   # pigs.module.js + the VIEW-R9 block; safe to run again
cp next/layout.engine.js ../one/
node tools/lean.cjs next/ActLayout3JS.dc.html ../one/ActLayout3JS.dc.html   # a plain copy of the page is close to the size limit
```

**The built page has to stay under 2 MiB (2,097,152 bytes).** The canvas leaves a larger file blank and says nothing, while the same page works everywhere else. That happened on 25 December: the first publish of round 29 was 14 KB over the limit, and round 9 went back up until it was fixed. Since round 34 `tools/lean.cjs` leaves comments, indentation and blanks that JavaScript does not need out of the built page; the source files keep them. It compares the program before and after and stops when they differ. `build.sh` stops when the page is over the limit and says how much is left: some 80 KB after round 45. `lean.cjs` also makes names inside functions short when `terser` is there (`npm i`); without it the page is some 130 KB longer.

## Check

Keep it quick. The owner wants fast rounds and is the reviewer.

```
cd next && node --test tests/*.test.mjs                 # all pass at round 47, 974 tests
```

Browser checks need Playwright. Set `PW` to its folder (`<repo>/node_modules/playwright`, after `npm i` and `npx playwright install chromium`):

```
PW=... ROOT=$PWD/../one OUT=/tmp/shots DAY=1 node tools/r9_merge_walk2.cjs   # walk through the one screen
PW=... ROOT=$PWD/../one OUT=/tmp/shots DAY=1 node tools/r9_view_probe.cjs    # View: labels, pen models, pigs
PW=... ROOT=$PWD/../one OUT=/tmp/shots node tools/r9_merge_probe.cjs         # doors, a lane that grows the room, wall height
```

`DAY=1` forces the day look. Without it you get the darker look the owner sees. Look at the screenshots, not only the counts.

### The tree of walkthroughs, before every push

The scripts in `cases/walks/` check that one thing behaves. They do not say whether a person gets a whole job done, or whether two things that are the same look and work the same. For that somebody walks whole jobs from pictures only, as a worker, a breeder, an electrician, the manager would, and writes down at every step what they wanted and what happened. The tree of these walks is [notes/walk-tree.md](notes/walk-tree.md): who does what, which steps were found at once, which were not, and which jobs nobody ever walked. It lives in `flow/cases/ux/` (`tree.json`, one list of steps per walk, and in `seen/` what was on the screen after every step).

The owner wants this as a gate (31 December 2026): nothing that changes the console is pushed before the tree was checked and what it marks was walked. `tests/walk-tree.test.mjs` holds every pull request to it, as a part of `npm test` and so of `scripts/gate.mjs`. In this folder:

```
export PW=<repo>/node_modules/playwright
node flow/tools/tree.cjs check --round 48 --what "what was changed"   # plays every walk on one/, marks only the steps that look different since
node flow/tools/tree.cjs pictures --marked 1 /tmp/w                   # the pictures of these steps: look at every one, as the person of that walk
node flow/tools/tree.cjs keep --marked 1 --by "who looked"            # what is on the screen now is the new measure (keep worker_a …: a whole walk that was done anew)
node flow/tools/tree.cjs show                                         # writes notes/walk-tree.md
node flow/tools/tree.cjs gate                                         # no browser: OK, or what is still open
```

A walk that looks the same stands, nobody walks it again. A colour or a corner does not touch a walk; a word, a name on the map that moved, a button that is gone or a picture that looks different does. A change that shows on many steps, another top bar for instance, is marked where it can be seen once, not on every one of them. (The first check of round 47 had marked 391 of 421 steps because of one number in the bar; it marks 83 now, and 13 of 491 for the three small repairs that followed.) When a walk cannot go on because a flow has changed, write its steps anew from the marked one on: the tool finds a button that only moved by its name, and writes its new place into the walk when it is kept; it does not find one that is called something else. A job that nobody walked does not stop a push, it stays on the tree as never walked.

A walk can start on another farm: the line `load cases/farms/two-wings.json` puts it in. With every round, walk one job the tree calls never walked: three of them gave five more faults after seven testers had been through round 47.

While walking, look at design as well: the same act has the same button at the same place, the same kind of text has the same size and grey. `LOOKS=<file>` in front of a walk script writes down how every button, field and title is drawn, and `node flow/tools/consist.cjs <file> …` lists the ways the same kind of thing is drawn.

## Publish

1. Compare the files on the canvas with the last published round first (`list_files` gives their sha256): other sessions work on the same canvas, and only files that nobody else changed may be replaced. Put the changed files in a new staging folder, and open every board that uses `ActLayout3JS` from a local copy of the canvas. Copy `tools/stage10.cjs` if `canvas.json` notes need to change, and keep earlier boards and notes: add, never remove.
2. Call `list_files` on the slug to get the live version.
3. Call `publish_files` with `mode "patch"`, `base_version` set to the live version, `shared_live "public"`, `artifact_title "Sentri AI-first desktop"`, and each file `as: project/<file>`.
4. Open the live page and look at a board that starts in the editor, such as `#play-W_lay_farm`. It takes up to half a minute. A match of the hashes is not enough: see the size limit under Build. If a board stays blank, publish the earlier file again first and look for the cause after that. An agent's browser may look at claude.ai but not click there, so also open boards that start further on: `#play-ShotTreatFarm` (Farm view with pigs) and `#play-W_lay_run` (a room with a lane open).

## Start here in a new session

1. `git fetch` and start a branch from `main`; work in a worktree, never on `main` itself.
2. Read the owner's working notes before anything else: the private artifact "Sentri working notes" (find it by that name in the list of artifacts). With the claude-artifacts tools, call `read_file` on `memory/MEMORY.md` for the index, then read the notes it points to. Always read `edit-layout-joined-flow.md`, `one-screen-from-home.md`, `voice-items-one-round.md`, `fast-iterations.md` and `only-calls-that-need-me.md`. Copy any you need into this machine's memory.
3. Read `notes/edit-layout-round9-todo-2026-12-18.md`, `notes/edit-layout-rounds10-14-2026-12-22.md`, `notes/edit-layout-rounds15-17-2026-12-24.md`, `notes/edit-layout-rounds19-29-2026-12-25.md`, `notes/edit-layout-rounds30-32-2026-12-26.md`, `notes/view-pigs-round33-2026-12-27.md`, `notes/dev-feedback-2026-12-27.md`, `notes/edit-layout-round34-2026-12-27.md`, `notes/edit-layout-round35-2026-12-28.md` and `notes/edit-layout-rounds36-45-2026-12-29.md`, then wait for the owner's next list.

When a round lands and the owner agrees, bring this folder to `main` with a pull request that changes nothing else. A merge also puts it on the public site, since the Pages build publishes every tracked file.

## How the owner works (keep these)

- What the owner says on a call is one to-do list. Write it down, reply in a line, and don't start until told. Then build it all as one round with one quick check at the end.
- Be brief. Don't read proposed logic back. Ask only genuine questions about product, data or scope, never about implementation.
- Rounds should land within about an hour: build (parallel agents are fine), run a quick check, publish. Don't add separate review and fix agent stages.
- Canvas first: nothing goes into `demos/console/` or the atlas until the owner agrees on the canvas. Never push to `main`.
- One console: change it only in `Main.dc.html` and `ActLayout3JS` (the editor in the files that are built into it, see Build). The top bar runs full width, the bottom-left bar holds view controls only, and settings go in the side panel.
- Pigs never show in setup. Never enforce space minimums. Touch targets are at least 44 px. Acted-on text is at least 13 px and quiet text at least 11 px. Say a thing once.
- Edit layout rules for every level are in `notes/edit-layout-round9-todo-2026-12-18.md` §1:
  - Levels go Farm › Zone › Room › Lane › Pen type, and a click outside the current level goes up one.
  - The top bar holds Back, the name with ✎, the size, that level's Add buttons, Undo/Redo and Done.
  - Show one card at a time, only when something is picked.
  - Add places things through spots. Move is a drag in 3D. Delete is in the card and can be undone.
  - Since round 29 (the owner, 25 December): everything is placed and sized by dragging, the numbers are in one closed row "Exact sizes", the interaction is the same for every component, and one short line says what to drag or click.

## Open owner calls

- **Round 47 (31 December): whole jobs, walked like a real tester, and the tree that keeps them.** Not on the canvas yet. What was found, what was repaired and seven questions for the owner: `notes/walkthroughs-round47-2026-12-31.md`; the tree: `notes/walk-tree.md`.
- **Round 46 (30 December): loose pigs stay loose in Farm view, and rooms and pens turn to fit the screen.** Not on the canvas yet. Note: `notes/farm-view-round46-2026-12-30.md`.
- **Rounds 36 to 45 (28 and 29 December): the developers' second report, and four passes of 50 testers with their repairs.** On the canvas since 30 December. What was found, what is open and where to go on: `notes/edit-layout-rounds36-45-2026-12-29.md`.
- **Round 35 (28 December): each step in a room shows only the marks it needs.** On the canvas since 30 December. Before and after, how it was tested and what is open: `notes/edit-layout-round35-2026-12-28.md`.
- **Round 34 (27 December): what two developers found in round 29, repaired.** On the canvas since 28 December. What was done, how it was tested and what is open: `notes/edit-layout-round34-2026-12-27.md`.
- **Round 33 (27 December): pigs in View.** On the canvas since 28 December. What it does, how it was judged and what is open: `notes/view-pigs-round33-2026-12-27.md`.
- Three questions from rounds 30 to 32 (where Back leads and what a click on the room next door does, pigs in a room that gets smaller, the section of a room that changes its kind) stand at the end of `notes/edit-layout-rounds30-32-2026-12-26.md`.
- Does a stall number ever become a place where an animal is recorded? For now it only shows in the room view.
