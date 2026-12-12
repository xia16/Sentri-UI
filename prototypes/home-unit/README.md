# Home and the unit: the canvas prototype (milestone 1)

The working prototype behind the Home rounds on the canvas [Sentri phone: My day and the agent](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28): Today, a step's rooms, the unit page, heat check and the room walk. It lives on this branch only and never merges; what the owner agrees is rebuilt into `ux/` and the atlas ([Canvas first](../../docs/design-workflow/README.md#canvas-first)). Milestone 1 of the [sitemap](../../docs/sitemap.md).

- `src/`: the engine. `unit33.js` + `unit33.all.css` are the base; `patch34.py` applies the asserted replacements that make `unit34.js`; `rc34.js` is the room module (the room's list, the walk, heat check), `step34.js` the fixtures, `unit34.css` the round styles.
- `checks/`: `mkone.py` / `mkpage.py` build pages from a start string (`room:R`, `task:heat:R:rec`, `walk:C05:R:t-walk`, …); `shot.mjs` and `measure.mjs` render and measure; `walk.cjs` (with `core.cjs`) walks every reachable state against the rules; `audit.mjs` checks every walked state for cut, overlapping or too-small text; `build_board13.py`, `board.mjs` and `bclick13.mjs` build and check the canvas board.
- `stories/`: click-through stories A, B, B2, C, D and `sheet.mjs` for contact sheets.

Snapshot of round 13 plus the unpublished fixes after it (map framing, re-spaced room list). Paths are relative to the repo; set `SENTRI_ROOT` to run them from elsewhere.
