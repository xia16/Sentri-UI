# 02. How often things happen, and how they pile up

Written 22 December 2026. The question: how many small jobs are open in one room at one time, and how many land on the same pig or the same pen?

How to read this:

- **FOUND** means I opened the page or file and read the number there. Sources are numbered at the end.
- **REASONED** means my own sum or my own guess. The sum is shown.
- **UNKNOWN** means nobody has published it, or I could not open the page. A farmer has to say.
- A **small job** is one thing on the list: a dose due today, a pig to look at again, a fault, a note. The production task (heat check, pregnancy check, processing) is not counted. A standing feed amount is not counted either, because it is a setting and not a job. It has its own section.
- **Place** means a pen, a stall or a crate.

---

## 1. The short answer

| Room | Usual day (middle) | One day in twenty | Real bad day | Places touched, usual / one in twenty | Most in one place, usual / one in twenty |
|---|---|---|---|---|---|
| Breeding stalls, 200 sows | 5 | 15 | about 25 | 4 / 11 of 200 | 2 / 3 |
| Group gestation with stalls, 8 pens of 30 | 6 | 16 | about 24 | 4 / 7 of 8 | 2 / 6 |
| One large loose pen, 260 sows | 6 | 20 | about 28, or 49 when a feeding station stops | 1 / 1 | **6 / 20** |
| Farrowing, 24 crates, days 1 to 5 | 7 | 20 | about 26 | 5 / 11 of 24 | 2 / 5 |
| Nursery, 48 pens of 26 (extra) | 14 | 41 | about 49 | 13 / 28 of 48 | 2 / 4 |

All of this table is REASONED from the rates in section 3. If workers log little, divide by two or three (section 4).

Six things follow.

1. **"There is only one of these" is false most of the time.** With 200 stalls, two or more pigs have something open on about 70% of days, and two or more need a second look on about 39%. Two or more faults are open on 10% to 32% of days, depending on how often things break. That fault rate is my guess (section 3.4). A line that has room for one ("Fix A02") fails about one day in ten at the low guess, and one day in four at the middle one.
2. **Three jobs on one pig is rare for a pig, but weekly for a room.** About 98 of 100 pigs have nothing. Yet in a 200-stall room some pig has three or more on about one day in five.
3. **What piles up depends on the housing.** In stalls the jobs scatter. In small group pens they cluster. In a large pen they are all in one place, always.
4. **Farrowing is the densest room.** On a usual early day there is about one job for every three crates. On a bad day there is more than one per crate.
5. **One cause can make dozens of rows.** One stopped feeding station leaves about 43 sows unfed. One medicine in the water covers every pen in the room.
6. **Own feed amounts are normal, not special.** 38% to 44% of sows are outside "ideal" condition. In a 200-stall room that can be 80 sows.

---

## 2. How big are rooms and groups?

### 2.1 Loose sows in one pen

| Type of pen | Sows in one pen | Status |
|---|---|---|
| Floor or drop feeding | 6 to 25 [1]. On 6 US farms: 10 to 20, middle 10 [2] | FOUND |
| Stalls without a back gate | 6 to 12, some to 25 or more [1] | FOUND |
| Free-access stalls (one stall for each sow) | 5 to 25 works best; drawings for 40, 45 and 50 [1]. Netherlands 15 to 40 [3]. Sows can enter and leave at any time [4] | FOUND |
| Free-access with electronic feeding | 15 to 20 per feeder, drawings to 80 [1] | FOUND |
| Electronic feeding station, one station | 50 to 65 per station [1]; up to 60 [4] | FOUND |
| Electronic feeding, several stations | On 16 US farms: **66 to 290, middle 130** [2]. One Nebraska farm: **260 per pen, 16 pens in one barn, 6 stations and 28 drinkers per pen** [5]. One Pennsylvania farm: about 250 [6] | FOUND |
| Mixed-age (dynamic) groups | More than 40; 100 or more often advised. New sows are 10% to 25% of the group each time [1] | FOUND |
| Swedish farm, straw / small pens | 40 / 8 to 10 [7] | FOUND |

So 50 loose pigs is a **middle** case. 130 is the middle of US farms with electronic feeding. 260 to 290 is the top.

A pen with free-access stalls has as many stalls as sows [4]. A pen of 30 sows has 30 stalls, not 10.

### 2.2 Stalls

| What | Number | Status |
|---|---|---|
| Barn with crates only, North Carolina | 900 crates in 6 rows, **about 150 per row** (900 / 6) [8] | FOUND; the division is mine |
| Its breeding barn | 735 crates, 5 rows, some of them short, plus pens in the same barn [8] | FOUND |
| Large unit in China | 4,400 stalls in one gestation building, 896 farrowing crates [9] | FOUND |
| Our own console example | 4 lanes of 50 (`wip/room-flow/room.js:170`) | FOUND |
| Share of US sows in single stalls, 2012 | 75.8%; in groups 23.4% [10] | FOUND, but old |
| Stalls per row in small farms | | UNKNOWN |

