# Milestone loop

How a slice of the phone app goes from "the flow is settled" to screens the owner can approve with few or no detail notes. It runs inside the [design workflow](README.md) and uses its parts (PRD, operations table, `budget.md`, taste, the canvas, the gate). It adds a sitemap, a node card per screen, a second model working blind, and a loop that improves the workflow itself.

Owner, 2026-12-12: "I want us to perfect our workflow as we go along." The aim is work that reaches the owner about 95% ready, so the owner stops picking out small details each round.

## The shape

```
Sitemap ─► Discover ─► [owner: specs] ─► Explore ─► Assemble ─► [owner: milestone board] ─► Build into the atlas
   ▲                                                                                              │
   └──────────────────────── process note after every step, retro at every milestone ◄────────────┘
```

| Step | Output | Who looks |
|---|---|---|
| **0 · Sitemap** | [`docs/sitemap.md`](../sitemap.md): the app as a story map, every node with its status and links, the milestone line drawn across it | The driver keeps it current |
| **1 · Discover** | A [node card](node-card.md) for every node above the line, in its feature folder; the operations table and the 95% cut | **The owner reviews the specs.** The first checkpoint |
| **2 · Explore** | Versions of each shared part, from both models, drawn with the test data, judged and narrowed to one | The driver, a fresh reviewer, the other model |
| **3 · Assemble** | Screens from the chosen parts, at the real moments the node cards name | The driver, the reviewers, the mechanical checks |
| **4 · Show** | One milestone board on the canvas, newest on top, earlier boards kept | **The owner.** The second checkpoint |

The owner sees two things per milestone: the specs, and the milestone board. Small iterations stay in the work folder. Where the driver is truly torn, the board carries a lettered pair marked "which do you prefer", with the driver's pick already applied, and work goes on.

## 0 · Sitemap

[`docs/sitemap.md`](../sitemap.md) is the app as a user story map. The backbone is the worker's day. Each node has its feature folder, status, canvas board and open questions. The milestone line says what is in this round: everything above it is designed to finished UI or written as a spec; everything below waits.

**Think about the leaves before the base.** A node above the line whose parts are shared with nodes below it (a task card every task type uses, a pig card every action lands on) takes those nodes as **spec only**: their node cards are written so the shared parts are proven against them, but they are not drawn.

## 1 · Discover (words only)

For every node above the line, write its [node card](node-card.md) as a `## Node:` section of the feature's `budget.md`. The card ties every fact on screen to a worker's question and gives each fact a level, test data (typical, crowded, changed), its words and the scan key. Research comes first:

