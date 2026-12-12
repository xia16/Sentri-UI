# heat-check: information budget

## Research: heat detection on commercial farms (Discover, milestone 1, 12 Dec 2026)

**S** = sourced, **I** = inferred.

1. **Signs come before standing.** Red, swollen vulva, then mucus, mounting others, seeking the boar, then standing heat: ears pricked, back arched, rigid. Signs show about a day before standing. S: [Iowa State IPIC NPP430](https://www.ipic.iastate.edu/publications/430.Estrus.pdf), [AHDB](https://ahdb.org.uk/knowledge-library/heat-detection-in-pigs).
2. **The test is standing.** Vulva signs are unreliable; she is in heat if she stands for the boar or the back-pressure test. In stalls: immobility and pricked ears at the boar's nose, plus back pressure. S: [MSD Vet Manual](https://www.msdvetmanual.com/management-and-nutrition/management-of-reproduction-pigs/breeding-management-of-pigs).
3. **She can stand for the boar and not for the worker,** early and late in heat. S: [Business Queensland](https://www.business.qld.gov.au/industries/farms-fishing-forestry/agriculture/animal/industries/pigs/breed/inseminate/oestrus).
4. **Rounds:** PIC checks once a day, every day, in the order gilts → weaned sows → the 18–24 day returns; AHDB twice a day, at least 7 h apart. S: [PIC Gilt & Sow Management Guidelines](https://www.pic.com/wp-content/uploads/sites/3/2020/09/PIC_Gilt-Sow-Management-Guidelines_Manual_English.pdf), AHDB. The owner's farms run a morning and an afternoon round (S: owner, "Heat check - Morning").
5. **Pace:** under a minute a sow; a boar works 15–20 min well, 60 min at most; about 1 boar per 200 sows. S: PIC; [Pig333](https://www.3tres3.com/en/articles/tips-for-heat-detection-in-gilts-and-sows_15469/).
6. **Who is due:** weaned sows come in on days 3–7 after weaning (over 85% on days 4–6 with group weaning); not in heat by day 7 is a late weaner; returns come 18–24 days after service (target under 4%), irregular 25–35. S: MSD, PIC.
7. **What is recorded:** the tag, the date and time of first standing, every insemination; spray marks on the back show status in the barn. S: [AHDB, using boars](https://www.ahdb.org.uk/knowledge-library/using-boars-for-heat-detection-in-sows).
8. **Insemination follows from the time of first standing** (twice-daily checks: gilts 8–12 h after onset). The app stamps the time; the worker never types it. S: MSD.
9. **The common error is the wrong sow:** reading the next stall's card or tag. I.

## Node: Heat check

Status: in design · Milestone: 1 · Canvas: [Home page](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28) (rounds 9–13), [heat check page](https://claude.ai/artifact/UNXAnopBzeWSC5jTNFTm28#page-heat)

### The moment
Walking the alley beside the boar, or ahead of him, gloved, often a crayon or spray in one hand and the phone in the other. Under a minute a sow; 40–120 sows a round, twice a day. The eyes are on the sow; the phone is glanced at to record and to see who is next.

### Stories
| # | As a … I want … so that … | Share | S/I |
|---|---|---|---|
| 1 | As a worker I want to mark a sow In heat in one tap at her stall, so the round keeps pace with the boar | 5–30 a round | S: owner; research 5 |
| 2 | As a worker I want to mark Signs for a sow that isn't standing yet, so the next round looks at her first | 5–20 a round | S: research 1, 3 |
| 3 | As a worker I want to pass a sow with no signs without tapping anything | most sows | S: owner, 30 Nov |
| 4 | As a worker I want to be sure the answer lands on the sow in front of me, not the next stall's | every sow | I: research 9 |
| 5 | As a worker I want to see which sows are due (day 4–6 after weaning, returns at 18–24 days) and what they showed last round | every round | S: research 6 |
| 6 | As a worker I want to correct the sow I just left, or clear a mark made by mistake, keeping who marked it first | a few a round | I |
| 8 | As a worker I want each answer saved the moment I tap it, never twice, and kept if the save fails | every sow | I |
| 7 | As a worker I want to Finish this room for this round (the afternoon round stays), and the supervisor to End the check for the batch, seeing which rooms are still open | every room / once a batch | S: owner, 2 Nov, 12 Dec |
| – | Not supported: recording insemination here (Breeding's job); typing times | | S |

### Questions, in order
1. Which sow is this, and is she one to check?
2. Is she in heat (stands), showing signs, or neither?
3. What did she show last round?
4. How many are left in this room, and how many in heat so far?

### Facts
| Fact | Answers question | Level | Shown as | Typical value | Rare value |
|---|---|---|---|---|---|
| Tag (last 4) and stall | 1 | L1 on the card | figure + code | 2542 · C05 | tag with letters; B12-3 |
| In heat / Signs | 2 | L1 | two equal buttons with their marks | | |
| What she showed last round | 3 | L3 | one word | "Signs yesterday" | "In heat yesterday PM" (still standing) |
| Why she is due | 1 | L3 | one fact | "Weaned 5 days" | "Returned, 21 days after service" |
| Sows left in this room | 4 | L2 on the task card | figure | 14 to check | 120 |
| In heat so far / Signs so far | 4 | L3 | figures with their marks | 9 in heat · 2 signs | 0 in heat |
| Target | 4 | L4 | a quiet figure | target 12 | none set |
| Batch and Day x of y | — | L4, the task's description | words | Batch 37 · Day 2 of 3 | |
| Time of first standing | — | never shown here | stamped automatically for Breeding | | |
| Boar | — | never | cut: not recorded in the app | | |

### Test data
- **Typical:** Service 1, Batch 37 · Day 2 of 3 (day 5 after weaning), 44 sows, 14 in this room, last round: 3 with signs.
- **Crowded:** 120 sows in one room over four lanes; 30 in heat; 18 with signs; a group pen of gilts (8 stalls); a tag with letters; a sow marked In heat last round still standing; a day-3 round with 0 in heat and 19 signs; two stalls never reached at Finish (A31, A32), named as unseen.
- **Changed:** a colleague marks C04 In heat while you are on C05: the map, the counts and C04's card update with their initials; your next arrow skips her. A colleague's In heat replaces your earlier Signs on a sow; yours stays in her history.

### Words
| Slot | Text | Budget | States |
|---|---|---|---|
| answers | In heat · Signs | 8 | at rest (both equal) · chosen (filled, with a tick) |
| never reached at Finish | "2 unseen" ("open" means jobs left on a walk) | 10 | |
| End | names the batch and the rooms still open; needs a connection | | |
| sow line | what she showed / why due | 24 | |
| task card | Heat check - Morning · Batch 37 · Day 2 of 3 | 22 / 26 | running · finished (tick) · ended (flag) |

### Parts
Task card (the old Job header), the map marks, the sow card, the answer buttons, the arrows, the overview (counts, last round, End).

### Leaves it must hold
Return-heat check (the same answers on served sows, due by days after service); breeding (In heat hands her to Breeding; timing open); gilt pens (group pens with stalls).

### Open
- Breeding handoff: does an In heat sow leave the check at the mark or at the round's end? Recommendation: at the mark, once, with its time, so a second worker doesn't check her again; she stays visible as In heat. (The second model reached the same answer blind.)
- What does an unchecked sow mean at Finish? Recommendation: stepped past means not in heat (ruled); a sow never reached is "unseen", named at Finish, and stays unknown.
- Which closings work offline? Recommendation: Finish works offline and syncs; End needs a connection.

### Scan key
1. "2542" (the sow in front of you). 2. "In heat or Signs" (the two choices, equal). 3. "14 left · 9 in heat". Dangerous: an answer read as already given; the next stall's sow taken for this one; "6 checked" read as "6 in heat"; End read as closing only this room.