A row of 150 is a real case. A mixed barn, with stalls and pens together, is a real case too [8].

### 2.3 Farrowing rooms

| What | Number | Status |
|---|---|---|
| US rule of thumb | 20 to 24 per room [11] | FOUND |
| Spanish advisers | 40 (two sides of 20); another says two rooms of 48 per week [12] | FOUND |
| Swedish farm | 6 units of 30 pens [7] | FOUND |
| US study rooms | 24 and 26 [13] | FOUND |
| North Carolina | 16 rooms of 20 [8] | FOUND |
| Pennsylvania, 5,000 sows | **114 per room, 6 rows of 19** [6] | FOUND |

### 2.4 Rooms on one farm

| Farm | Rooms | Status |
|---|---|---|
| North Carolina | 16 farrowing rooms, 2 gestation barns [8] | FOUND |
| Iowa | 16 farrowing rooms, 2 gestation barns [14] | FOUND |
| Ohio, 6,180 sows | 2 sides, each with 8 farrowing rooms and 1 large gestation room [15] | FOUND |
| Our console example | Two lanes of 26 crates in one room (`room.js:210`) | FOUND |

Check by sum (REASONED). The mean farm in a US and Canada database has 2,610 sows and 1,381 farrowings in a quarter [16]. That is 106 a week, or 4.4 rooms of 24. With about 4 weeks per turn, that is 18 rooms. It fits the 16 above.

So a farm of this size has about **18 rooms, and most of them are farrowing rooms**.

### 2.5 Nursery pens

- FOUND: trials in commercial barns used 26 pigs per pen [17] and 15 to 30 [18]. One US barn had 58 [19].
- FOUND: in an audit of 24 Canadian farms, two thirds had fewer than 50 pigs per pen and one third had more [20].
- FOUND: our own fixture has 10 pigs per pen (`room.js:216`). That is below every number above.
- UNKNOWN: pens per room on real farms.

### 2.6 Electronic ear tags

- FOUND: every pen with electronic feeding needs one tag per sow, because the station reads it [4]. On 23 US farms with group pens, 16 had electronic feeding [2]. Of 70 Dutch farms visited in 2007 and 2008, 54 had it [3].
- FOUND: in Switzerland, 33% of farms with breeding pigs used electronic ear tags, and 4% of fattening farms [21].
- FOUND: in a US survey, 37% of pig farmers used any "smart" tool. Electronic feeding was the first choice among them [22].
- FOUND: tags get lost. On the Nebraska farm 12 of 861 sows (1.4%) lost theirs during the study [5]. Another guide says few are lost when the tag is fitted well [1].
- FOUND: a sow without a tag gets no feed. A maker of stations says she is "virtually impossible to locate manually in large groups" [23]. It sells the cure, so read it with care.
- REASONED: with 260 sows, about 1 tag is lost per month (260 x 12 / 861 / 106 days = 0.034 a day).
- UNKNOWN: use in China, and how many of the first farms have readers.

---

## 3. How often does each thing happen?

### 3.1 Sows

| Thing | Number | Status |
|---|---|---|
| **Lame, seen by a trained eye** | US group pens 4.5% to 16.9% in studies [2]. England 16.9% of pregnant sows, 88 herds [24]. Belgium 8.9% on moving day, **23.0% three days later** [25] | FOUND |
| **Lame, on entering farrowing** | 12%; 6% on leaving [6] | FOUND |
| **Treated in gestation** | Sweden: 7 of 258 sows in a whole gestation, 2.7% [7] | FOUND |
| **Treated, whole farm records** | Ohio, 6,180 sows: 144 sows in 8 weeks. 78 of the 134 usable ones were lame [15] | FOUND |
| **Too ill or lame to stay in the pen, over 3 days** | Nebraska: 97 of 861 sows (11.3%) in one gestation [5] | FOUND |
| **Share of sows on an antibiotic dose on any day** | Germany, 60 herds: middle 4.2%, range 0.02% to 20% [26]. It counts medicine in feed too, so it is a top figure | FOUND |
| **Hospital space** | Danish rule: places for 2.5% of loose sows. Advice: 3% to 5% with electronic feeding, 10% where sows compete for feed [27] | FOUND |
| **Did not eat** | Nebraska: no visit to the station on 0.9% of sow-days [5]. Another 1.8% were logged as zero, but a sow who steps out within 5 seconds also gives a zero, so do not read that as ill [5]. Australian data: 4 to 5 missed days per gestation, about 4% of days; 5% to 10% did not eat their full amount [28] | FOUND |
| **Come back in heat** | Mean 5.3% to 7.1% of services, middle 3.7% to 4.7%. The worst tenth of farms: 10% to 15% [16] | FOUND |
| **Farrowing rate** | Mean 83% to 84%, middle 87% to 89% [16]. So 11% to 17% of served sows do not farrow | FOUND |
| **Abortion, empty** | Targets: under 2% and under 1% of served sows [29][30] | FOUND |
| **Death** | Mean 12.2% to 13.9% a year. Worst tenth of farms 17.5% to 22.5% [16] | FOUND |
| **When they die** | 150 sudden deaths, 2 farms: 56.8% after farrowing began, 7.9% just before, 28.1% in gestation, 7.2% in breeding [31] | FOUND |

