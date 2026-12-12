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

### 12 Dec · canvas · overview page and explore page
- **Done:** the canvas now opens on Overview (one board: where we are, the map, what each screen must answer, farm numbers, questions waiting on the owner, how the canvas is organised). Explore · milestone 1 is the playground; the old Home page is "Home · rounds". Owner rule (12 Dec): high-level overview first, every exploration on its own page, explorations move to Archive once a feature is set.
- **Slowed us:** one old board had no page set; adding a page in front moved it onto Overview. Fixed by giving every board a page; the publish step now asserts that.
- **Next time:** check `page` on every board and note before publishing a new first page.

### 12 Dec · explore · the room's list, round 1
- **Done:** four blind versions (ledger, rings, to do/to watch, tiles) × five states (typical, crowded, part done, finished with open, no tasks), spec check clean on all; A picked, refined to A2 (target in the line under the name, one figure column, plain type for values, a long note folded, Monitor marked with an eye), cold scan test by three fresh readers.
- **Scan test A2:** meaning passed 3 of 3 (Monitor read as a watch count, target as a target, Day 2 of 3 as a day, nothing done yet). Eye order failed: the room title and the big "44 sows" came first; in the crowded room the grey note pulled the eye. They also tripped on: "left" too small to see, "3 open" read as double counting next to the left figures, the step bar's "2" badge next to "Room 1 of 3". A3 fixes the first three; the step bar is its own part (logged for the Today/step bar round).
- **Learned:** the spec check passes things a reader still trips on (unit words too small to be seen; two counts for one idea). The scan test earned its cost on the first try; keep it for every finalist. Mono type for values with words in them ("16 to 18 mm") looks clunky; plain type with tabular figures reads better.

### 12 Dec · explore · the room's list, compared with round 13
- **Owner caught:** "did you compare this version vs our old one?" It had not been done. Side by side at phone width, A3 does not beat round 13: it drops the task icons, swaps the ruled "0/5" progress for "5 left", drops the round from the title ("Heat check", not "Heat check - Morning"), puts the result in the description line (ruled: batch + Day x of y only), adds a "Start" cue (ruled: no Start), and fills the step bar's "2" badge in green (round 13 kept it outlined; the cold readers' "badge" complaint came from that change). A3 is better only on surfaces (tint sheet, white boxes, no grey box inside a white card), from → to feed amounts, and a folded long note.
- **Learned:** exploring blind is fine for ideas, but a finalist must be put beside the current approved screen before any test, and checked against every ruling, not only judged by cold readers. Cold readers cannot know the rulings; they can only say whether something reads.
- **Next time:** Explore order is blind versions → side by side with the current screen → rulings check → scan test. The current screen is the baseline column on every explore board.
