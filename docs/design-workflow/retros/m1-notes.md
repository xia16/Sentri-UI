# Milestone 1: process notes

Milestone 1 is "a worker's day on the plan" ([sitemap](../../sitemap.md)). Notes run oldest first.

## Before the loop (rounds 9–13 on the canvas, 11–12 Dec 2026)

What the rounds before this workflow taught, as the starting baseline for the measure.

- **Owner caught (rounds 12–13):** "there might be multiple feed curve changes", "Monitor is just a number, there is no completion", "eww what are these colors? how do we even get into this page, what is it for", "did this pass your UI styling? It's so crammed", "I don't see any clear improvements". Five catches in two rounds.
- **Slowed us:** most time went to exhaustive state walks and map edge cases after every small change; checks measured text that was cut or overlapping, never crowding or hierarchy. Changes were made one at a time inside the full prototype, so no alternatives were ever compared.
- **Would have caught it:**
  - multiple feed changes: the node card's crowded test case, drawn in every version (now the [node card](../node-card.md));
  - Monitor's completion and the Rounds page: the chain story → question → fact (a fact that answers no question is not shown);
  - crammed: the spec check and the squint test before the owner sees anything;
  - no clear improvement: versions side by side against the current screen, from two models.
- **Next time:** draw versions as plain mockups and only move the winner into the prototype; run the heavy checks once per batch.

### 12 Dec · sitemap · the workflow itself
- **Done:** the milestone loop, the node card, the sitemap, the phone app words in the glossary, this folder.
- **Second model:** GPT 6.3 Astra critiqued the proposal blind (3 minutes). Taken: test cases together (crowded, changed) instead of one rare value at a time; an answer key before the render and a two-part scan test with three fresh reviewers; measured crowding rules on trial; the measure as a share of states needing no detail fix; regression cases replayed first; the node card inside `budget.md`; provisional states for open product rules. Not taken, because the owner asked for them: dropping the owner's review of the specs, dropping versions per part, dropping process notes. Its ten heat check and room walk cases go into the node cards.
- **Owner caught:** none yet.
- **Next time:** send the second model the brief at the same moment the driver starts drafting, so both drafts exist before either is read.

### 12 Dec · discover · node cards for milestone 1
- **Done:** node cards for Today, a step's rooms, the unit page, the sow card and pen notes, the Actions drawer (in `features/workbench/budget.md`), heat check (`features/heat-check/budget.md`) and the room walk (`features/inspection/budget.md`), with sourced farm research for both tasks. The spec check (`prototypes/home-unit/checks/spec.mjs`) is ready for Explore.
- **Slowed us:** a copied script carried a local machine path into a pushed commit; the branch was replaced within minutes. Copying files into a public repo needs the privacy grep before the commit, not after.
- **Learned from the research:** rounds are 40–120 sows (300–500 on a heavy day), not 14; the commonest error is the next stall's sow; Monitor is 1–5% of a room and over 10% in an outbreak; feed steps move a whole batch on one day. The crowded test cases now use these numbers.
- **Spec check, first try:** on a test pair it failed the crowded list only for its bold targets; the gap rule (12px, twice the inner gap) passed it. The gap rule alone may be too loose; it is tried on the real round 13 list in Explore before it is trusted.
- **Owner caught:** "do not use astra 6.3 that much", then "just use 6.3 astra when you think is necessary": the second model is Astra only, used where a blind second view changes the result, not as a routine step in every part. `milestone-loop.md` makes it routine; that is fixed in the milestone's workflow PR.
- **Next time:** run the privacy grep as part of every commit that copies files in.

### 12 Dec · discover · merging the second model's blind cards
- **Done:** GPT 6.3 Astra wrote the same node cards blind (11 minutes, about 12,000 words); a helper listed the differences. Taken: the room pager, the tag clash (two tags ending 9999), "unseen" for sows never reached (open already means jobs left), End naming the batch and the rooms still open, saved-at-tap and corrections that keep the first mark, from → to feed amounts at a pen, the ask answered by a reply, Saved work on Today, the sow's main finding outside a task, Adjust feed and the subject in the Actions drawer, offline closings. Not taken, each against a ruling: a "Whole room" view (8 Dec), compass door names (9 Dec), one answer shared by two scanned sows (each sow gets her own answer), condition scoring by eye (12 Dec), subject-first actions (30 Nov).
- **Learned:** the blind second set found about twenty real cases mine lacked, mostly the "changed" kind (other workers, sync, corrections). A one-off blind discovery is worth its cost at the start of a milestone; the brief should carry every ruling, not only December's (it broke five older ones it never saw).
- **Owner caught:** none on this step yet.
