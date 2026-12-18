---
name: check-prototypes-before-publish
description: Click through every state of an interactive canvas prototype locally (DC runtime + Playwright) before publishing; one WebGL renderer per 3D board, ten or fewer 3D boards per page
metadata:
  type: feedback
---
Before publishing an interactive canvas artboard, render it locally with the canvas's own DC runtime and click through every state (open/close each sheet, mid-animation frames), screenshotting and looking at each at full size.

**Why:** 27 Nov the owner found a white band under the job header and a misaligned ⌄ in the first prototype ("I want you to check that there is no bugs like this"); the local pass then caught a doubled status bar mid-animation and a truncated title on close.

**How to apply:** harness in the r10 scratchpad `proto/` (support.js = `artifact-type/dc-runtime.js` read from the canvas, served through `page.route`); capture frames at ~60/170/320/500 ms of each transition. Related: [[gate-must-catch-visual-defects]], [[motion-needs-held-frame]].

**3D boards (18 Dec):** a canvas page shares about 16 WebGL contexts across all its boards plus the canvas itself; past that Chrome drops the oldest board's 3D, so the first board on the page renders blank. Give each three.js board ONE renderer (draw thumbnails with it, never a second renderer), keep ten or fewer 3D boards on a page (earlier versions go to their own page), and test them together: `pens/ctx/ctxtest.cjs` in the 17 Dec scratchpad loads a page's boards in iframes and counts "Too many active WebGL contexts" warnings. The built-in browser caches the canvas: reload with a new `?r=` query before judging the live page.


## Index summary (moved 18 Dec)
click every state locally before publishing; one WebGL renderer per 3D board, ≤10 3D boards a page

**18 Dec:** a live board only takes clicks if its `project/canvas.json` entry has `"is_interactive": true`. Without it the canvas shows no Play button and the owner cannot interact ("i cant click an interact with it"). Only working boards get the flag, not static specimen sheets. People use it through the board's Play button, Play on canvas, or the link `<canvas url>#play-<file name without .dc.html>`. A local runtime test (dcboards.mjs, click.mjs) does NOT catch a missing flag: check the index entry before every publish of a live board.
