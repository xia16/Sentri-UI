# 09. Claims checked at the source

Written 22 December 2026. Job: open the source of each outside claim in reports 01 to 03 and see if it says so.

**Result.** 72 claims. 43 confirmed, 29 partly, 0 plainly wrong, 0 left unread.

**What the words mean here.**

- **Confirmed**: the source says it. The note gives any limit.
- **Partly**: the number or the wording needs a change, OR the use we made of it goes further than the source.
- FOUND = I read it in the source. REASONED = my own inference. UNKNOWN = only a farmer can say.

No claim is flatly false. The common fault is different: **a true number was carried to a place it does not cover.** A target was read as a result. A first-litter group was read as all sows. A rule for outdoors was read as a rule for a dim barn.

---

## 1. Change these before anything is drawn

| # | We said | Use this instead | What it changes |
|---|---|---|---|
| 9 | Returns are under 4% | FOUND: under 4% is a target. Average farms get 5-7% on day 18-24, plus 2-3% on day 25-37 | REASONED: with one batch of 40, about 7 in 10 daily rounds are still empty. With 36 bred a day, about 2 are found daily. Both "none" and "some" are ordinary |
| 46 | One stopped feeder leaves 43 sows unfed | FOUND: six stations share one pen, each can feed up to 60. REASONED: the others can cover, with queues | One fault can still stand for many pigs, but take the case from a one-station pen, a feed line or a water line |
| 44 | 76-88 of 200 stalls have their own feed amount | FOUND: first-litter sows on one farm only. No number for a mixed barn | How common own amounts are is UNKNOWN. Ask |
| 37 | Rooms differ ninefold | FOUND: two groups kept differently in pregnancy | Say "groups on one farm can differ a lot" |
| 53 | "Not yet" has no precedent | FOUND: rescheduling exists, and skips without a reason exist. None leaves the item unchanged | Leaving out a dead button still holds. A "do it later, on this date" answer does have a precedent |
| 54, 55 | Finishing the walk is its own act, as in the hotel app and VAS | FOUND: neither shows it. In both, finishing is finishing the task or sending the data | The closest outside support is PenPilot (69), which records that a pen was ridden. Our own spec (12) is the real reason |
| 63 | Loose pigs cannot share the map at any legal size | FOUND: our map may scroll. They do not fit on one screen | A layout choice, not an impossibility |
| 59 | One fact per tile is the ceiling | FOUND: the cut-off was a fault, fixed in February 2026 | Use our own size sums (report 07), not this |
| 13 | About 17 farrowing rounds a day | FOUND: 20-30 min while someone watches a birth. No fixed daytime interval | "Time since last check" holds. 17 does not |
| 18 | Repeat an unclear scan after 3 days | FOUND: two sources say one week, none says 3 days | Our default needs the owner or a farmer |
| 25-29, 36 | Counts of open jobs per room | REASONED: our own model with guessed inputs | Use as test cases (0, 1, 5, 15, 25). Never quote as fact |
| 66 | Dim barns and bright places both rule out pale colours | FOUND: the 60% is for near-white shades in very bright surrounds | Avoiding pale tints is sound near doors and outdoors. For a dim barn we have no source |

## 2. Numbers that matter, with a second source