What this gives per day (REASONED):

| Sum | Result |
|---|---|
| New treatments, Ohio: 144 / 56 days / 6,180 sows | 0.42 per 1,000 sows a day |
| New treatments, Sweden: 7 / 258 / 105 days | 0.26 per 1,000 |
| Ill or lame enough to be taken out, Nebraska: 97 / 861 / 106 days | **1.06 per 1,000** |
| Deaths: 13.1% / 365 | 0.36 per 1,000 |

I use **1 per 1,000 sows a day** as "a sow gets ill enough to act on". The two treatment records are lower.

**The big gap.** 9% to 23% of sows are lame when someone trained looks. Only about 3% are treated in a whole gestation. So the number of open "look again" jobs does not follow from the pigs. It follows from what workers bother to log. In one pen of 260 that could be 2 or 40.

**How many sows are treated on one day, whole farm?** REASONED, for 2,610 sows:

| Part | Sum | Per day |
|---|---|---|
| New cases outside farrowing | 2,610 x 0.42 to 1.06 / 1,000 | 1 to 3 |
| New cases after farrowing | 106 farrowings a week x 17% / 7 | 2.6 |
| On a course today, if a course is 3 days | 3 x the sum of the two | **11 to 16 sows** |

They are spread over about 18 rooms. So most rooms have 0 or 1 sow on a dose. The one or two rooms that have just farrowed hold most of them.

### 3.2 Farrowing and litters

| Thing | Number | Status |
|---|---|---|
| **Birth help** | Thailand 29.8% of sows, herds from 5.7% to 53.3%. Denmark 24%, USA 17.2% [32] | FOUND |
| **Length of a birth** | 280 minutes on average [32] | FOUND |
| **Treated because of farrowing** | Germany: 17% of 661 farrowings [33]. Norway: 17.5% with udder and womb illness, old data [34]. Sweden: **4.2% in one group of sows and 37.7% in another, same farm** [7]. Milk failure in studies: 6.0% to 48.2% [35] | FOUND |
| **Low feed intake in lactation** | 3.9% low from start to end [36]. In older US data 38.3% had a large drop and 25.8% a small one [36] | FOUND |
| **Shoulder wounds** | 2% on entry, 24% at weaning [6] | FOUND |
| **Lame piglets** | On concrete, in about every second litter; 75% of treatments in the first 3 weeks [37] | FOUND |
| **Scours, problem herds** | 30% or more of litters, for 6 months or longer. That was the rule for entering the study [38] | FOUND |
| **Scours, normal herds** | | UNKNOWN. I use 5% to 10% of litters at one time |
| **Heat lamp life** | 5,000 hours, 208 days [39] | FOUND |

Sums (REASONED):

- 24 sows farrow over about 4 days, so 6 a day. 6 x 280 / 1,440 = **1.2 sows farrowing at the same moment**. In the 114-crate room, where up to 20 were induced a day [6], it is about 4.
- Birth help: 6 x 29.8% = 1.8 sows a day.
- Lamps: 24 / 208 = one lamp out every 9 days. With two lamps per crate, every 4 days.
- Dead sows: about 1 per room and turn. About 1 every 37 days in a gestation room of 200. (I spread the yearly deaths by the shares in [31]. Those shares are for sudden deaths only.)

### 3.3 Nursery

- FOUND: pigs weaned at 18 to 22 days: 21% to 25% got at least one injection in 42 days. Pigs weaned at 24.5 days: 9% to 10%. Pens of 26, 2,184 pigs, one farm source [17].
- REASONED: 26 x 24% / 42 days x 3 days = 0.45 pigs on a course per pen. So 36% of pens have one or more. For the older pigs, 16% of pens. With 48 pens, that is 8 to 17 pens on any day.
- FOUND: German weaned pigs were on a dose for almost half of their days in the middle herd [26]. That much is medicine for the whole room through feed or water, not injections (REASONED).
- FOUND: 3.6% of nursery pigs die [10].

