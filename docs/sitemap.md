# Sitemap: the phone app

The phone app as a user story map. The **backbone** (left to right) is a worker's day; under each step hang the screens and the leaves that land there. The **milestone line** says what the current round covers. How it is used: [milestone loop](design-workflow/milestone-loop.md). Each node above the line gets a [node card](design-workflow/node-card.md).

The console (desktop) is a separate product and not on this map.

**Status:** **agreed** (owner agreed on the canvas or approved in the atlas) · **in design** (on the canvas, not agreed) · **spec only** (a node card proves the shared parts against it; not drawn this milestone) · **not designed**. The canvas for Home and the unit is [Sentri phone: My day and the agent](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28) (Home page, newest round on top).

## Backbone

| 1 · Start the day | 2 · Follow a step | 3 · In a room | 4 · Do a task | 5 · A pig or a pen |
|---|---|---|---|---|
| Today | A step's rooms | The unit page | Heat check, Room walk | Sow card, pen notes |

## Milestone 1: a worker's day on the plan

Designed to finished UI:

| Node | Where it lives | Status | Feature folder |
|---|---|---|---|
| **Today**: numbered steps, notes, the farm map, Now and finished steps | Home | in design | [workbench](../features/workbench/PRD.md) |
| **A step's rooms**: the room's list (primer), the pager across rooms, the step bar | Home → step | in design | [workbench](../features/workbench/PRD.md) |
| **The unit page**: the map (aisle and pen level), lanes, doors, turn, search and scan, the bottom card | Home → step → room, or a room tapped off-plan | in design | [workbench](../features/workbench/PRD.md), [find-pig](../features/find-pig/PRD.md) |
| **Off-plan entry**: a pen tapped without following the plan | the unit page | in design | [workbench](../features/workbench/PRD.md) |
| **Heat check**: start, one sow (In heat / Signs), the overview, Finish and End | a room | in design | [heat-check](../features/heat-check/PRD.md), [heat](../features/heat/PRD.md) |
| **Room walk**: its jobs, pen by pen, Finish with jobs open | a room | in design | [inspection](../features/inspection/PRD.md), [backfat](../features/backfat/PRD.md), [feed-plan](../features/feed-plan/PRD.md), [temperature](../features/temperature/PRD.md) |
| **Sow card and pen notes**: what a tap on a pig or a pen shows | the unit page | in design | [pig-profile](../features/pig-profile/PRD.md), [workbench](../features/workbench/PRD.md) |
| **The Actions drawer**: the ··· entry and its list (General, then the stage's own) | the unit page | in design | [workbench](../features/workbench/PRD.md) |

Spec only (their node cards prove the shared parts; not drawn):

| Node | Why it is here | Feature folder |
|---|---|---|
| **Pregnancy check**: a data request that ends by itself | another task type in the same room slots | [pregnancy](../features/pregnancy/PRD.md) |
| **Return-heat check** | a heat check variant on served sows | [return-heat](../features/return-heat/PRD.md) |
| **Treatment and monitoring**: a pig to treat, a pig to watch | lands on the sow card and the walk | [treat](../features/treat/PRD.md), [health-record](../features/health-record/PRD.md) |
| **Breeding**: a sow in heat goes on to be served | what follows an In heat answer | [breeding](../features/breeding/PRD.md) |
| **Offline, sync and another worker's record** | interrupts every task in a room | [data-sync](../features/data-sync/PRD.md) |

## Below the line (later milestones)

| Node | Status | Feature folder |
|---|---|---|
| Action forms: Move, Record dead, Count, fault report, feed adjustment, Identity | not designed for the new app | [move](../features/move/PRD.md), [report-death](../features/report-death/PRD.md), [environment](../features/environment/PRD.md) |
| Pig profile | not designed for the new app | [pig-profile](../features/pig-profile/PRD.md) |
| Farrowing room and Piglet processing | agreed (older app; left as they are) | [farrowing](../features/farrowing/PRD.md), [piglet-processing](../features/piglet-processing/PRD.md) |
| Weaning, Transfer, other checks | not designed | [weaning](../features/weaning/PRD.md), [post-farrowing](../features/post-farrowing/PRD.md) |

## Keeping it current

The driver updates a row whenever a node's status, folder or canvas board changes, in the same PR as the change. A node moves above the line only at the start of a milestone.
