---
name: fast-iterations
description: "18 Dec: owner wants faster iterations; a round of build+merge+farmer review+fix agents (~4 h) was \"a bit much\""
metadata:
  node_type: memory
  type: feedback
  originSessionId: a2634404-9812-4240-a113-9d857e62a1b6
  modified: 2026-12-18T15:57:54.968Z
---

18 Dec 2026, round 9 of Edit layout: three build agents (~75 min each), then a merge (45 min), then a review stage and a fix stage. At the review stage the owner asked "isn't this a bit much? we want faster iterations." I stopped the review and fix stages and published after a quick smoke check.

**Why:** the owner is the reviewer ("I'll tell you what's right and wrong", "we'll make more iterations"). A long agent review before they see anything slows the loop down more than it saves them.

**How to apply:**
- Keep rounds small enough to land within about an hour.
- Parallel build agents are fine. Skip the separate review and fix agents.
- Checks: tests, one smoke walk of the one screen, and a look at a few screenshots (see [[check-prototypes-before-publish]]). Then publish and let the owner react.
- Related: [[voice-items-one-round]], [[ship-small-changes-first]].