### 3.4 Broken things

- FOUND: a Spanish farm article lists what fails most: pumps, feed chains and augers, fans, inlets, electronics, feeding stations, and also feeders, drinkers, gates and pen dividers [40]. It gives no rates.
- **UNKNOWN: how many drinkers, feeders or gates are broken in a room on one day.** I found no survey. This is the weakest number in this report.
- REASONED guess: one failure per thing every 2,000 days (5.5 years), repaired after 5 days. A 200-stall room has 200 drinkers and 200 feed drops. 400 / 2,000 x 5 = **1.0 open fault**.

If that is right, this is how often one room has two or more open:

| Average open faults | No fault | Two or more |
|---|---|---|
| 0.5 | 64% of days | 10% |
| 1.0 | 44% | 26% |
| 1.2 | 39% | 32% |

A fault does not always belong to one place. A drinker belongs to a stall. A trough or a gate belongs to a pen. A feed line belongs to a row. A fan belongs to the room (REASONED from the list in [40]).

### 3.5 Own feed amounts: thin and fat sows

- FOUND, a breeding company, by caliper: entering farrowing 56.1% ideal and 29.9% fat. At weaning 62.1% ideal and 14.5% fat [41].
- REASONED: the rest is mostly thin: 14% entering farrowing, about **23% at weaning**.
- So 38% to 44% of sows are not "ideal". If a farm feeds by condition, that is **76 to 88 of 200 stalls**.
- UNKNOWN: how many farms really set an amount per sow. Some have one amount for all, some have three settings. In free-access stalls each sow cannot have her own amount at all [4].

A feed step for a batch does not fall on one clean stretch of stalls (REASONED). A served group of 40 loses 5% to 7% that come back, plus some that die or are moved. By week 5 there are about 3 or 4 holes, filled by other sows. "19 to 22" becomes four or five pieces.

---

## 4. Four typical rooms, with the sums

### How I counted

1. Open jobs = animals x new cases per day x days a case stays open.
2. A dose stays open for 3 days. A pig is looked at again for 7 days. Off feed counts for 1 day. A fault stays open for 5 days. These are my guesses.
3. One sick pig makes one item 70% of the time, two items 24%, three items 6%. **This split is a guess.** Example of two: a dose and "lame, look again".
4. Farms differ a lot. Lameness, birth help and treatments all vary by 5 to 10 times between herds (section 3). So I let the room's rate vary too (gamma, shape 2), and drew each room 20,000 times.

What goes in, per room on an average day:

| Room | Doses | Look again | Off feed | Litters | Faults | Notes | Sum |
|---|---|---|---|---|---|---|---|
| 200 breeding stalls | 1.0 | 1.5 | 2.0 | | 1.0 | 0.5 | 6.0 |
| 8 pens of 30 | 0.8 | 1.8 | 2.4 | | 1.2 | 0.5 | 6.7 |
| 1 pen of 260 | 0.8 | 1.9 | 4.2 | | 0.2 | 0.5 | 7.6 |
| 24 crates, days 1 to 5 | 2.4 | | 1.5 | 3.3 | 0.5 | 0.5 | 8.2 |

Where they come from:

- **Doses, 200 stalls:** 200 x 1.06 / 1,000 x 3 = 0.64. I took 1.0, because sows arrive from farrowing with courses still running.
- **Look again:** 200 x 1.06 / 1,000 x 7 = 1.5.
- **Off feed:** 1% of sows in stalls (assumed). In the large pen 1.6%, because the station lists every one. That sits between Nebraska (0.9%) and Australia (about 4%). At 4% the large pen would have about 6 more rows.
- **Doses in farrowing:** 24 x 17% x 3 of 5 days = 2.4.
- **Litters in farrowing:** lame 1.3 (24 x 37.5% x 3 / 21) plus scours 2.0 (8% of litters).
- **Check:** 2.5% of loose sows need hospital space by Danish rule [27]. My numbers give 1.6% to 2.0% of sows with an open item in the group rooms. That is close, and a little low.

### 4.1 Breeding stalls, 200 sows, 4 rows of 50

| | 1 day in 20 or less | Middle | 1 day in 20 or more | 1 day in 100 |
|---|---|---|---|---|
| Open small jobs | 1 | 5 | 15 | 21 |
| Stalls touched | 1 | 4 | 11 | 15 |
| Most on one pig | 0 | 2 | 3 | 3 |

| Items on one stall | 0 | 1 | 2 | 3 or more |
|---|---|---|---|---|
| Share of all stalls | 97.7% | 1.8% | 0.4% | 0.1% |
| Share of stalls that have any | | 77% | 18% | 5% |