| Number | Safe wording | Sources |
|---|---|---|
| Doses in one heat | 2 to 3, about 24 h apart, only while she stands. Gilts and returns may be 12 h apart | Knox 2024, AHDB, PIC, Swedish thesis (4) |
| Heat checks a day | 1 or 2. At least 7 h apart if 2 | PIC, AHDB, Swedish thesis, Chinese guide (6) |
| Return check | Day 18-24; 5-7% return on an average farm | MSD Vet Manual, PIC (9) |
| Unclear scan | Look again after 7 days | Chinese guide, University of Illinois 2025 (18) |
| Repeat services | Mean 5-7%, middle farm about 4%, worst tenth 10-15% | PigCHAMP 2025, MSD Vet Manual (41) |
| Loose group, electronic feeding | 66-290, middle 130; one farm 260 | Two J Swine Health Prod papers (30, 31) |
| Loose group, drop feeding | 10-20 | J Swine Health Prod (30) |
| Free-access pen | 5-25 best, drawn up to 50; 40 seen in use | Manitoba, Wageningen, Swedish study (32) |
| Farrowing room | 20-48 crates, one of 114 | Three sources (34) |
| Lame after grouping | About 9% before, 23% at day 3, still 22% late | One Belgian study only (39) |
| Nursery pigs injected | 9-25% in 42 days | One trial only (47) |
| Treatment course | Belongs to the drug: one shot, or 3 to 7 days, once or twice a day | One university farm only (16) |
| Touch target, bare hand | 9.2-10 mm standing, 9.5-14 mm walking, 15-16 mm army | Parhi, Nielsen Norman, Schildbach, Fraunhofer, MIL-STD-1472 (62) |
| Touch target, gloves | 20 mm army. No farm glove study found | Ray 2016 citing MIL-STD-1472 (62) |

## 3. Full table

### From 01-farm-day

