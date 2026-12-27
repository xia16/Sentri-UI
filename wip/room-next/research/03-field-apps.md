# What good field tools do

Research for the Room screen. December 2026. Written before anything is drawn.

Three labels are used throughout.

- **FOUND**: I opened the page, or looked at the vendor's own screenshot. The link or file line is given.
- **REASONED**: my inference. It can be wrong.
- **UNKNOWN**: needs a farmer.

## 0. The short answer

1. The best barn tools use two levels. Outside, work is listed **by job**. Inside a job, it is listed **by pen**, and only the pens that have work are shown, each with its own count.
2. They separate three things we have mixed: **an animal is done**, **a round is finished**, and **an animal is waiting for its next step**.
3. They record exceptions, then settle the rest in one act. They do not make a person tick every healthy animal.
4. Undone work simply **stays on the list**. A skip exists in some tools, but it settles the task or moves on; the clearest ones ask for a reason. No tool I read has a "not yet" answer that changes nothing.
5. A row carries **2 to 6 facts**. A dense tile carries **1** (the number). Tiles with more were cut off.
6. Our size floors (48 px targets, 13 px text) are below what the walking, glove and reading-distance studies ask for. This is the hardest limit on what fits, so it comes before layout.
7. No tool I read solves the second breeding dose well. One leading pig app does not track it at all. That is an open gap, not a solved pattern.

## 1. How I worked, and the limits

- About 55 pages are cited, all opened: help centres, app store pages, standards and papers. For six apps I also looked at the vendor's own screenshots.
- The VAS phone pages are marked as the older version of that app. The newer one may differ.
- **Vendor pages say what a tool can do. They do not prove that workers like it.** Time savings are vendor claims and are marked.
- Nobody tested these tools with me in a barn. I could not log in to any of them.
- Some pages refused me (list in section 9). I did not use their contents.

Best-documented sources, in order of value to us: VAS (dairy lists by pen), AgroVision (sow lists), Phase (a feeding round in pen order), Oracle OPERA (hotel rooms), hospital medication charts.

## 2. Pig apps