**Bad day, about 25:** 5 doses, 8 look again, 6 off feed, 4 faults, 2 notes. It touches about 18 stalls. A hot week or a cough does this.

**On top comes the production work.** Such a room holds five or six weekly groups. On one day about three of them have a check (heat, return, pregnancy). So about half of the pigs with a small job also have a check due. That adds one to the pile on that pig (REASONED).

### 4.2 Group gestation with stalls, 8 pens of 30

| | Low | Middle | 1 in 20 | 1 in 100 |
|---|---|---|---|---|
| Open small jobs | 1 | 6 | 16 | 22 |
| Pens touched, of 8 | 1 | 4 | 7 | 8 |
| Most in one pen | 1 | 2 | 6 | 7 |

| Items in one pen | 0 | 1 | 2 | 3 or more |
|---|---|---|---|---|
| Share of pens | 55% | 24% | 12% | 10% |
| Share of touched pens | | 53% | 26% | 21% |

A pen with three or more is open on **46% of days**. That is not an edge case.

**Bad day, about 24:** the days after mixing. Lame sows go from 8.9% to 23.0% in three days [25]. In a pen of 30 that is **4 more lame sows in the same pen**. Mix two pens and most of the 24 jobs are in those two.

### 4.3 One large loose pen, 260 sows, 6 stations

| | Low | Middle | 1 in 20 | 1 in 100 |
|---|---|---|---|---|
| Open small jobs, all in this pen | 1 | 6 | 20 | 28 |
| Most on one pig | 0 | 2 | 3 | 4 |

- The pen has three or more on 80% of days. With little logging, still 53%.
- With 130 sows: middle 3, one day in twenty 11.
- The pigs are 98% clear. The trouble is to **find** the six among 260.
- **Bad day, about 28:** a new group comes in. 10% to 25% of 260 is 26 to 65 new sows [1]. At 14 more lame per 100, that is 4 to 9.
- **Worst case:** one station of six stops. 260 / 6 = 43 sows wait for feed. With 6 other jobs that is 49 rows, from one cause.
- **Whole barn:** 16 such pens [5] are 4,160 sows. Middle 99 open jobs, one day in twenty 274. Every pen is touched.

### 4.4 Farrowing, 24 crates

| | Low | Middle | 1 in 20 | 1 in 100 |
|---|---|---|---|---|
| Open small jobs, days 1 to 5 | 1 | 7 | 20 | 28 |
| Crates touched | 1 | 5 | 11 | 15 |
| Most on one crate | 1 | 2 | 5 | 6 |
| Open small jobs, days 10 to 20 | 0 | 3 | 11 | 16 |

| Items on one crate, days 1 to 5 | 0 | 1 | 2 | 3 or more |
|---|---|---|---|---|
| Usual day, all crates | 78% | 14% | 5% | 3% |
| Bad day, all crates | 44% | 27% | 16% | 14% |

- Some crate has three or more on 41% of early days.
- **Bad day, about 26:** 37.7% of sows treated [7] gives 5.5 doses. Scours in 30% of litters or more [38] gives 7 or 8 litters. Then lame litters 4, off feed 5, faults 3, a note. More than one per crate.
- 52 crates (half farrowing, half day 3): middle 10, one in twenty 29.
- 114 crates: middle 32, one in twenty 88.
- One crate holds two patients: the sow and her litter. The heat lamp makes three.

### 4.5 If workers log little

| Room | Middle | 1 in 20 | Day with none at all |
|---|---|---|---|
| 200 stalls | 1 | 6 | 26% |
| 8 pens of 30 | 2 | 7 | 22% |
| 1 pen of 260 | 3 | 10 | 17% |
| 24 crates | 2 | 8 | 20% |

So "nothing to do today" is also common: 5% of days with good logging, about a quarter with little.

### 4.6 If one sick pig makes more items

I also tried 50% one item, 35% two, 15% three. In 200 stalls, touched pigs with three or more go from 7% to 16%. The totals do not move. So the split changes the pile on a pig, not the length of the list.

---

## 5. What is 95%, and what is the rare 5%?

| Question | 95% of cases | The rare 5% |
|---|---|---|
| Items on one pig | 0 on 98 of 100 pigs. If any: 1 or 2 (93%) | 3 or more: 7% of pigs with something. **One day in five in a 200-sow room** |
| Items on one crate | 0 to 2 | 3 to 6 |
| Items in one group pen of 30 | 0 to 4 | 5 to 7, after mixing |
| Items in one pen of 260 | 1 to 20 | 21 to 50 |
| Items in one room up to 240 sows | 0 to 16 | 17 to 30 |
| Faults open in one room | 0 to 3 | 4 or more, or one that covers a whole row |
| Loose sows in one pen | 6 to 65 in most systems. **66 to 290 with several stations** | Over 290 |
| Items in one barn of 900 stalls | 6 to 57 | up to 79 |
| Pigs with an own feed amount | 0, or 20% to 45% of the room. There is little in between | One or two |

