# Pigs in View: round 33, 27 December 2026

The owner asked for View (Farm view without Edit layout): real pigs in the pens, as many as really live there. In group housing they lie about; when a pen is clicked they line up, so that each can be seen and clicked, as the earlier version did. "Improve until you would say it's 95%."

Four pairs of pictures and the new room: [round33-pigs-before-after.jpg](sheets/round33-pigs-before-after.jpg). How it is built: `flow/next/BUILD_LOG.md`, "27 Dec".

## What changed for the farmer

- Every room shows its pigs at once, at every zoom: 1 or 464 in a pen, seven classes from piglet to boar, at their real size. None lies in another one, in a wall or in a trough.
- As they live: a few at the feed and the water, most lying in small companies, backs to the wall, on the straw first.
- A click on a group pen lines them up: bodies level, one block, an ID on every back, the ones that need a look first and in colour. Whoever was clicked in the crowd stays marked.
- A click on a pig opens it. Arrows go on to the next, the back arrow goes one step: pig, pen, room. In a pen with more than 12 IDs one types the last digits.
- Warning signs stand over the pigs they are about and open them.
- Walls, bars and gates are low in View, lowest where weaners live; roofs and lids are left out. Edit layout keeps the real heights.
- At night the light is on in the room one is in.
- The sample farm has a gestation room with sows in groups.

## How it was measured

The pens are the group pens of the catalogue from rounds 15 to 17: 92 real pens from plan drawings, handbooks and studies, with the number of pigs each really holds (3 to 464).

**Checks by program, last build**

| Check | Result |
|---|---|
| Every pig is there, none in another one, 92 pens | 92 of 92 |
| None in a wall | 90 of 92 (one pen of 4.2 m² with a slanting side; in another one a hip is half a centimetre too near) |
| Heads more than a seventh behind another pig (rooms as they open, without the pen for 464) | 49 of 3,077, most in stall rows and full pens |
| Lined up: every pig is there and free | 92 of 92 |
| On screen: 3,541 pigs drawn, clickable, none under the panel | all, no click missed |
| Unit tests / walks through whole jobs | 356 of 356 / 44 of 44, no page errors |
| A click on the middle of a number opens the pig it names, 1,582 numbers | all; one number reaches onto a neighbour (60 before the last repair) |
| Time to open a room of 1,610 pigs | 0.15 s |

**Strict judges.** Five fresh judges per panel looked at pictures of all 92 pens, always with the same brief: "good" means that a farmer would find nothing to remark. "Flaw" is one remark, however small; "bad" means the picture does not do its job.

| Panel | As they live: good / flaw / bad | Lined up: good / flaw / bad |
|---|---|---|
| 1 | 27 / 56 / 9 | 51 / 39 / 2 |
| 2 | 38 / 52 / 2 | 74 / 16 / 2 |
| 3 | 49 / 41 / 2 | 74 / 17 / 1 |
| 4 | 53 / 36 / 3 | 77 / 15 / 0 |
| 5 | 62 / 29 / 1 | 75 / 16 / 1 |
| 6 | 65 / 27 / 0 | 76 / 16 / 0 |
| 7 | 71 / 21 / 0 | 78 / 14 / 0 |
| 8 | 67 / 25 / 0 | 78 / 14 / 0 |
| 9 | 69 / 22 / 1 | 77 / 15 / 0 |

The last three panels are level: the pictures do their job in 91 of 92 pens as they live and in all 92 lined up, but by the strict measure 95 % is not reached. After panel 9 only the place of the numbers was changed (five of its fifteen remarks on the line-up). That was checked by program and by looking, not judged again; of the 44 walks the 8 that touch it were run again.

**First-time users.** Six people played by agents, who had never seen the page, did five jobs each: count, find the lame sow, open a pig, read a number, go back to the farm. All thirty jobs were done; they rated the ease 4.5 to 6 out of 7.

## What the review found

A code review with proofs found eleven faults, all repaired and covered by the walks `v1` and `v2` or by unit tests. The worst one is older than this round: the click box of a pen was a metre high and covered the pens behind it. At the zoom Gestation 2 opens with, 183 of 186 sows led to the pen of a neighbour; now all 186 lead to their own.

A second fault is older too, and it shows in Edit layout as well: whatever stood on a raised floor was lifted twice. Feeders, walls, gates and feeding stations hung in the air above it. It is in the version published on 25 December and repaired here.

## Not covered

- The pigs are an example. Real numbers come in through `doc.stock` (`flow/next/layout.schema.md`); nothing fills it yet.
- One level above a room (section, zone) and on the farm the pens show colours, no pigs.
- The picture was only looked at on one fast computer. A slow one was not tried.
- IDs in the example are made up. In very large groups (92 sows and more in one pen) IDs show only from close by.

## For the owner

1. Back from a room goes to its section, its zone and then the farm: all six first-time users stumbled over it, as in rounds 30 to 32. The tab "Farm view" does nothing when one is already in it; two of the six expected it to show the whole farm. Should it go straight back to where one came from?
2. A click on one sow in the crowd lines up the whole pen with her marked. From close by it opens her card at once. Should it always open her card?
