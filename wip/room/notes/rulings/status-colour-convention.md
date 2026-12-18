---
name: status-colour-convention
description: "One status colour convention for every task, MERGED 2026-11-02 (PR 297) — one hue per status, size picks the shade; tonal fills for numbers, clean marks for bars"
metadata:
  node_type: memory
  type: project
  originSessionId: 17d9805e-5826-4e67-a5d1-d53ccb7a220d
  modified: 2026-11-02T09:38:28.720Z
---

The owner agreed on the canvas https://claude.ai/artifact/BTzQ8Y3zBiv41WL3wshJyq (2026-11-02); it was built and merged in PR 297.
- **Statuses:**
  - Done: green.
  - Today / in progress: blue.
  - Late / needs you: amber / yellow.
  - Waiting: the empty `handle` track, or an outline.
  - Act now: red, with exactly one red signal per row (the word with its "!"; the figure stays ink).
- **Shade by size:**
  - Shapes holding a number (Schedule cells, End task counts): light fill + same-hue ink — `done-fill`/`done-fill-ink`, `progress-fill`/`-ink`, `amber-fill`/`-ink`.
  - Thin marks (bar and day segments, dots): `done-mark` #5fae6e, `progress-mark` #6f9fdc, `late-mark` #e8b33c.
  - Words: the dark ink.
  - Not a status: `neutral-mark`.
- **Late vs overdue:** a task past its plan is late ("1 day late"), never red. Red means overdue animals, deaths, danger and the destructive hold.
- **Green button:** the only one is Counting's "+ Born alive" (`count-key` #258048, white label).
- **End task:** rows in the bar's order (Done · Still farrowing · Leave the batch), with the amber "!" on Leave the batch.

**Why:**
- The owner found the drifted palette (six greens, sage vs slate) grey and muddy.
- The muted mid tones with mixed white/black numbers looked "dirty"; the tonal fills won.
- The full red act-now rows were "harsh".

**How to apply:**
- New screens use these tokens only. The gate enforces it since PR 298 (MERGED 2026-11-03): "colour family on changed screens" (scripts/check-colours.mjs) fails a new stray colour (>ΔE 2 from every token) or a new role break (red outside act now, two red signals in a row, a green button fill other than count-key, a status part outside the status set); main's existing ones are debt. New status parts can carry `data-status-part="bar|cell|disc|dot"`.
- Owner, 2026-11-02: colour-blind compatibility is not a requirement (don't tune the palette for CVD); parts still stay gapped and named.
- The rules live in ux/design-system/README.md › Colour. See [[end-task-ruling]] and [[surfaces-rule]].


## Index summary (moved 18 Dec)
MERGED 2026-11-02 (PR 297): one hue per status, tonal fills for numbers, clean marks for bars; one…