The rare 5% is not random. It comes from a small number of events:

| Event | What it does |
|---|---|
| Mixing sows | 3 days of new lame sows, all in the same pen [25] |
| First week after farrowing | Most treatments and most deaths, all in one room [31][33] |
| Scours or cough in a room | Many litters or pens, the same job on each |
| Water line, feed line or station stops | One fault, 40 to 150 pigs |
| Abortion outbreak | 10% to 50% of sows over 3 to 6 weeks [42]. In 200 sows: up to about 5 a day |
| Medicine in water or feed | One job, every pen, for days |

**What the current prototype holds.** FOUND by counting the data in `wip/room-flow/room.js:120-236`, nine rooms:

| | In the prototype | Real |
|---|---|---|
| Open jobs in a room | 2 to 8 (10 in the sick room) | 1 to 28 |
| **Faults in a room** | **0 or 1, in all nine rooms** | 0 to 4 |
| Items on one place, outside the sick room | At most 2 | 3 to 7; 6 to 28 in a large pen |
| Pigs with a job in one pen, outside the sick room | At most 2 | 4 to 6 after mixing |
| Largest pen | 14 pigs | 130 to 290 |
| Stalls inside a pen of loose sows | 10 | 15 to 50 |
| Pigs in a nursery pen | 10 | 15 to 58 |

REASONED: every room had the average day and nothing else. With one fault in each room, "Fix A02" looked right in every picture. The examples hid the problem.

---

## 6. Extreme cases a test room must hold

"How often" is REASONED from section 4. Rare ones stay in, because a layout that breaks on them breaks on the worst day.

### 6.1 Number of jobs

| Id | Case | Room | Numbers | How often |
|---|---|---|---|---|
| F0 | **None** | 200 stalls | 0 small jobs, 0 checks today | 5% to 26% of days |
| F1 | None, but a check is due | 200 stalls | 0 small jobs, 40 pigs for a heat check | Weekly |
| F2 | **One** | 200 stalls | 1 fault, stall C49, far from the door | Often |
| F3 | **Two on one pig** | 200 stalls | Dose 2 of 3, and lame day 3 | 58% of days |
| F4 | Three on one pig, plus a check | 200 stalls | Dose, lame, off feed; pregnancy check due | 1 day in 5 |
| F5 | Five on one crate | 24 crates | Sow dose, sow off feed, 3 piglets with scours, lamp out, a note | 1 early day in 20 |
| F6 | Pig and pen together | 8 x 30 | In one pen: 1 sow with a dose, 1 thin sow, gate of stall 4 broken | Weekly |
| F7 | **Many in one pen, after mixing** | 8 x 30 | 7 in one pen: 4 lame, 2 off feed, 1 fault. 3 more elsewhere | After each mixing |
| F8 | **Several of one kind, scattered** | 200 stalls | 4 faults: A02, A47, C05, D22. No other job | About 1 day in 20 |
| F9 | **Scattered, all kinds** | 200 stalls | 15 jobs on 11 stalls: 3 doses, 4 look again, 4 off feed, 3 faults, 1 note | 1 day in 20 |
| F10 | Next door to each other | 200 stalls | 5 in a row, B20 to B24, each with one job | Rare; tests crowding |
| F11 | Dense farrowing | 24 crates | 20 jobs on 11 crates | 1 early day in 20 |
| F12 | **Far too many, small room** | 24 crates | 28 jobs on 15 crates, one crate with 6 | 1 early day in 100 |
| F13 | Usual large pen | 1 x 260 | 6 jobs on 5 sows | Normal |
| F14 | **Many in a large pen** | 1 x 260 | 20 jobs on 15 sows | 1 day in 20 |
| F15 | **Far too many, one cause** | 1 x 260 | Station 3 stopped: 43 sows not fed, plus 6 other jobs | Rare |
| F16 | Far too many, large barn | 900 stalls, 6 rows of 150 | 57 jobs on 43 stalls | 1 day in 20 |
| F17 | Far too many, all pens | 16 x 260 | 99 jobs, then 274 | Middle, then 1 day in 20 |
| F18 | Nursery, no tags | 48 x 26 | 14 injections in 13 pens; then 41 in 28 pens | Middle, then 1 day in 20 |

### 6.2 What one job covers

