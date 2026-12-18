---
name: canvas-first
description: "2026-11-02 owner rule: all prototype work shown on a self-contained canvas first; atlas/prototypes/merge only after the owner agrees"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 842446b6-6a3b-4420-8b52-f5ca74a9a4d8
  modified: 2026-11-02T06:35:58.782Z
---

All prototype work (new/changed screens, explorations, product rounds, polish) goes on a **Claude Design canvas** first (Artifact tool, quickstart intent design → type Design, Sentri design system installed; link in `features/<id>/canvas.md`). Real prototype renders uploaded as assets, one 390×844 artboard each, rows by step, captions as notes, questions in a note. `scripts/canvas.mjs` only makes an offline copy. Count canvas: https://claude.ai/artifact/2SXtYQML5GGP7W33176wvn. Nothing goes into `ux/` prototypes, atlas.json or merges until the owner agrees on the canvas; then build, gate, merge.

**Why:** owner, 2026-11-02 ("lets all work in canvas, and when i agree thats when we go and push merge to atlas"). The owner asked for Claude's native canvas, not a hand-built HTML board.
**How to apply:** give the owner the canvas link and stop. Workflow PRs 293 (merged) and 295 (native canvas). Refines [[owner-approval-is-design-gate]] (agreement on the canvas is the approval) and [[ship-small-changes-first]] (it ships after the canvas is agreed). See [[count-round]].


## Index summary (moved 18 Dec)
2026-11-02: all prototype work on a self-contained canvas (scripts/canvas.mjs); atlas + merge only…