| Tool | How work is grouped | What stands out | Source (FOUND) |
|---|---|---|---|
| AgroVision PigVision Mobile Sows | By job: Service, Farrowing, Weaning, Retreatment, All farm animals, My work list | Search bar at the top of home, scan beside it. Retreatment is filled in already; the worker only saves. A sow leaves that list when the course ends | [action lists](https://agrovision.freshdesk.com/en/support/solutions/articles/60000711648-action-lists-in-the-sow-app), [retreatments](https://agrovision.freshdesk.com/en/support/solutions/articles/60000711663-retreatments) |
| AgroVision Sows (newer app) | Two ways in: a worklist, or pick the action and then the animal | Choosing a sow shows only what her status allows; the rest is grey | [worklists on home](https://agrovision.freshdesk.com/en/support/solutions/articles/60001641460-worklists-on-home-screen), [App Store screens](https://apps.apple.com/us/app/id1300078484) |
| Porcitec Mobile | The farm's own lists **ordered by location**; or single events; or continuous entry for a batch | Three ways to enter, for three kinds of work | [mobile page](https://www.agritecsoft.com/porcitec/en/mobile/) |
| Cloudfarms | By job (tiles), plus a day plan by person and place | Recording the data is what closes the task. Repeat doses come up on the day's list. The example shows "6 of 14 done" and "House 2 · 18 sows" | [task page](https://www.cloudfarms.com/ai-capabilities/), [Google Play](https://play.google.com/store/apps/details?id=com.cloudfarms.mobapp) |
| PigCHAMP mobile | By job: sows due for attention, open sows, due to farrow. Also warnings: not weaned, not served | Warning lists are separate from due lists. Vendor claims 15–30% less entry time | [mobile](https://www.pigchamp.com/products/mobile-stand-alone), [article](https://www.pigchamp.com/news/benchmark-magazine/articles/ArtMID/2128/ArticleID/129/Pocketing-Your-Pig-Production-2018) |
| MetaFarms Sow Mobile | By event, with counts of entries waiting to send | Batch treatment by room, by breeding week, or for the whole herd | [App Store](https://apps.apple.com/us/app/id1261023409) |
| PigKnows | By job, with the count on each tile: "Sows Due For HeatCheck (196)" | One flat list of 196 with no pen split. A warning for us | [App Store screens](https://apps.apple.com/us/app/pigknows/id1475561453) |
| Big Dutchman QuigTag | Scan the sow's card, then scan the job's card | No menus at all. The vendor says phones suffer from small screens, bad light, dust and dirt | [article](https://www.bigdutchman.com/en/news-stories/article/reduced-workload-in-sow-management-thanks-to-quigtag/) |
| Agricam barn whiteboard (Sweden) | One shared board in the barn, plus a phone app | Shows planned, done and unusual. Five languages. Page admits a phone among animals and manure is a problem | [article](https://liu.se/en/article/digital-whiteboard) |

**Two failures worth more than the features.**

1. **The second dose.** In PigVision, second and third services are not a waiting state. Farms must build their own filter ("days after service = 2"). If the worker picks today's date, not the first service's date, the dose is stored as a new re-service ([help page](https://agrovision.freshdesk.com/en/support/solutions/articles/60001341442-register-second-and-third-service)). So the step most likely to be missed is left to memory and a date field.
2. **Done sows that still look undone.** On vaccination lists, sows stay listed after they are recorded, until the day range runs out ([help page](https://agrovision.freshdesk.com/en/support/solutions/articles/60001341441-work-list-vaccination)). A list built from "days since" does not know that work was done.

**UNKNOWN:** SmartGuide. Two searches found no pig or dairy product by that name.

## 3. Dairy and feedlot apps

### VAS / DairyComp (the best evidence for a pen screen)

FOUND, all under `https://help.vas.com/help/en-us/platformmobile/` unless linked.

- Opening a list shows a progress bar, then **All Pens** and one row per pen: "Pen 1 · 0/16", "Pen 5 · 0/10", "Pen 7 · 0/37", "Pen 8 · 0/5" (screenshot in [view-tasks-and-worklists](https://help.vas.com/help/en-us/platformmobile/view-tasks-and-worklists-in-the-vas-platform-mobile-app)). **Pens 2, 3, 4 and 6 are simply not there.** Gaps cost nothing.
- Inside a pen: tabs **TODO (22)** and **DONE (0)**, both with counts.
- An animal is a row. Tapping it opens its details **at the bottom of the same screen**, with the finish button there.
- A search or scan answers one question first: **NEEDED** or **NOT NEEDED**, with an offer to add her ([find-or-add](https://help.vas.com/help/en-us/platformmobile/find-or-add-animals-in-worklists)).
- Wrong pen: the app says so and offers two choices, keep the assigned pen or move her here ([pen corrections](https://help.vas.com/help/en-us/platformmobile/make-pen-corrections)).
- Two save buttons: one keeps the animal open for more, one also marks her done ([complete-tasks](https://help.vas.com/help/en-us/platformmobile/complete-tasks)).
- A course of treatment reads **"Day 2:3"**, day 2 of 3. Active courses are bold and on top; finished ones sit below.
- Done can be undone **until** the changes are processed. After that it cannot. So there is a clear second step that closes the work.
- Several jobs in one pass: up to 24 lists can be merged. One animal's tasks are then settled together ([merge](https://help.vas.com/help/en-us/pocketcowcard/merge-worklists-in-pocket-cowcard)).
- Vendor example: 900 cows took three hours in one combined trip, against nine hours over three days ([article](https://vas.com/blog/mobile-herd-management/)). One dairy, vendor-told.
- Failure: in the four-column grid, animal numbers were cut off. The official workaround is to set the phone to its **smallest** text ([release notes](https://dc-help.vas.com/WhatsNew/PCC/WhatsNewPocketCowCard.htm)).

### Phase feedlot round (the closest match to a pen walk)

FOUND: [help page](https://intercom.help/phase-486409ff79ef/en/articles/17705892).

- Every pen, **in pen order**, with the planned amount already filled in.
- Recording one brings up **the next pen still to do**.
- **"Record the rest as shown"** settles all remaining pens at plan.
- **"Not today"** always takes a reason: not due, still had feed, or other. It can be undone.
- A second feed on purpose has its own button, so it cannot be a double entry.
- A missed day can be filled in later by picking the day.
- An empty pen is one slim line.

### Others

| Tool | What to know | Source (FOUND) |
|---|---|---|
| PenPilot (feedlot riders) | Records **that a pen was ridden**, plus pulls, trough cleaning, notes and repairs. A repair stays open until it is completed. End-of-day report | [article](https://www.feedlots.com.au/post/cleveland-ag-feedlot-s-pen-pilot-innovation) |
| Penrider app (planned, 2021) | Repairs per pen at high, medium or low. Undone work rolls to the next day | [article](https://www.feedlots.com.au/post/penrider-app-innovation) |
| Nedap | Two levels only: act now, or look at her on your normal pen walk | [article](https://nedap-livestockmanagement.com/knowledge-base/know-which-cows-need-attention-before-putting-on-your-boots/) |
| UNIFORM | By job with counts: Heat 36, Pregnancy check 42, Dry off 4, Calving 5, Vet check 31 | [App Store screens](https://apps.apple.com/app/uniform/id906369824) |
| Herdwatch | Marketing pages only: offline, batch entry. Low value here | [page](https://herdwatch.com/en-ie/solutions/cattle) |

## 4. Walk-and-record tools outside farming

| Trade | What they do | Source (FOUND) |
|---|---|---|
| Hotel rooms (Oracle OPERA) | Overview of rooms and counts, then Start. Per room: start, skip, or guest says no. Break is its own state. **"Finish this room"** closes it, removes it from the list and opens the next. Several jobs in one room are one sheet | [task app](https://docs.oracle.com/en/industries/hospitality/opera-cloud/25.3/ocsuh/t_task_companion_mobile_app.htm) |
| Hotel room board | A room has a **state** (dirty, pickup, clean, inspected), not a one-time tick. A light touch-up is a different state from a full clean | same guide, Housekeeping Board |
| Warehouse picking (Microsoft) | A full list of lines replaced a plain skip button. A row is a line number plus up to 7 chosen fields | [pick lines](https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/pick-line-overview) |
| Warehouse, interrupted | Pause, do another job, return to the same step. Before this, work was lost or taken by someone else | [pause](https://docs.microsoft.com/dynamics365-release-plan/2021wave2/finance-operations/dynamics365-supply-chain-management/park-tasks-warehouse-management-mobile-app) |
| Hospital medicines | Due is blue. Overdue is red, 90 minutes after start. A button jumps to overdue ones off screen. The **next dose shows but is inactive** until this one is settled. A follow-up check is created by itself. "Not given" exists, but only to **settle an overdue dose** | [training manual](https://src.healthpei.ca/sites/src.healthpei.ca/files/CIS/CIS%20-%20Nurse%20Training%20Materials/Medication_Administration_Tasks_-_June_2023.pdf) |
| Hospital timing rules | "Late" depends on the job: ±30 min, ±1 h or ±2 h | [CMS letter](https://www.cms.gov/Medicare/Provider-Enrollment-and-Certification/SurveyCertificationGenInfo/downloads/SCLetter12_05.pdf) |
| Inspections (SafetyCulture) | Saved as you go. "Continue" to resume. At the end, only flagged items are reviewed | [help](https://help.safetyculture.com/000009) |
| Aircraft checklists | Errors per item: 1 in 100 with no check-off, 3 in 1,000 with it. An electronic list will not close with an open item; it goes back and highlights it | [FAA-hosted article](https://www.faa.gov/sites/faa.gov/files/2023-12/E_Checklists_0.pdf) |
| Aircraft, interrupted | If it is not clear where you stopped, start that section again | [AC 120-71B](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_120-71B.pdf) |
| Newborn intensive care rounds | Shorter items, placed in the line of sight: use rose from 31% to 80%, time fell from 46 to 11 seconds | [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC8322487) |

## 5. The eight questions

### 5.1 By place, by job, or by animal?

FOUND: all three, at different depths. Job first, then pen, then animal (VAS, Porcitec). Rounds that visit everything go straight to place order (Phase, OPERA). Search goes straight to the animal.

REASONED: our two kinds of work match these two shapes.

| Our work | Shape in the good tools |
|---|---|
| Production job (heat check, vaccination) | Job, then the pens that have it, then animals |
| Small daily work (feed, repair, watch, treat) | Place order, everything in this pen together |

A room screen meets both at once. That is why it is hard. No tool I read shows both on one map.

### 5.2 Exceptions, or tick everything?

FOUND: exceptions, with one act to settle the rest (Phase). Riders record the pulls and that the pen was ridden (PenPilot). Aviation ticks everything, because a miss is deadly.

REASONED: silence has two meanings, "looked, fine" and "not looked". The walk must be recorded, or the two cannot be told apart. This is the job of a Finish.

### 5.3 Start, interrupt, resume, close

| Moment | What good tools do | Seen in |
|---|---|---|
| Start | Often no start button; the first record starts it. OPERA has one because it times the room | Phase, VAS, OPERA |
| Interrupt | Nothing to press. Everything is saved already | SafetyCulture, VAS |
| Resume | Back to the next one still to do. If unclear, redo the small section | Phase, FAA |
| Close | One explicit act. It shows what is left. Undo works until then | OPERA, VAS |
| Left over | Stays open, or rolls over. It is never dropped silently | PenPilot, Penrider app |

### 5.4 Several jobs on one animal or place

FOUND: one sheet with all jobs (OPERA). One pass with merged lists (VAS). When an animal has several tasks, each is chosen and settled on its own as complete or skip. A skip also moves it to DONE (VAS).

REASONED: one tap on a pig may open her, but may not settle all her jobs by accident.

### 5.5 Due, waiting, late, countdown

FOUND wording: "Weaned 6 days ago" (PigVision). "Day 2:3" (VAS). "Overdue" plus a red box (hospital). "Not due" as a skip reason (Phase).

- Pig apps mostly count **up from the last event**. I found no pig app with a countdown to the next step.
- The hospital chart shows the **next** step, inactive, beside the current one.
- "Late" needs a tolerance per job. There is no single rule.

REASONED: inside a heat check list, "due today" on every row says nothing, because the list already means that. What differs between rows is the useful fact, such as days since weaning. This is PigVision's choice.

### 5.6 One job across several rooms

FOUND: VAS shows one total on the job (0/68) and a part per pen. The same task shown in several hospital lists closes in all of them at once. Cloudfarms shows progress over the day (6 of 14).

REASONED: two finishes are therefore needed, and they are different facts. "I am through this room" is about the walk. "This job is complete" is a sum, and the app can work it out. A person should not have to declare the sum. I found **no** tool that shows one job's progress across several barn rooms, so this needs a farmer.

### 5.7 Finding and scanning

FOUND: search sits at the top of the list, with scan beside it (PigVision, VAS). Search takes the number, the tag or the tattoo (PigVision). The reply says needed or not needed, then wrong pen (VAS).

FOUND in our own repo: the fuller version exists already. `features/find-pig/PRD.md:19-42` has scan-on-a-list, a pig from another unit, and "Waiting for reader".

REASONED: a scan result needs at least five answers: here and needed; here with nothing due; other pen; other room; unknown tag.

### 5.8 Facts per row and per tile

Counted by me on the vendors' own screenshots.

| Screen | Facts | Which |
|---|---|---|
| VAS grid tile, 4 across | **1** | Number |
| PigVision service row | **3** | State colour, number, days since event |
| VAS pen row | **2** | Pen, done of total |
| VAS animal row | **4** | Number, pen, and two chosen fields |
| PigKnows sow row | **6** | Parity, number, state, date, days, location. About 5 rows fit on a screen |
| Warehouse line (limit) | **8** | Line number plus 7 |

REASONED: PigKnows spends most of its row on repeats. Every row says "LACTATING" in a list of sows due to wean. This is the same fault as our repeated heat forecast.

## 6. Human factors, with numbers

### 6.1 Touch size

Screens are drawn in px; studies use mm. On a standard Android density, 1 px (dp) = 0.159 mm. Real phones vary by some percent.

| Situation | Size asked for | In px | Source (FOUND) |
|---|---|---|---|
| Bare thumb, still, one tap | 9.2 mm | 58 | [Parhi 2006](https://www.telerik.com/docs/default-source/blogs-docs/parhi-mobilehci06-pdf) |
| Bare thumb, series of taps | 9.6 mm | 60 | same |
| Walking | 14 mm | 88 | [Fraunhofer 2018](https://fraunhofer.de/en/press/research-news/2018/March/lower-accident-risk-through-variable-interfaces-for-smartphone-apps.html) |
| Military, bare hand | 15 mm, 3 mm gap | 94 | [Ray 2016](https://link.springer.com/chapter/10.1007/978-3-319-40406-6_7) |
| Military, gloved | 20 mm, 3 mm gap | 126 | same |

| Ours | In mm | Against the studies |
|---|---|---|
| 44 px, 48 px floor (`ux/design-system/README.md:63`, `:100`) | 7.0, 7.6 | Below the bare thumb figure |
| 56 px pen tile, "glove floor" (`ux/design-system/components/PenMap/README.md:58`) | 8.9 | About a bare thumb. **Not** a glove size |
| 94 px longest pen (same file, `:59`) | 14.9 | Meets the walking figure, in one direction only |

- Walking made target errors rise by 23% and time by 31%. Making targets 40% larger (9.5 mm) nearly cancelled it ([Schildbach 2010](https://www.uni-ulm.de/fileadmin/website_uni_ulm/iui.inst.100/institut/Papers/Prof_Rukzio/2010/SchildbachMobileHCI2010.pdf), 16 people). So the two walking studies disagree: 9.5 mm or 14 mm. Read it as a range.
- Ordinary gloves may not register on a phone screen at all ([FAA guide](https://hfcc.dot.gov/publications/docs/GeneralGuidance/zz_FAA_GeneralGuidanceDoc_Chapter_06_Section_04.html)).
- The glove figure comes from cockpits. **I found no study with thin barn gloves.** UNKNOWN.

REASONED, for 50 loose pigs drawn as tiles on a 390 px wide phone with 16 px side margins:

| Tile | Across | Rows | Height |
|---|---|---|---|
| 56 px, 8 px gap (today's floor) | 5 | 10 | 632 px |
| 88 px, 8 px gap (walking) | 3 | 17 | 1,624 px |
| 126 px, 19 px gap (gloved) | 2 | 25 | 3,606 px |

The map has 402 px under its letters (`ux/design-system/components/PenMap/README.md:59`). **So 50 loose pigs do not fit even at today's smallest tile, with nothing else on the screen.** No tidying of the drawing changes that. They need a list, or a place of their own.

### 6.2 Reading distance and text size

- People hold a phone at **37 cm** standing; people who need reading glasses, 39 cm ([Boccardo 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8093538)). Full arm's length is about 60 cm (REASONED).
- Military minimum: capital letters of 16 arc minutes, 20 preferred; coloured text 21, with 30 preferred ([MIL-STD-1472F](https://denix.osd.mil/soh/references/military-standards/mil-std-1472f-human-engineering), 5.2.1.6.4.1).

My sums, with capitals at 0.7 of the text size:

| Text | At 37 cm | At 60 cm |
|---|---|---|
| 11 px | 11 arc min | 7 |
| 13 px | 13 | 8 |
| 16 px | 16 | 10 |
| 20 px | 20 | 13 |
| 24 px | 24 | 15 |

REASONED: the fact a worker acts on should be 16 px or more, and near 20 px if it is read at a glance. 13 px suits reading when stopped. 11 px misses the minimum at any normal distance.

- When walking, words must be about 47% larger for a glance (Fraunhofer 2018). But larger text in **long passages** did not help, because it meant more scrolling (Schildbach 2010). So: few words, large.

### 6.3 Light and contrast

- Barns are mostly **dim**. Breeding and gestation 100–150 lux, farrowing 50–150, nursery 50–100. An office has 500 ([Ontario](https://www.ontario.ca/page/efficient-lighting-swine-facilities)). At 40 lux stockpeople cannot see detail well ([The Pig Site](https://www.thepigsite.com/articles/light-levels-in-the-farrowing-house)).
- In bright surroundings, people need about 60% more difference to tell **pale** colours apart ([Graphics Interface 2026](https://cs.uwaterloo.ca/~dvogel/gi2026/papers/1075b.pdf), 36 people).
- Contrast: 7:1 or more in bright light; 5:1 for reading in the dark (MIL-STD-1472F, 5.2.4.2.2.2).

REASONED: pale tints side by side fail in both conditions. Status needs a clear shape, a strong colour or a word. This may be part of why the last screens looked muddy.

### 6.4 Glance time and interruption

- On the move, attention to the phone breaks into bursts of **4–8 seconds**, against 8–16 seconds or more when settled ([Oulasvirta 2005](https://www.interruptions.net/literature/Oulasvirta-CHI05-p919-oulasvirta.pdf)). City streets, not barns.
- An unpractised item is forgotten in 10–20 seconds (FAA-hosted article).
- In more than 4,000 hospital medicine doses, 53% were interrupted and 74% had at least one slip in procedure ([Westbrook summary](https://clinician.nejm.org/JW201005180000001)).

REASONED: after every look away, the screen must answer three things without memory: where am I, what is left here, what is next.

### 6.5 Items in mind

- **3 to 5** ([Cowan 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034)).

REASONED: do not ask a worker to hold more than three things between pens. A colour key of six or more must be learned or looked up.

### 6.6 Icons or words

- Without labels, people guessed icons right 60% of the time, and 34% for icons special to one app ([Smashing Magazine](https://www.smashingmagazine.com/2016/10/icons-as-part-of-a-great-user-experience), quoting UserTesting; the original page is gone).
- Nielsen Norman Group: always show the label. Only home, print and the search magnifier are near universal ([article](https://www.nngroup.com/articles/icon-usability/)).
- Every barn app I looked at puts a word under each job icon. The one exception is PigVision's bottom bar, and its help page has to describe the icons in words.

### 6.7 Hands and noise

- 49% held the phone in one hand, 36% cradled it, 15% used two hands, among 780 people using the screen ([Hoober 2013](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)). Older, smaller phones.
- Barns are very loud at feeding time ([Alberta](https://www1.agric.gov.ab.ca/$Department/deptdocs.nsf/all/aet643)). Sound alone cannot carry an answer.

## 7. What we should take, and what does not transfer

### Take

| # | Take | Evidence | What it answers |
|---|---|---|---|
| 1 | List only the pens that have work, each with its own count. Never write a range | VAS "Pen 1, 5, 7, 8" | "Fix A02, Feed 19 to 22" breaks when pens jump |
| 2 | Job outside, pen inside, animal last | VAS, Porcitec | One room, many jobs |
| 3 | Three separate states: done, waiting for next step, finished round | VAS done and process; hospital next dose; OPERA finish | "Bred today", missing finish |
| 4 | Recording creates the next step by itself, and shows it as inactive | Hospital follow-up check; Cloudfarms repeat doses. PigVision shows the cost of not doing it | Second breeding; pigs with nothing due |
| 5 | Only a saved record moves the animal on. Opening a form does not | Cloudfarms: data closes the task. VAS: save and done are apart | "Start breeding" must still be there |
| 6 | An explicit finish for the walk. It shows what is left and can be undone | OPERA, VAS, aviation | A room walked many times a day |
| 7 | Job progress is a sum the app works out, from all rooms | VAS total and parts; hospital lists close together | A batch in several rooms |
| 8 | Exceptions, then settle the rest in one act | Phase | 50 pigs, 2 in heat |
| 9 | A skip must settle something and say why. Otherwise leave it out; undone work stays on the list anyway | Phase "Not today" with a reason; hospital "Not given" settles a late dose. OPERA and VAS have a plain skip, but it still moves the item on | "Not yet" had no purpose |
| 10 | After saving, go to the next one still to do | Phase, OPERA | Fewer taps while walking |
| 11 | A row shows what **differs** between rows | PigVision "Weaned 6 days ago". PigKnows shows the opposite | "Heat due today" on every pig |
| 12 | Search and scan together, on the list. The reply says needed, not needed, or wrong pen | VAS, PigVision | Scan was lost |
| 13 | One fact on a tile, two or three on a row, the rest in the card below | VAS grid and bottom card; cut-off numbers | Crowding |
| 14 | Two levels of attention: act now, or look when you pass | Nedap | Treat and watch are not the same |
| 15 | Set sizes first: the acted-on fact at 16–20 px; main targets at 58 px or more, 88 px where used walking. This is above our approved floors, so the owner decides | Section 6 | Drawing before measuring |
| 16 | A word with every icon | Section 6.6 | |
| 17 | Repairs stay open until fixed, across days and walks | PenPilot, Penrider app | Repairs are not part of a finish |

### Does not transfer

| Leave | Why |
|---|---|
| One animal at a time down a fixed line | Suits cows held in a row at the feed rail (REASONED). Loose sows do not stand in order. In stalls it may work |
| A fixed order the app forces | Warehouses can do this. A stockperson goes first to the sow in trouble |
| Ticking every item | Right for aircraft. With hundreds of healthy pigs, ticks become a habit and stop meaning anything (REASONED) |
| Blocking the close while something is open | Same. Pigs move, die, or cannot be found. Show what is left; let them finish |
| Minute-exact overdue | Hospital windows are 30 minutes to 2 hours. Most pig work is judged by half day or day. Second dose timing is the exception and needs a farmer |
| Red for every late task | The hospital does this. Our owner has ruled: a late task is amber; red is only for an overdue animal, a death or danger (`ux/design-system/README.md:31-43`). The same rule says waiting has no colour, which fits the hospital's inactive next dose |
| Sound or voice as the main answer | Too loud at feeding. Fine as an extra |
| Workers building their own filters | PigVision depends on it. It fails exactly at the second dose |
| Room states such as clean or dirty | A hotel room is one job. A barn room holds many jobs in different states |
| A start button and timer | OPERA times its staff. Nobody asked for this, and it adds a tap |
| Merging lists by hand | VAS makes the worker choose. We already know what is due in the room |
| Four-across number grids | They cut off numbers at normal text size |

## 8. Unknown: needs a farmer

1. Which gloves are worn, and do our phones react to them?
2. Is the phone in the hand, or in a pocket and taken out per pig?
3. Do sows have tags that a reader or camera can read? What share is lost or dirty?
4. How many times is each room walked per day, and by whom? Is it one person or two?
5. When a batch heat check covers three rooms, does one person do all, or do they split?
6. If nothing is wrong in a room, does anyone need proof that it was walked?
7. How many hours between the first and second dose, and when is it too late?
8. For each job, how late is "late"? Half a day, a day, or by the week?
9. When a heat check ends, do they think "the rest are not in heat", or "the rest were not checked"?
10. Which one fact does she read first at a pen: the number, the days, or the last event?
11. How dark are the rooms on real farms?
12. Do workers read the app in their first language?

## 9. Pages that refused me

Not used for any claim: MetaFarms user guide (PDF), several NASA and PubMed pages, Pig Progress on light, one farrowing noise study, the UserTesting original on icons, and the Michigan State daily observation procedure. The last one is worth asking a farmer or vet for, since it describes a daily barn round.
