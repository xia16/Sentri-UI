---
name: touch-states-only
description: "Sentri is a touch app — no designed focus, hover or keyboard states; check web-derived standards against the phone"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a6d2b693-fbca-4ef2-a3db-f3fb45dc4f9a
  modified: 2026-10-10T04:10:39.411Z
---

Sentri components design only touch states: default, pressed, selected, disabled (with reason), error, loading/waiting, empty, long/Chinese. No Focus or Hover state, no keyboard rows. The owner (2026-10-10) on a Segment "Focus" specimen: "this is a mobile app, why is there a focused UI?" Screen readers (VoiceOver/TalkBack) draw their own focus.

**Why:** the component standard was distilled from web systems (M3, Atlassian, TDesign web, WCAG) and its checklist line 10 demanded a visible focus ring and keyboard row; every builder followed it, so 40 Focus specimens appeared.

The owner also named a structural cause: the atlas nav put Components, Copy, Backlog and Old UI beside the Mobile/Web switch, as if platform-neutral. Every feature in Mobile is the mobile app, and its components, copy and backlog belong to it; the hierarchy is platform first.

**How to apply:** when borrowing any rule from a web design system, check it against a gloved one-handed phone user first. Accessibility for Sentri = screen-reader role/name/state, 48px targets, no gesture-only action, reading order. Related: [[gate-must-catch-visual-defects]], [[improve-not-redraw]].