| Id | Case | Numbers |
|---|---|---|
| S1 | One job for the whole room | Medicine in the water, day 2 of 5, all 48 pens |
| S2 | One fault for a row | Water line of row B dry: 50 stalls, then 150 |
| S3 | A fault with no pen | A fan, or a light over the aisle |
| S4 | A feed step in pieces | A batch of 36 in five pieces: B03 to B11, B13 to B20, B22, B25 to B34, C01 to C08 |
| S5 | A feed step with many own amounts | 36 sows, 14 with an own amount (38%) |
| S6 | Own amounts everywhere | 76 to 88 of 200 stalls |
| S7 | The room beside a bigger one | One room with 0 jobs, one with 26, on the same walk |

### 6.3 Number of pigs in one pen

Draw every loose pen with **2, 6, 10, 14, 30, 50, 65, 130 and 260** sows. Draw pens with inner stalls at 15, 30 and 50 stalls. Draw nursery pens at 10, 26 and 58 pigs. Draw a stall row at 9, 50 and 150.

### 6.4 Awkward pigs

| Id | Case | How often |
|---|---|---|
| P1 | A sow in the large pen lost her ear tag, so she is not fed | About monthly with 260 sows |
| P2 | A dead sow who still has a dose and a check open | About 1 per farrowing room and turn |
| P3 | A sow moved to the sick pen with 2 open jobs | Weekly on a large farm |
| P4 | A job left from yesterday, and one not due until tomorrow | Daily |
| P5 | An untagged pig in a pen of 26 with a course running | Daily |
| P6 | Empty stalls among full ones, and a room that is half empty | At each change of batch |
| P7 | 5 abortions in one room in one day | Outbreak only |

---

## 7. What a farmer must tell us

These are UNKNOWN. The first three change the design most.

1. **What do you write down?** Every lame sow, or only the ones you treat? This moves the list from 2 to 40.
2. **How many things are broken in one room right now?** How long until they are fixed? Nobody has published this.
3. **How many sows have their own feed amount?** None, a few, or a third of the room?
4. How many pigs are on injections today, on the whole farm, and in how many rooms?
5. How long is a normal course: one day, three, five?
6. How many notes are open in a room on a normal day? I guessed 0.5.
7. How many sows are off feed in a stall room each morning, and is each one logged?
8. For the first farms: pen sizes, stalls per row, crates per room, electronic tags or not. China above all; I found only one large unit.
9. After mixing, is each lame sow logged, or the pen as a whole?

---

## 8. How sure am I?

| Part | Trust | Why |
|---|---|---|
| Pen and room sizes | High for North America and Europe, low for China | Several farms agree |
| Returns, farrowing rate, deaths | High | 131 to 163 farms per quarter |
| Treatments per sow | Medium | Three farms, three countries; they differ by 4 times |
| Farrowing treatments | Medium | One study farm in detail, but the range is confirmed elsewhere |
| Off feed | Medium | Three farms, all with electronic feeding. For stalls I assume 1% |
| Lame sows seen | High that it is 5% to 23% | Many herds |
| Lame sows logged | Low | Depends on people |
| Faults, notes | **Low** | My guess |
| Two or three items on one pig | **Low** | My guess, tested in 4.6 |
| The totals in section 1 | Right size, not exact | Could be half or double |

---

## 9. Sources

Opened and read on 22 December 2026.

