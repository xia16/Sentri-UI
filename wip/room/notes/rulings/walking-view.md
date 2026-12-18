---
name: walking-view
description: "30 Nov owner idea — the unit list as the worker's field of view (both sides of the alley side by side, ahead up, done pens sink back); first drawing v211"
metadata:
  node_type: memory
  type: project
  originSessionId: d8fb9968-6b8a-49da-807c-68e937126750
  modified: 2026-11-30T07:54:45.478Z
---

30 Nov 2026 the owner asked for the unit list to match "exactly the field of view of the user": walking an alley you see pens on both sides, so A1 and B1 sit next to each other (not A1, B1 in one column); a subtle mark when a pen's work is done so workers don't read pen numbers to re-orient. Owner: "so it's kinda like pen view?" — yes: the Pen map zoomed into the alley you stand in (one component, two zoom levels).

First drawing (canvas v211, Unit page): board WalkView (x 480, y -7320, 7 phones) + interactive WalkPhone (x 0, y -7320). Built in scratchpad u/unit_src.html (patch13, data-view="walk"): LOGIC.alley (door → A|B pairs by pen index → far wall/end row → turn → D|C walked back, sides swapped → door), LOGIC.penState (work/done/none/empty/plain); ahead is up (door at bottom, start scrolled to bottom); dashed "here" line at 60% with an arrow; after an answer the view eases to the next pen with work; done pens tint and fold to code + tick; header map button → room from above (alley gaps, pens tinted, you ringed, tap to walk there).

Open (asked, not ruled): ahead-up means swipe down to go forward; which door they came in; group pens make tall half-width cards.

**Why:** smooth walking for gloved farmers; orientation without reading codes.
**How to apply:** iterate on this board; keep the consolidated To do/Actions board as the chosen unit chrome. Related: [[actions-redesign]], [[pen-map-next]], [[pens-orient-explore-not-build]].

30 Nov later (owner): think in terms of human field of view — pens ahead auto-open within a horizon; scroll SNAPS forward; fast jumps by pinch-out / the pen map and tapping the place (spatial memory, not pen numbers); NO auto-rotate at the lane end — the user rotates the canvas (two-finger spin, like a canvas). **Pens never change shape or size** ("not exactly fisheye, we shouldn't mutate the shapes"): draw to scale; open/closed only changes what shows inside. v212 fix: done/none pens keep full size (tint only). Next build (not started): to-scale canvas, horizon of open pens, snap steps, pinch-out = whole-room map, tap to jump, rotate gesture + button.
Old phone page (RETIRED 30 Nov, do not publish there; build on the main canvas UNXAnopBzeWSC5jTNFTm28): https://claude.ai/artifact/F4Bbre6xnRFV4rbepE2tEX (scratchpad u/make_phone.py builds phone/index.html from unit_src.html; hashes #walk #barn #unit).
30 Nov, clarified (owner): far pens COLLAPSE (mental capacity), not shrink; scrolling forward auto-expands. Built (patch14, canvas v214, phone v2): horizon = the step you stand at + steps ahead within 700 cm of alley (1–2 big pens, ~10 stalls) open, everything else (ahead and behind) folded to its header line; when scroll settles (140 ms) the step at the 60% line becomes current, opens its horizon and snaps. No visible "here" line or arrow (owner: not needed); the alley gutter shows small quiet chevrons pointing ahead. Empty pens span their full length as dashed outlines. Still open: pinch/rotate canvas, scroll direction, starting door.
30 Nov, round 3 (owner): no Door chip or Lane A/B labels (redundant); NOT a snap — pens open GRADUALLY as you walk up; empty pens are a place (not floor colour, not white). Built (patch15, canvas v215, phone v3): no page scroll in the walk view — a position `pos` (steps from the door) moved by drag/flick (finger down = forward)/wheel; every step placed from pos (current at 60%, ahead above, behind below) and opened by LOGIC.openness(ahead cm, passed steps): full within 250 cm, ramping over 700 cm, folding over one step once passed; answers glide to the next work. Empty pens hatched; missing side a flat grey block. (Don't name a mount-scope variable `t` — it shadows the strings function.)


## Index summary (moved 18 Dec)
30 Nov: unit list as the field of view (both sides of the alley, ahead up, done pens sink); first…
