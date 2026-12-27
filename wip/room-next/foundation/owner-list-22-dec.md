<!-- Pasted by the owner on 22 December 2026. A rewritten list of the feedback on rounds 12 and 13, not the exact words. Kept unchanged. -->

# Round 13 — Your original feedback

## 1. Room map and zoom levels

- [ ] The zoomed-out view feels like a compressed version of the zoomed-in view. Both levels serve almost the same purpose.
- [ ] Explore making the overview an actual abstract floor plan showing stall layouts, group housing, occupancy, corridors, doors and work icons.
- [ ] Reserve individual pig information and operational details for the working view.
- [ ] Maintain a readable minimum scale for large rooms, allowing users to pan.
- [ ] Remove the up/down navigation arrows from the overview. They should appear only after a pen is selected.
- [ ] Users should be able to start from any pen and change their starting position freely.

## 2. Group pens and internal stalls

- [ ] Clicking a group pen should open the pen itself before selecting an individual pig.
- [ ] Large group pens may require another level of navigation.
- [ ] Pens containing individual stalls should communicate their internal spatial arrangement.
- [ ] Single-occupancy stalls can open the pig directly.
- [ ] Production status belongs to each individual pig, even when every pig in the pen shares the same status.
- [ ] Each gilt should display her own production stage and age beneath her tag.
- [ ] Heat history such as “No heat yet” and “1 heat seen” is confusing in the general walk view. Reserve it for the relevant task overlay.

## 3. Disorienting automatic navigation

- [ ] Selecting a production task should never automatically zoom in or reposition the map.
- [ ] Selecting Dose, Watch, Fix or another daily category should preserve the current location.
- [ ] Selecting a specific work group should only change the overlay, even when there is just one matching pig.
- [ ] Users should decide when to navigate to another pen.
- [ ] Switching tasks while standing at A31 should leave the user at A31.

## 4. Production task overlays

- [ ] Active overlays currently communicate too little beyond changing the background colour.
- [ ] The general room walk should display production status.
- [ ] Each production overlay should communicate the action required and relevant task-specific information.

| Context | Information to communicate |
|---|---|
| Room walk | Bred 28 days ago |
| Pregnancy check | Check pregnancy |
| Return check | Check for return to heat |
| Heat check | Check heat · Expected today |
| Heat check | Check heat · Expected in 2 days |

- [ ] An estimated future heat date should not imply that today's scheduled check can be skipped.

## 5. Room-walk task organisation

You felt the production workflows were generally decent, while the smaller daily tasks were particularly messy.

- [ ] Rethink the granularity of daily tasks. Organise them around what workers need to do.
- [ ] Group doses by medicine, with the number of affected pigs.
- [ ] Selecting Amoxicillin should highlight all relevant locations.
- [ ] Keep useful to-do lists showing the affected pens and pigs.
- [ ] Apply appropriate grouping to Fix, Watch, Note and other daily activities.
- [ ] Walk through every task as an actual worker would, identifying unnecessary steps and confusing interactions.

## 6. Feed changes

- [ ] The Feed drawer is excessively cluttered.
- [ ] Too many batch details, quantities, exceptions and confirmation controls compete for attention.
- [ ] Start with concise batch summaries.
- [ ] Reveal previous and new amounts, exceptions and their reasons when relevant.
- [ ] Make confirmation deliberate and visually clear.
- [ ] Preserve the reason behind feed adjustments so workers understand why they are making them.

## 7. Watch and monitoring

- [ ] Remove the dynamic “How does she look today?” questionnaire.
- [ ] Remove mandatory Better, Same and Worse assessments.
- [ ] Treat monitoring conditions as persistent status tags.
- [ ] Leaving a condition untouched means it remains active.
- [ ] Allow users to remove the condition when it resolves.
- [ ] Show the actual condition and duration, such as **Off feed · Day 1** or **Lame · Day 2**.
- [ ] Avoid generic “Monitor →” entry points that conceal the actual issue.

## 8. Production results and icon conflicts

- [ ] Recorded production results currently compete with and sometimes displace outstanding daily-work icons.
- [ ] Ticks and crosses should remain scoped to the relevant production task.
- [ ] The zoomed-out overview should primarily support orientation and identifying outstanding work.
- [ ] Returning to Room walk should remove production-result decorations.
- [ ] Updated production status can remain visible in the detailed pig view.
- [ ] Independent monitoring conditions and equipment issues must remain visible after completing production work.

**Your example:** A12 was recorded as returned to heat while still having a monitoring condition. The red cross and Watch eye together made the overview confusing.

## 9. Pig drawer information hierarchy

- [ ] The drawer frequently feels like text piled together without a designed hierarchy.
- [ ] Clearly separate production information from everyday issues.
- [ ] Make the pig's identity and production status the foundation of the card.
- [ ] Present production actions in a dedicated area.
- [ ] Present daily issues as horizontally scrollable, descriptive tags.
- [ ] Avoid treating Pregnancy check, Monitor, Fix and other activities as identical navigation rows.
- [ ] Keep useful pig information visible even when there are no outstanding tasks.
- [ ] Simplify completed-result cards so batch, parity, history, timestamps, consequences and Undo do not all compete equally.

## 10. Drawer nesting and task switching

- [ ] Multiple nested drawer levels cause users to lose their bearings.
- [ ] Avoid requiring users to repeatedly navigate backwards to understand which pig they are working on.
- [ ] Explore contextual pop-ups, temporary sheets or inline interactions.
- [ ] Preserve the selected pig and current workflow when opening a secondary issue.
- [ ] Make switching between production and daily activities intuitive and consistent.

## 11. Stable execution controls

- [ ] While performing a production task, users should still see other outstanding issues on the pig.
- [ ] Replace generic secondary actions with descriptive, scrollable tags.
- [ ] The presence of additional issues must never change the position of primary action buttons.
- [ ] Keep actions such as **In heat** and **Signs** in predictable positions across consecutive pigs.
- [ ] Workers should be able to operate familiar controls with minimal attention to the phone.
- [ ] Completing or dismissing a secondary activity should return users to the original production context.

## 12. Overall visual consistency

- [ ] Apply a consistent component system across every drawer and workflow.
- [ ] Use spacing, grouping, surfaces and visual layers to establish hierarchy.
- [ ] Avoid relying solely on bold typography.
- [ ] Avoid multiple equally prominent actions competing for attention.
- [ ] Preserve the visual language established in Home.
- [ ] Balance operational efficiency with information density.
- [ ] Make deliberate decisions about which information to omit.

The B09 screenshot was an **example of poor visual hierarchy**, where Heat check, Fixed and the navigation arrow competed for attention. You specifically clarified that it was simply an example of what to avoid.

## 13. Design and verification process

- [ ] Consolidate all feedback before starting implementation.
- [ ] Think through the entire interaction model before making individual fixes.
- [ ] Explore multiple design alternatives and compare them critically.
- [ ] Iterate independently over several passes.
- [ ] Test the workflows from a worker's perspective.
- [ ] Review visual consistency across quiet, busy and exceptional states.
- [ ] Check interruptions, task switching, navigation and completion.
- [ ] Preserve the previous version for comparison.
- [ ] Only finish once the overall experience has been thoroughly considered and reviewed.

---

**The overarching principle you emphasised throughout this round** is that workers should always understand where they are, which pig they are looking at, what requires attention, and what their next tap will do. Every additional piece of information should earn its place.