- **The farm.** How the job is really done: who, where, how often, with what in their hands. Cite industry sources (extension guides, breeding-company manuals, trade press) as **S**; mark reasoning as **I**.
- **What exists.** The current screens, the old flows and the rulings ([P1](principles.md#p1--start-from-what-exists)).
- **The operations table and the cut.** Per the [template](operations-template.md): the 95% line is drawn here, never in layout.

**The second model works blind.** The other model (Codex, currently GPT 6.3 Astra, sent with the drive plugin's `dispatch.py`) gets the same requirements and no screens, and writes its own cards. The driver merges: anything one found and the other missed is added, and every disagreement is decided in the card with a line saying why.

**The owner reviews the cards** before anything is drawn. A product rule that the cards raise goes to the owner as a decision item.

## 2 · Explore (versions)

Explore the **shared parts** first (the task card, a list row, a pig card, a progress strip, a note), then the screens. For each part:

1. **Versions.** 3 or 4 from the driver and 2 or 3 from the other model, drawn blind from the same brief, as plain mockups at 390px. They may break from the current look ([Room to design](README.md#room-to-design)).
2. **Filled with the test data.** Every version is shown with the node card's three cases: **typical**, **crowded** (the rare values together, between ordinary rows, not one at a time) and **changed** (before and after another worker's record or a late sync). A version that breaks on the crowded or changed case is out, however good the typical case looks.
3. **Replay first.** Every defect the owner caught in earlier rounds is a regression case (its failing data, in [`retros/`](retros/README.md)). Each version is drawn with them before anything else, and one that fails a regression case stops there.
4. **Judged**, in this order. A version that fails a step stops there:
   - **Spec check** (script, at 390 and 360, after fonts load): every size, weight and line height is on the type scale in `ux/design-system/README.md` for its role; the spacing and legibility checks pass. On trial for milestone 1, measured edge to edge: at least 8px from row content to a divider and from text to a trailing control; between two jobs in a list, at least 12px and twice the larger title-to-support gap in the pair; no support line as large or as heavy as its lead; at most one bold title per group. Clutter that can be measured never reaches a person.
   - **Squint test**: blurred, does the L1 fact of the node card win? Is there one hero per group?
   - **Cold scan test**: fresh reviewers with no context see only the PNG and answer from it, against an answer key written before the render. See [the scan test](#the-scan-test).
   - **Taste**: held against the owner's rejected examples c1–c3 ([taste.md](taste.md)) and the house references.
   - **Cross-critique**: each model critiques the other's best version in one paragraph.
5. **Narrowed to one**, then tweaked until every judge passes. It must beat the current part side by side at 390px ([Owner rules](README.md#owner-rules-binding-on-every-brief)), or there is no change.

## 3 · Assemble

The chosen parts are put together into the node's screens, shown at the moments the node cards name (the first sow of a round, a walk with three feed changes, a finished room with things skipped, a long note). The same judges run on the whole screen. Only then does the work go into the prototype, where the heavy checks (state walks, audits, stories) run once for the batch.

## 4 · Show

One board per milestone on the feature's canvas ([Canvas first](README.md#canvas-first)), with a title note: what changed, why, the picks, and any lettered pair. Earlier boards stay. The owner's agreement on the board starts the build into the atlas as usual.

## The scan test

What a worker sees at a glance decides whether a screen works. AI reviewers can't time a worker's five seconds, so the test checks what a screen says first, and what it says when read.

- **Answer key first.** Before the render, the node card's moment gets three ordered answers (for example "adjust feed", "two sows", "0 of 2 done"), the wording that counts as right, and the dangerous confusions (reading due as done, a change paired with the wrong sow).
- **The image.** The bare first view at 390 and 360, bars in place, no file names or labels that give it away. The current screen and the candidate are tested apart, never side by side.
- **Two questions, fresh sessions.** Three fresh reviewers per image per question, the same model, nothing else shown, one answer each:
  1. *Eye order*, from the PNG at half size: "What catches your eye first, second and third? Give where it is and a short label. Don't guess."
  2. *Meaning*, from the PNG at full size: the moment's three questions in plain words ("What job comes next? How many pigs need it? How much is done?"), answered in three short phrases or "unknown".
- **Pass** when at least two of three reviewers match all three answers in order, for each question, at both widths. One dangerous confusion fails outright. Near-identical cases (one feed change and two) are both tested, so a guess shows.

## The process note and the retro

**After every step**, the driver writes a process note in [`retros/`](retros/README.md): what slowed us, what the owner had to catch, and the one change to the workflow that would have caught it. A catch by the owner becomes a rule in the [ledger](rules.md) under the principle it broke, as the ladder already says.

Each catch is also kept as a **regression case**: the data and the render that failed, replayed at the start of every later round that touches the same part. A check that comes from it is kept only if it fails the old case and passes the [house references](references/README.md).

**At every milestone**, a retro:
- Start with the last retro's actions: done or not, and did they work.
- **The measure:** of the changed states the owner saw, the share that needed no detail fix on first showing. Aim for 95%. Product decisions don't count against it; repeats and serious errors are reported apart.
- Pick at most three actions, each a concrete change: a check, a field in a template, a line in a brief. Prefer a check.
- The actions land as one workflow PR, separate from design PRs.
