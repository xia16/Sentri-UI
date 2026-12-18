---
name: back-close-reset-clear
description: "Sentri drawer exits and reset verbs — Back steps back a level, ✕ closes the drawer, Reset restores filter defaults, Clear empties entered input"
metadata:
  node_type: memory
  type: project
  originSessionId: a6d2b693-fbca-4ef2-a3db-f3fb45dc4f9a
  modified: 2026-10-10T08:02:06.501Z
---

Owner decisions, 2026-10-10:
- **Reset vs Clear**: Reset returns controls to their defaults (filter sheets — defaults aren't empty, e.g. "Any time", "Any"); Clear empties something the user entered (a field, a note, a count). Both filter sheets say Reset.
- **Footer Back = leave** the drawer/page and return where you came from, keeping the draft (owner: "back should just go back, meaning closing the selector"). Every drawer has exactly one. **Header "‹ <Parent name>" = up one level**, only in drawers with levels, never labelled "Back". **No ✕ on drawers.** The commit ("Done · n") applies and closes. Swipe down / scrim = Back. The owner asked for this to be a written convention.
- **No breadcrumbs in mobile drawers** ("All › Diseases › Respiratory diseases" gives no value on a phone); the back label names the parent, the title names the current level.

**Why:** matches iOS/Material conventions and scales to drawers that push sub-pages; removes the ✕-plus-Back duplication on every drawer.

**How to apply:** Sheet header/footer and PickerField cascade follow this; strings.json registers Reset and Clear with one meaning each. Native: short choice lists map to native list sheets (Android modal bottom sheet, iOS sheet/menu); wheel pickers only for long ordered values (dates, numbers) — poor with gloves. Related: [[touch-states-only]], [[copy-fits-component]].


## Index summary (moved 18 Dec)
Back = up a level, ✕ = close drawer; Reset = filter defaults, Clear = empty input; no mobile…