1. Manitoba Pork 2018, group housing guide. https://umanitoba.ca/national-centre-livestock-environment/sites/national-centre-livestock-environment/files/2021-04/Options_Group_Housing.pdf
2. Study of 214,254 removed sows, 23 US farms, J Swine Health Prod 30(4), table 1. https://aasv.org/shap/issues/v30n4/v30n4p223.html
3. Wageningen, slides on group housing, 70 farms visited. https://edepot.wur.nl/505807
4. Ontario factsheet, group housing for sows. https://www.ontario.ca/page/group-housing-systems-gestating-sows
5. Kansas State authors, 5,600-sow farm with feeding stations, J Swine Health Prod 26(5). https://aasv.org/shap/issues/v26n5/v26n5p270.html
6. Crate opening study, 5,000-sow farm, Pennsylvania. https://pmc.ncbi.nlm.nih.gov/articles/PMC8065918/
7. Two group systems on one Swedish farm: treatments and removals. https://pmc.ncbi.nlm.nih.gov/articles/PMC11706077/
8. US air study, farm NC4B, sections 2.1 and 2.2. https://archive.epa.gov/airquality/afo2012/web/pdf/nc4bsummaryreport.pdf
9. Farm report, 5,000 sows, China. https://thepigsite.com/news/2017/05/chinese-5000-sow-mountain-farm
10. USDA Swine 2012 part I, tables B.4.g and C.3.a. https://www.aphis.usda.gov/sites/default/files/swine2012-dr-parti.pdf
11. Farrowing unit design. https://www.3tres3.com/en-af/print/184
12. Interview with two Spanish farm designers. https://www.3tres3.com/en/print/12464
13. Farrowing pen size study. https://pmc.ncbi.nlm.nih.gov/articles/PMC8364435/
14. US air study, farm IA4B, section 2.2. https://archive.epa.gov/airquality/afo2012/web/pdf/ia4bsummaryreport.pdf
15. Treatment records on a 6,180-head Ohio farm. https://pmc.ncbi.nlm.nih.gov/articles/PMC8613945/
16. PigCHAMP, US and Canada, quarters 1 to 3 of 2025. https://www.pigchamp.com/Portals/0/Documents/Benchmarking%20Summaries/north-america2025-1st-2nd-3rd-quarter-summary.pdf
17. Weaning age and antibiotics, 2,184 pigs. https://pmc.ncbi.nlm.nih.gov/articles/PMC7755175/
18. Group size in the nursery, J Swine Health Prod 27(1). https://aasv.org/shap/issues/v27n1/v27n1p12.html
19. Nursery feed trial, 58 pigs per pen. https://pmc.ncbi.nlm.nih.gov/articles/PMC9733500/
20. Prairie Swine Centre, audit of 24 farms. https://prairieswine.com/wp-content/uploads/2020/12/Best-Practices-How-Do-You-Measure-Up.pdf
21. Swiss survey of digital tools, table 4. https://www.cambridge.org/core/product/17A7BA5FEE95C7BC09DA4DC96CC21372/core-reader
22. US farmer and vet survey on smart tools. https://www.porkbusiness.com/news/hog-production/will-precision-livestock-farming-be-adopted-swine-farms
23. Station maker on lost tags (seller). https://www.3tres3.com/en/company_news/smart-id-control-–-automatic-ear-tag-loss-detection-in-opti-station_23007/
24. Lameness on English farms (KilBride and others), abstract. https://www.cambridge.org/core/journals/animal-welfare/article/crosssectional-study-of-the-prevalence-of-lameness-in-finishing-pigs-gilts-and-pregnant-sows-and-associations-with-limb-lesions-and-floor-types-on-commercial-farms-in-england/C48BD65E9DEB849A16FF9EB3CB5435FB
25. Lameness in 10 Belgian herds. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5040397/
26. Antibiotic use in 60 German herds, table 2. https://pmc.ncbi.nlm.nih.gov/articles/PMC6293545/
27. Danish hospital pen rule. https://www.thepigsite.com/news/2021/05/denmark-mandates-more-hospital-space-for-sows
28. Feeding station records, 2 Australian-data farms. https://pmc.ncbi.nlm.nih.gov/articles/PMC7799585/
29. Abortion target. https://www.3tres3.com/en/print/16736
30. Empty sow target. https://www.3tres3.com/en/print/16743
31. 150 sudden sow deaths, Leman 2025. https://www.thepigsite.com/articles/leman-sudden-death-in-sows
32. Birth help in 5 Thai herds. https://pmc.ncbi.nlm.nih.gov/articles/PMC10766455/
33. Treatments on a German farm, 661 farrowings. https://aab.copernicus.org/articles/67/431/2024/aab-67-431-2024.pdf
34. Disease in 70 Norwegian herds, 1984 to 1986, abstract. https://pmc.ncbi.nlm.nih.gov/articles/PMC8127902/
35. Milk failure in sows, introduction. https://pmc.ncbi.nlm.nih.gov/articles/PMC5848515/
36. Feed patterns in lactation; it also repeats the older US numbers. https://pmc.ncbi.nlm.nih.gov/articles/PMC9887795/
37. Lame piglets on different floors, Sweden. https://pmc.ncbi.nlm.nih.gov/articles/PMC2564923/
38. Scours in 4 Danish problem herds. https://pmc.ncbi.nlm.nih.gov/articles/PMC3999350/
39. Heat lamp against heat mat, Iowa State, table notes. https://aasv.org/shap/issues/v28n4/v28n4p205.html
40. Maintenance on sow farms. https://www.3tres3.com/en/print/20258
41. Breeding company caliper data. https://gb.pic.com/resources/3985
42. Abortion storms in Iowa and other states. https://aasv.org/shap/issues/v7n4/v7n4p179.html

**Could not open, so not used:** University of Minnesota page on group housing; the Merck table of targets; National Hog Farmer on sow deaths; a study of lameness in the first days in 15 Belgian herds; a Belgian survey of group sizes; a European study of thin sows on organic farms. Search results show numbers from these. I did not rely on them.
