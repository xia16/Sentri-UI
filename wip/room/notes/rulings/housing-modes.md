---
name: housing-modes
description: "30 Nov write-up \"Where tasks happen\": three housing modes, two pen-type settings (holds one/group; animals stay put/move), task-by-place matrix; Claude Doc DNfcg7xbctLWHsAgEJJxMB"
metadata:
  node_type: memory
  type: project
  originSessionId: d8fb9968-6b8a-49da-807c-68e937126750
  modified: 2026-11-30T09:40:27.933Z
---

30 Nov 2026, after the walking-view rounds, the owner stepped back: "we need to first know what options/modes there are" and "let's fully write these up". Doc **Where tasks happen**: https://claude.ai/artifact/DNfcg7xbctLWHsAgEJJxMB (Claude Doc, sections: why, two settings per pen type (2x2 drawing), housing modes, where people walk, free-access/feeders/identity, task by task, what the unit page does, open questions).

Agreed in discussion (owner):
- Unit page draws places in walking order; **a task is done per animal and adds up by the place she belongs to**.
- Two pen-type settings in the console pen-type setup (栏位类型): holds one / a group; animals stay put / move around (+ tagged vs untagged from the pigs). Proposed, not ruled.
- Heat check varies most (sows in stalls, gilts in group pens always, returns in EU group gestation); farrowing always in a farrowing crate/pen.
- Free-access: locked for weeks = stall (recorded as a move into the stall); free = group pen with a due list + scan; feeding lock-ins not tracked. ESF needs RFID; Chinese farms without electronic tags keep sows in fixed stalls (stall = identity). Support scan AND visual-tag pick from a short due list.
- Tags don't help the worker; show production status + time and task state.

Open questions are in the doc (pen-type settings, first farms' modes, ESF now or later, free farrowing, which alley for heat check, not-due stall display, list direction, scanners).

Related: [[walking-view]], [[game-feel]], [[actions-redesign]].

30 Nov later (owner): three modes are too coarse — "different pen types literally change how users log data and how the unit view looks; inside free pens we can't just show empty pens and a pig list; optimise for every pen type possible for each task, and ad hoc tasks too". Doc now has "By pen type: how each room looks" (12 pen types: room look, how you find the animal, what each animal shows; free-access free = one area with stalls as a quiet band + sows grouped by state, scan drops a marker; ESF = feeder stations as landmarks + feeder data; gilt/sow group pens = tiles sorted by tag, tag shown big there only) and "By task: how it is logged in each place" (task × stall/crate, small group, large group, incl. ad hoc actions; inside a task, actions start preset to where you are). Next: draw each pen type's look on the canvas.

30 Nov (owner): design for EVERY pig farm ("we need to cover all cases"): gilt heat check supports paint+count then identify, read tag on the spot, or identify at the move. ESF: we will integrate (owner asked about scraping to avoid vendor devs; advised read-only via exports/local DB/ISO 11787 ADIS/scrape as last resort through an on-farm agent; no writes by scraping). Owner: "bear it in mind so we don't refactor task flows". Rules (in the doc, section "Built so machines can plug in later"): due list source-agnostic; identify step accepts place/RFID/visual pick/machine sort; records carry their source and may arrive late; machines (stations, separation pen, heat station) are layout places with to-dos; requests to machines have a status (sent/done), manual today.


## Index summary (moved 18 Dec)
30 Nov doc 'Where tasks happen': 3 modes, 2 pen-type settings, done per animal rolled up by place
