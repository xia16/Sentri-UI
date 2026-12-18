---
name: farm-legibility
description: "Sentri is read in barns — acted-on text ≥13px, quiet descriptive text may be 11px, size follows hierarchy; contrast 4.5:1; footer/dock buttons 56px, other targets ≥44pt"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a6d2b693-fbca-4ef2-a3db-f3fb45dc4f9a
  modified: 2026-10-11T15:10:46.195Z
---

Design every Sentri screen for the farm: barn light and glare, gloves, one hand, a phone at arm's length, two-second reads. The owner set this on 2026-10-10.

**Revised by the owner on 2026-10-11.** The first law ("nothing under 13px, body 16px") made screens bulky, "like a bulky brute". With everything big, there was no hierarchy left. The owner's verdict: "there can be small texts that are descriptive information". The current law, chosen by the owner:
- Text a worker reads to act on is at least 13px. That covers control labels, values they act on, row titles and warnings.
- Quiet descriptive text may be as small as 11px. That covers labels, units, timestamps, chart axes and who/when.
- Nothing is under 11px except the status bar.
- Size follows hierarchy: one large value, small quiet labels. Never enlarge text just to clear a floor.
- Contrast is at least 4.5:1 (7:1 for 16px+ values acted on). Disabled is never faded.
- **Button sizes (owner, 2026-10-12):** footer and dock buttons (the full-width bottom actions) are **56px** tall. Every other button and tap target is at least **44pt**. This replaces the earlier blanket 48px.

**How to apply:**
- `scripts/check-legibility.mjs` enforces 13px inside controls and 11px elsewhere.
- A legibility pass fixes only real defects (invisible labels, faded disabled states, small targets). It never inflates a refined screen.

Related: [[mechanical-pass-is-not-a-pass]], [[information-budget]], [[copy-fits-component]].


## Index summary (moved 18 Dec)
barn reads: acted-on text ≥13px, quiet descriptive ≥11px, size follows hierarchy; contrast 4.5:1…