| # | Claim (short) | Verdict | What the source says, or the right wording | Second source |
|---|---|---|---|---|
| 0 | Seven jobs touch the same four breeding barns in one day | **partly** | The seven jobs are all in the story. They are spread over four joined barns of different kinds (breeding, post-breeding, two gestation), and sows in heat are walked to one barn to be bred. It does not show seven jobs in ONE room. One company story. | - |
| 1 | Heat in the morning, 35-40 sows a day bred after lunch by the team | **confirmed** | Says this. One large company farm: about 13 staff, at least 4 on breeding. | - |
| 2 | 61% of 113 farms bred within minutes to hours of finding heat | **partly** | 61% and 113 are right (abstract). But 'minutes to hours' includes hours. It does not show breeding on the spot, only the same day. | - |
| 3 | Bred yesterday are checked again; stop when she no longer stands | **partly** | Iowa story: checked next day, bred again a few hours later if still in heat. AHDB: never inseminate without strong standing heat. PIC says only: breed once a day, never in the refractory period. The words 'stop when she no longer stands' are our summary, not PIC's. | AHDB |
| 4 | Doses per heat: DK 1.9, US just over 2, SE 2.5, BR 2.9; 24 h apart | **partly** | Denmark 1.9 rests on 2 herds (1.5-2.3). Sweden 2.5 is 8 herds. Brazil 2.9 is one trial with a fixed plan; Knox says about three. AHDB: at least two, sows no more than 24 h apart; gilts and returns morning-afternoon-morning. Right wording: 2 to 3 doses, about 24 h apart, as long as she stands. | PIC and Texas Tech: once a day |
| 5 | Sample sow card: two workers, two boars, two days | **confirmed** | Says this. It is a made-up teaching card, not farm evidence. | - |
| 6 | Heat checks: once (PIC), twice (AHDB), 1.6 (Sweden), twice (our spec) | **confirmed** | All four right. Sweden's range is 1.0-2.5. AHDB: at least 7 h apart. Chinese guide: twice a day in stalls. | AHDB, Knox, Chinese guide |
| 7 | Boar good for 15-20 min; sow stands 15 min, then not for 2 h | **partly** | The sow figure is right (thesis citing Knox 2005). The boar figure is 3tres3's view of best performance; the same page says farms use one boar for 50-60 min, and PIC changes the boar after 60 min. | PIC: 60 min |
| 8 | 200 sows x 1-2 min = 3.3-6.7 h, so seconds each | **partly** | Sum right. But one boar faces several sows at once (PIC: 3-5 during insemination), so hours do not simply add up. 'Only seconds' is our inference. | - |
| 9 | Returns under 4% (day 18-24) and under 0.5% (day 36-48) | **partly** | These are PIC TARGETS, not what farms get (PIC acts when all returns pass 10%). Average farms: 5-7% on day 18-24, plus 2-3% on day 25-37. A batch of 40 then gives 2-3 returns in the week, so about 7 in 10 daily rounds are still empty (my sum). A farm breeding 36 a day finds about 2 every day. | MSD Vet Manual (about 1,500 farms, 2019); PigCHAMP 2025 repeat services 5.3-7.1% |
| 10 | Whoever sees a return records it, marks her and tells the person in charge | **confirmed** | Says this (bilingual guide of China's National Animal Husbandry Station). | - |
| 11 | Danish phone app: births in progress; only the responsible worker closes | **confirmed** | Says this. Shows sow, live, stillborn, pen, time and initials. Births were closed only between 07:00 and 15:30. | - |
| 12 | No mark = not seen in heat; no stall is marked as checked | **confirmed** | Both local files say this. | - |
| 13 | Farrowing checks every 20 or 30 min; about 17 rounds a day | **partly** | PIC: 20 min, for a sow being watched. Texas Tech: 30 min if staff are present. SEGES: half-hourly only 20:00-06:00 on the three busy nights; no fixed daytime interval. 17 rounds is a sum nobody observed. | - |
| 14 | Sows needing treatment noted first thing, treated last | **confirmed** | Live page blocked (403). Read in full in a copy saved earlier today from the same address. It says this. It was her chosen order (piglets first), not forgetting. | - |
| 15 | Nursery: act at once; about 2 seconds per pig | **confirmed** | Both say this. 504 pigs x 2 s = 17 min. The 30 min end uses another page I did not open. | - |
| 16 | Once a day for 3 days, some 3-5; assess after 4 days | **partly** | True for several of that unit's treatments. Others are one long-acting shot, twice a day by mouth, or 5-7 days. After 4 days with no response: next drug. Length and times a day belong to the drug, not to one rule. | - |
| 17 | Stalls found by barn, row, pen; pigs spray-marked at once | **confirmed** | Says this. The group-pen half is our reasoning. | - |
| 18 | Scan needs a 'no decision' answer; repeat after a week, our spec 3 days | **confirmed** | Says this. 'No decision' was needed mostly before about day 22-24. A second source also says test again a week later. Two sources say 7 days, none says 3. | Knox, University of Illinois, 2025: a week later |
| 19 | Barn first, then pen and feed, then animal; after feeding; vary the start | **confirmed** | Says this. With electronic feeders the walk is first thing in the morning, not after feeding. | - |
| 20 | Insemination kit; sows done in batches of five | **confirmed** | Says this. 'Recording comes after five' and 'wet hands' are our inference. | - |
| 21 | One insemination week kept together; one team, four barns | **confirmed** | Says this (two sources, one each). | - |
| 22 | 7 of 8 Swedish herds: one person per farrowing batch; 7 with evening check | **confirmed** | Says this. | - |
| 23 | To farrowing 3-7 days before; vaccines 5 and 2 weeks before | **partly** | Texas Tech gives 5 and 2 weeks to ALL sows. The review says 5 and 2, or 4-8 and 2-3 by brand, then one dose 2-3 weeks before in later pregnancies. Moves: 3-7 days is real practice, but results were worse at 4 days or less. | PMC9667975 |
| 24 | Processing day: 1-3 in Danish cases, 3-5 at PIC; one farm visits twice | **confirmed** | Says this. That farm castrates on day 3 and is moving away from it. Texas Tech allows day 1-14. | Texas Tech |

### From 02-what-piles-up

| # | Claim (short) | Verdict | What the source says, or the right wording | Second source |
|---|---|---|---|---|
| 25 | 200 stalls: 5 small jobs usual, 15 one day in 20, 25 bad day | **partly** | Our own model, not an outside fact. The two farm inputs are quoted right. Good for the order of size only. I did not rerun it. | - |
| 26 | Two or more pigs with something open on 70% of days; two faults 10-32% | **partly** | Our own model. The fault half rests on a guess with no source (see 45). | - |
| 27 | 98% have nothing; of the rest 69% one, 24% two, 7% three or more | **partly** | Our own model. The split per sick pig is a guess. Safe wording: several on one pig happens; how often is unknown. | - |
| 28 | Pens of 30: 1 job 53%, 2 jobs 26%, 3 or more 21% | **partly** | Our own model. | - |
| 29 | One pen of 260: 6 open jobs usual, 20 one day in 20 | **partly** | Our own model. That farm's own count is out-of-pen sows, not open jobs. | - |
| 30 | Electronic feeding 66-290 sows per pen, middle 130; drop feeding 10-20 | **confirmed** | Says this (16 and 6 farms). | Second farm: 260 per pen |
| 31 | 16 pens of 260 in one gestation barn | **confirmed** | Says this; 4,160 is the product. '99 open jobs' is our model. | - |
| 32 | Free-access pens best at 5-25, drawn up to 50; Dutch groups 15-40 | **confirmed** | Says this, with one stall per sow. | A Swedish study pen: 40 stalls for 40 sows |
| 33 | US barn: 900 crates in 6 rows; breeding barn has stalls and pens | **confirmed** | Says this. 150 per row is division, not a stated length. | - |
| 34 | Farrowing rooms 20-24 US, 24-48 elsewhere, one of 114 | **confirmed** | Says this (Sweden 30, Spain 40 or 2 x 48, Pennsylvania 6 rows of 19). | - |
| 35 | About 18 rooms on 2,600 sows; two farms with 16 farrowing rooms | **confirmed** | The two farms are right. 18 is our sum. A 6,180-head farm also has 16 farrowing rooms, so rooms do not grow in step with sows. | Ohio farm in aasv.org v26n5p270 |
| 36 | Farrowing: 7 open jobs on 24 crates usual, 20 one day in 20 | **partly** | Our own model. That farrowing is the densest place is supported (37, 42, 43); the numbers are not measured. | - |
| 37 | 4.2% of one group and 37.7% of another treated | **partly** | Numbers right (5 of 120; 52 of 138). But the two groups had been housed differently in pregnancy (deep straw or small pens). It does not show that ROOMS differ ninefold. It shows groups on one farm can. | - |
| 38 | 9-23% lame when looked at; 2.7% treated | **partly** | The range across the sources is about 5% to 23% (US review 4.5-16.9%; Belgium 8.9-23.0%). 2.7% is 7 of 258 sows on one farm. | - |
| 39 | Lameness 8.9% to 23.0% three days after grouping | **confirmed** | Says this. It then stays high: 21.9% near the end of group housing. So it is a step up, not a three-day peak. | - |
| 40 | 2,610 sows: 11-16 on a course on one day | **partly** | Our own sum with an assumed 3-day course. Inputs are right. The Ohio farm gave a full correct course to only 22.4%, so real lists are messier. | - |
| 41 | Repeat services mean 5.3-7.1%, worst tenth 10-15%; farrowing rate 83-84% | **confirmed** | Says this. The middle farm is lower: 3.7-4.7%. 'Four or five pieces' is our inference. | MSD Vet Manual: average 5.1-8.9%; farrowing rate 83-87% |
| 42 | Sow deaths 12-14% a year; 56.8% of sudden deaths after farrowing began | **confirmed** | Says this. The 56.8% includes lactation and comes from 150 deaths on two farms. 'One per room and turn' applies it to all deaths, which is a stretch. | MSD Vet Manual: average 10.4-12.4% |
| 43 | Birth help 29.8% in Thailand (5.7-53.3%), 24% Denmark, 17.2% USA | **confirmed** | Says this. 352 sows, 5 herds, pooled from drug trials. Birth took 280 min. | - |
| 44 | 38-44% of sows not in ideal condition | **partly** | 43.9% entering farrowing and 37.9% at weaning are right. But they are FIRST-litter sows on one farm, and the rest mixes thin and fat. It cannot be spread over 200 mixed stalls. Do not use 76-88 of 200. | Ohio treated sows: 11.7% thin, 74.8% ideal, 13.5% fat |
| 45 | No survey of broken equipment per room | **confirmed** | Right: the page lists what fails and gives no rates. The guess stays a guess. | - |
| 46 | One station serves 43 of 260; if it stops, 43 are unfed | **partly** | 43 per station is right. '43 unfed' does not follow. All six stations stand in ONE pen, and the same paper says a station can feed up to 60, so the other five (52 each) can cover. Expect queues and missed meals for low-ranking sows. All are unfed only where the pen has one station, or the whole feed line stops. | ThePigSite: sows favour one station; a backup feeding way is needed |
| 47 | Nursery pens 15-58; 9-25% injected in 42 days; 8-17 of 48 pens on a course | **confirmed** | Says this (9.1-24.7% by group). The low end is pigs weaned at 24.5 days; younger weaning gave 21-25%. 8-17 pens is our sum; I get 8-18 with a 3-day course. | - |
| 48 | Ear tags: 33% of Swiss breeding farms; every feeding station needs one | **confirmed** | Says this (survey early 2018). 1.4% is 12 of 861. 'Monthly' is our sum. | - |
| 49 | Prototype rooms: 2-10 jobs, 0-1 fault, none empty, no pen over 14 | **confirmed** | I ran the data: jobs 4, 5, 8, 5, 2, 4, 4, 2, 10. Faults 1 in seven rooms, 0 in two. Biggest pen 14. | - |

### From 03-field-apps

| # | Claim (short) | Verdict | What the source says, or the right wording | Second source |
|---|---|---|---|---|
| 50 | VAS: total with bar, then pens with done/total | **confirmed** | The screenshot shows exactly this: 0/68, then pens 1, 5, 7, 8. That pens without work are left out is read from the gaps; the text does not say it. It is the older app. | - |
| 51 | PigVision does not hold the second service as waiting | **partly** | True for that app. 'There is no solved pattern to copy' is too wide: one app was read. The hospital chart (57) shows the pattern in another trade. | - |
| 52 | Phase: pen order, next row comes up, 'record the rest as shown' | **confirmed** | Says this. It counts kilos of feed per pen, not animals checked. | - |
| 53 | A plain 'Not yet' has no precedent | **partly** | The four texts are right, but the conclusion is too strong. The hospital overdue dose can also be rescheduled. OPERA Skip and VAS Skip take no reason. Right wording: every tool read moves the item on; none leaves it unchanged. | - |
| 54 | OPERA 'Finish this room' closes the room and opens the next | **partly** | The words are right. But there, finishing the room IS completing the room's task. It does not show a walk finished apart from a job. | - |
| 55 | VAS TODO/DONE; undo until processed | **partly** | Right for each animal. 'Processed' means the data was sent, one animal at a time. It is not a round that closes. Only the first of the 'two levels' is shown. | - |
| 56 | Cloudfarms: data closes the task; repeat doses on the day's list | **confirmed** | Says this. 'Repeat doses' means medicine, not insemination. VAS vet and hospital lists need a separate 'done'. | - |
| 57 | Hospital: next dose inactive; follow-up made by the system; closes everywhere | **confirmed** | Says this. The follow-up check is made only for some as-needed medicines. | - |
| 58 | PigVision row 3 facts; PigKnows 6, LACTATING on every row | **confirmed** | Screenshots seen: 3 facts, and 6 with the word on every row; four to five rows fit. PigVision can add a breeding index as a fourth. | - |
| 59 | VAS grid holds only the number and still cuts it off | **partly** | The workaround (Sept 2025) was the smallest text. It was then FIXED in the February 2026 release. The product is Pocket CowCard; in the sister app's screenshot five-digit numbers fit four columns. 'One fact per tile is the ceiling' is not shown. | - |
| 60 | VAS scan: needed or not; wrong pen gives two choices | **partly** | Needed / not needed is right. For a wrong pen there is a third way: turn pen checking off. | - |
| 61 | Our repo already has a search and scan spec | **confirmed** | Says this. | - |
| 62 | Touch sizes 9.2 / 14 / 15 / 20 mm; 9.5 mm nearly enough walking | **confirmed** | All right. The army figures were read in an earlier saved copy of the paper (live page blocked). Original 1999 standard: 16 mm bare, 3 mm gap, no glove figure. The 9.5 mm study was 16 people; the 20 mm tests were 6 people. No farm glove study found. | MIL-STD-1472F fig. 24: 16 mm; Nielsen Norman: at least 10 mm, more when moving |
| 63 | 50 loose pigs do not fit the map at any legal size | **partly** | Sums right (632 and 1,624 px against 402). But our own map is allowed to scroll. Right wording: they do not fit on one screen without scrolling. | - |
| 64 | Phone at 37 cm; capitals 16 arc min, 20 preferred | **confirmed** | Says this; sums right. Two limits: the rule counts from the FARTHEST reading distance (at 44 cm, 16 px gives 14), and coloured text needs 21, 30 preferred. | Fraunhofer tested at 45 cm |
| 65 | Attention in bursts of 4-8 s; 3-5 items held | **confirmed** | Says this. Measured on city streets and transport while a page loaded, not in barns. Indoors in quiet places it was longer (8-16 s). | - |
| 66 | Barns are dim; pale colours need 60% more difference in bright places | **partly** | The lux figures are RECOMMENDED levels, not measured ones. The 60% is for near-white shades going from a dim to a very bright surround. It speaks for outdoors, not for a dim barn. The two facts do not add up to one argument. | - |
| 67 | Checklist error 1 in 100 without check-off, 3 in 1,000 with | **confirmed** | Says this. It is an estimate for nuclear plant staff quoted by an aviation magazine. The first source (Swain's handbook) could not be opened. | - |
| 68 | Hospital: 30 min, 1 h or 2 h either side | **confirmed** | Says this. 30 min for time-critical, 1 h for several times a day, 2 h for daily or rarer. | - |
| 69 | PenPilot records that a pen was ridden; repairs stay open | **confirmed** | Says this. A competition entry by one feedlot, not a proven product. | - |
| 70 | Nedap: act now, or look on the regular pen walk | **confirmed** | Says this. | - |
| 71 | 900 cows: one trip, 3 h against 9 h over three days | **confirmed** | Says this. A seller's story about one unnamed dairy. Weak evidence. | - |

## 4. Still UNKNOWN (needs a farmer)

1. How many drinkers, feeders or gates are broken in a room on a normal day. No source gives a rate (45). The model's fault numbers rest on a guess.
2. How many jobs one sick pig has at once (27).
3. How many sows get their own feed amount (44).
4. How soon an unclear scan is looked at again on this farm: 3 days or 7 (18).
5. What workers do when one feeding station stops (46).
6. How late each job may be before it counts as late (68 gives hospital rules only).
7. Whether gloves are worn while the phone is used, and which kind (62).
8. How often sows in birth are checked in the daytime (13).

## 5. How it was checked, and limits

- Every cited web page was asked for afresh on 22 December 2026. All opened except three: one journal page (its abstract was read on PubMed) and the two below. The two AHDB pages were read with a second tool, because their text did not come through the first.
- Blocked today and read in copies saved earlier the same day from the same address: the porkbusiness.com article (14) and the Ray 2016 paper (62).
- Read only as an abstract: the 113-farm survey (2).
- Vendor screenshots were looked at for 50, 58 and 59. The prototype data was run for 49.
- **Not done**: the model in report 02 was not rerun. No second source was found for 39, 47 and 16, or for what happens when one station of several stops (46). The first source behind the checklist figure (67) could not be opened.
- Most day accounts come from one US company and from Danish and Swedish herds. One Chinese guide was read. Nothing here shows how a Chinese farm's day runs.
- Nothing in the repo was changed except this file.

## 6. Sources

Second sources opened for this check:

- MSD Veterinary Manual, swine reproduction against industry averages. https://www.msdvetmanual.com/multimedia/table/measures-of-reproductive-performance-in-swine-relative-to-industry-averages
- Knox, University of Illinois, ultrasound notebook, July 2025. https://www.agrinews-pubs.com/community-contributed/2025/07/07/extension-notebook-use-of-real-time-ultrasonography-for-diagnosis-and-reproductive-management-of-pigs
- ThePigSite, electronic sow feeders. https://thepigsite.com/articles/electronic-sow-feeders
- Nielsen Norman Group, touch target size. https://www.nngroup.com/articles/touch-target-size/

Cited source of each claim, as given:

- 0: https://www.iowaselect.com/blog/news/it-all-comes-down-to-multitasking-patience-and-attention-to-detail (company story)
- 1: https://www.iowaselect.com/blog/news/it-all-comes-down-to-multitasking-patience-and-attention-to-detail
- 2: https://doi.org/10.2527/jas.2012-5189 (abstract only)
- 3: Iowa Select story; PIC guidelines 2021 https://www.pic.com/wp-content/uploads/sites/3/2021/12/PIC-Gilt-Sow-Management-Guidelines.pdf; https://ahdb.org.uk/knowledge-library/timing-of-service-in-sows
- 4: https://stud.epsilon.slu.se/5327/7/isberg_s_130228.pdf; Knox 2024 agrinews-pubs.com; Animal Reproduction 2026; AHDB
- 5: https://www.3tres3.com/en/print/21297
- 6: PIC 2021; https://ahdb.org.uk/knowledge-library/heat-detection-in-pigs; Isberg thesis; features/heat-check/PRD.md:9
- 7: https://www.3tres3.com/en/print/15469; Isberg thesis citing Knox 2005
- 8: Reasoned from contact times in Knox 2013 and Knox 2024
- 9: PIC guidelines 2021
- 10: https://jishu.zhuwang.com.cn/kxyangzhu/20210329/466477.html
- 11: SEGES report 1303 https://www.landbrugsinfo.dk/-/media/landbrugsinfo/public/9/b/c/strategisk_faringsovervagning_reducerede_antal_dodfodte-grise_medd_1303.pdf
- 12: features/heat-check/PRD.md:40; mobile-design-catchup-653f58/wip/room/notes/OPEN.md:157
- 13: PIC 2021; https://www.depts.ttu.edu/iacuc/SOP/SOP029_Swine_Unit.pdf; SEGES 1303
- 14: https://www.porkbusiness.com/opinion/short-staffed-practical-tips-day-one-care
- 15: https://www.iowaselect.com/blog/news/tremendous-attention-to-detail/; Hubbard nursery guide
- 16: Texas Tech SOP029
- 17: https://www.3tres3.com/en/print/21297; housing-modes.md:17; https://teagasc.ie/wp-content/uploads/2025/05/Skills-Factsheet-Pig-Inspection.pdf
- 18: https://aasv.org/shap/issues/v11n5/v11n5p233.html; zhuwang.com.cn guide; features/pregnancy/PRD.md:38
- 19: https://thepigsite.com/articles/daily-walking-swine-breedinggestation-and-farrowing-barns
- 20: Teagasc insemination factsheet; Animal Reproduction 2026 e20250146
- 21: zhuwang.com.cn guide; Iowa Select story
- 22: Isberg thesis
- 23: Texas Tech SOP029; https://pmc.ncbi.nlm.nih.gov/articles/PMC7348622; PMC9667975
- 24: australianpork.com.au Danish farm cases; PIC 2021
- 25: Model, report section 4.1; inputs from aasv.org v26n5p270 and PMC8613945
- 26: Model, report sections 1 and 3.4
- 27: Model, report section 4.1; the split per sick pig is my guess, tested in 4.6
- 28: Model, report section 4.2
- 29: Model, report section 4.3
- 30: https://aasv.org/shap/issues/v30n4/v30n4p223.html table 1
- 31: https://aasv.org/shap/issues/v26n5/v26n5p270.html
- 32: Manitoba Pork group housing guide (umanitoba.ca PDF); https://edepot.wur.nl/505807
- 33: https://archive.epa.gov/airquality/afo2012/web/pdf/nc4bsummaryreport.pdf (row length is my division)
- 34: https://www.3tres3.com/en-af/print/184; https://www.3tres3.com/en/print/12464; PMC8065918
- 35: PigCHAMP 2025 Q3 with my sum; EPA reports NC4B and IA4B
- 36: Model, report section 4.4
- 37: https://pmc.ncbi.nlm.nih.gov/articles/PMC11706077/ table 5
- 38: PMC5040397; aasv.org v30n4p223; PMC11706077
- 39: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5040397/
- 40: Sum in report section 3.1; inputs PMC8613945, aasv.org v26n5p270, aab.copernicus.org 67/431/2024
- 41: PigCHAMP US and Canada 2025, quarters 1 to 3 (137 to 163 farms)
- 42: PigCHAMP 2025; https://www.thepigsite.com/articles/leman-sudden-death-in-sows; my sum
- 43: https://pmc.ncbi.nlm.nih.gov/articles/PMC10766455/; my sum
- 44: https://gb.pic.com/resources/3985; the thin share is the remainder
- 45: Report section 3.4; https://www.3tres3.com/en/print/20258 lists what fails but gives no rates
- 46: aasv.org v26n5p270 (260 sows, 6 stations); my division
- 47: PMC7755175; PMC9733500; aasv.org v27n1p12; my sum
- 48: Cambridge core-reader 17A7BA5FEE95C7BC09DA4DC96CC21372; ontario.ca group housing; aasv.org v26n5p270
- 49: Counted from wip/room-flow/room.js:120-236
- 50: https://help.vas.com/help/en-us/platformmobile/view-tasks-and-worklists-in-the-vas-platform-mobile-app (vendor screenshot; older app version)
- 51: https://agrovision.freshdesk.com/en/support/solutions/articles/60001341442-register-second-and-third-service
- 52: https://intercom.help/phase-486409ff79ef/en/articles/17705892
- 53: Phase help page above; Health PEI medication manual (June 2023); Oracle OPERA Task Companion; VAS view-tasks page
- 54: https://docs.oracle.com/en/industries/hospitality/opera-cloud/25.3/ocsuh/t_task_companion_mobile_app.htm
- 55: https://help.vas.com/help/en-us/platformmobile/complete-tasks
- 56: https://www.cloudfarms.com/ai-capabilities/ ; VAS complete-tasks page
- 57: https://src.healthpei.ca/sites/src.healthpei.ca/files/CIS/CIS%20-%20Nurse%20Training%20Materials/Medication_Administration_Tasks_-_June_2023.pdf
- 58: Vendor screenshots: PigVision action lists help page; https://apps.apple.com/us/app/pigknows/id1475561453
- 59: https://dc-help.vas.com/WhatsNew/PCC/WhatsNewPocketCowCard.htm
- 60: https://help.vas.com/help/en-us/platformmobile/find-or-add-animals-in-worklists ; .../make-pen-corrections
- 61: features/find-pig/PRD.md:19-42
- 62: Parhi 2006; Fraunhofer 2018; Ray 2016 citing MIL-STD-1472; Schildbach 2010 (px are my conversion at nominal density)
- 63: My calculation; map height from ux/design-system/components/PenMap/README.md:59
- 64: https://pmc.ncbi.nlm.nih.gov/articles/PMC8093538 ; MIL-STD-1472F 5.2.1.6.4.1; my calculation
- 65: Oulasvirta 2005 https://www.interruptions.net/literature/Oulasvirta-CHI05-p919-oulasvirta.pdf ; Cowan 2010 https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034
- 66: https://www.ontario.ca/page/efficient-lighting-swine-facilities ; https://cs.uwaterloo.ca/~dvogel/gi2026/papers/1075b.pdf
- 67: https://www.faa.gov/sites/faa.gov/files/2023-12/E_Checklists_0.pdf
- 68: https://www.cms.gov/Medicare/Provider-Enrollment-and-Certification/SurveyCertificationGenInfo/downloads/SCLetter12_05.pdf
- 69: https://www.feedlots.com.au/post/cleveland-ag-feedlot-s-pen-pilot-innovation
- 70: https://nedap-livestockmanagement.com/knowledge-base/know-which-cows-need-attention-before-putting-on-your-boots/
- 71: https://vas.com/blog/mobile-herd-management/ (vendor claim)
