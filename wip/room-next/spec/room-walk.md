# Room walk: spec proposal

22 December 2026. **Proposal, not approved.** It describes what `out/dev.html` does, so that it can be accepted, changed or refused line by line. Nothing under `features/` has been changed. Lines marked **(owner)** repeat a ruling of the owner. Lines marked **(assumed)** are ours and wait for a yes or no.

## Problem

A worker goes through a room twice a day. In the same walk they do the production tasks of the day (heat, breeding, return, pregnancy, vaccination, farrowing, piglets) and everything small that has piled up: doses, repairs, feed changes, conditions to watch, notes. Today these are written down as separate features. In the barn they meet on one sow. The room screen has to say where the worker is, what is due here, and what the next tap does.

## Who

- A barn worker, gloved, one hand free, often looking at the sow and not at the phone.
- A second worker in the same room at the same time.
- The person who comes in the afternoon and was not there in the morning.

## Anchor

The **place**. A map of the room with its pens in walking order. A card at the bottom belongs to the place that is open. Selecting a task or a kind of work changes what the map highlights. It never moves the map and never hides a pig **(owner)**.

## The five levels

| Level | What is open | The card says | The way up |
|---|---|---|---|
| Home | the farm | rooms with what is left, late first | – |
| Room | nothing | the work: "1 task late", two tasks by name, "3 more tasks", the daily work, Finish | ‹ |
| Task or kind of work | one task over the whole room | what it is about ("19 expected today", "4 now, 4 by 08:20", "38 to vaccinate"), whom to see first, then one row for each lane with where its work is ("C31 to C50, 20 pigs"), Finish for a round | ✕ |
| Pen | a group pen | what it holds, its own faults, which pigs are due | ✕ |
| Pig or stall | one animal | the action once, as the headline, and its answers | ✕ |

✕ goes one level up. The key at the top left goes to Home.

## The card

Every card has the same parts in the same order, so that no key moves between two pigs **(owner, list part 11)**:

1. **Headline.** In the walk: what she is ("Bred 28 days"). In a task: what to do ("Check heat"), and under it what is special about her ("Expected tomorrow").
2. **A note,** in words, because it can change what the worker does.
3. **One line of tags,** each by its name ("Lame · day 2", "Amoxicillin 10 mL"). It slides sideways. Order: doses, what to watch, repairs, feed, questions, notes. What is done stands last, and what she has just closed stays where it was until she leaves. A tag stands whole or not at all. If they do not fit, a fixed key says "2 more" and opens all of them.
4. **The answers,** or a grey line with what comes next for her. The main answer is on the left. The grey line is not a key.
5. **The walk keys.** Right goes on, left goes back, each names the next pen.

## The map

- A pen is white when something is due, flat when nothing is due now, green or amber filled when it has been answered.
- Amber edge means late. Amber fill means that somebody has to come back. Amber words without an edge mean "look at her first": signs in the last round, or two days and more overdue. No other thing is amber, and the same pig has the same colour on the map, in the list, on the card and in Finish.
- Every pig has a line under her number, in every view **(owner)**. In the walk it says what she is ("Bred 28 d"). In a task it says her own expectation ("Expected tomorrow", "3 d overdue"), also when most others say the same. Signs of heat are said in the walk too ("Signs yesterday"), because the next person has to look at her.
- A sow two days or more overdue is always amber, however many there are **(assumed)**.
- A stall is never marked as looked at **(owner)**. Only a result shows. A green tick says that a job was done there today and nothing else is open. If something is still open, the pen shows the small sign of what was recorded instead, so that a tick never means "go past" by mistake.
- A dark sign is work for the hands, a light sign is something to watch, a thin green sign is a production task.
- A black key on the aisle counts what waits outside the screen. If it is one place, the key names it. It moves away from a colleague.
- With one kind of work open, only that work is white or amber.
- The map stands still when a task or a kind of work is opened and closed. The card takes or gives the space inside itself.
- A feed change concerns a whole stretch of a lane. When it is late, a thin amber line runs beside the stalls that change, and breaks at every sow who keeps her feed **(assumed)**.
- A stall is 64 px high, 52 px on the smallest phone. Two group pens stand further apart than two stalls **(owner)**.
- A group pen is entered. Stalls and loose pigs have two tabs **(owner)**. Every pig in it shows her own stage **(owner)**.
- No word on the map is cut. If a line is too long it loses its last part or uses the short word, never the late part.
- The whole room as a plan is a second view for finding the way. It is true to scale. A thin line joins the stalls that wait for the same work, with its sign once. The stall or the pen that was open has a dark ring and keeps its name and signs, the card says "You are here", and ✕ leads back into it. The keys for tasks and kinds of work only colour the plan, a second tap takes the colour away. If the plan is longer than the screen, a flat black bar at its edge counts what waits above or below, together with what lies under the bar. Two fingers together open it, two fingers apart go closer. The page itself never grows.

## The walk

- It passes every pig and every pen in order, also those with nothing to do **(owner)**. It goes aisle by aisle from the place where the worker starts.
- Looking somebody up, scanning, or opening another pen does not end the walk. A tap on the map is a look and does not count as walked, unless it is the very next place **(assumed)**. So no pen between two taps is ever passed by mistake. An answer or a step with the keys moves the place. A step back to a place she has seen does not. A pen with stalls is walked when the worker came to the last pig in it that is asked for, or went on to the next pen **(assumed)**. "Go on at A03" leads back to the next place that is still open.
- The walk ends. No place comes twice. At the last place of a check the card says "Last one", and when all lanes are walked the card of the check says so and Finish becomes the large key.
- After each step the pig in hand and the next two places are in sight. The same holds when a group pen is closed. The pen she comes from keeps a thin ring until the next tap.
- Inside a pen, the keys go on from the stall that was open last, also after ✕.
- Scanning a pig that stands in the wrong place asks about both pigs.
- A pig without a pen waits at the near door of her room, with her doses. Piglets without a sow stay in the crate. Nothing alive leaves every list.

## Records

- A record is saved with the tap. There is no Submit.
- Undo is on the card for as long as the round lasts. After that it is on her record, for her newest record, for two days **(assumed)**. It takes back one pig, also when a whole pen was answered together.
- A record can be typed later. A mating that is more than half a day late asks when it was **(assumed)**.
- A job is not done until the phone knows what has changed: which sow got the piglets, which stall has the broken drinker, which pigs were left out.
- Signs are looked at again in the next round. They do not close the sow for the day.
- First the action, then the pigs **(owner)**. The walk has no key to select pigs. Record offers "this pig", "this pen", or several. While she picks, a pen with numbered pigs opens, a pen without numbers is taken as a whole, and the form asks how many. The card lists who is picked, each can be taken off, and the card itself goes on.
- A form never answers for her **(assumed)**. A number starts as a grey guess with "Tap if right". It cannot be saved before she has touched it. An answer that is no longer on the screen, because another answer has changed the form, is not kept.
- Record comes up in the place of the card, at most half a screen high. A form may be higher, but the pig it is about stays in sight above it. The map above has no shade **(owner)**. If it would cover the pig in hand, the map moves up just as far as needed and comes back when Record closes.
- Something that keeps pigs from water, feed, air or warmth (drinker, feeder, fan, lamp) is amber from the next day **(assumed)**. Other repairs stay quiet.
- Work that nobody did gets loud. A check that was not walked for a day says "last done Mon", in the room and on Home **(assumed)**.

## Some of a pen

A group inside a pen is a thing of its own: how many pigs, which paint, which age, which doses are given.

- **Doses.** "2 pigs, blue" keep their course until each has had its number of doses. A missed dose is named and given at the end. While the course runs, Dead, Move and Cull ask which pigs.
- **Vaccination.** A pen with two groups asks for the one that is due ("Vaccinate 5 of 31"). "Not all" asks how many and why. "Vaccine is empty" also makes a request for the room. The next morning the pen says "Vaccinated yesterday".
- **A tag nobody can read.** The pig is painted and treated. The phone knows pen, number and paint.
- **Counting** asks which pen. A right number makes no work. A pig too few makes one question, answered with "Found" or "25 is right".
- **Feed not changed everywhere:** the pens that are left carry the sign until they are done.

## Birth

- Two facts: the last piglet, and the last time somebody looked. The map, the list and the card count from the last piglet.
- Amber after 45 minutes without a piglet. "Looked" stops the amber for 45 minutes and nothing else **(assumed)**.
- "+1 born", "+1 dead" and "Finished" never change place.
- "Finished" more than three hours after the last piglet asks when it was. The last piglet is the first choice, another day can be given **(assumed)**. A piglet found more than six hours after the last one changes the number, not the time of the birth **(assumed)**.
- A litter from the night is typed once: when, born alive, born dead.

## Semen

- A batch has a number of doses and a last day. Both count down. A used-up or old batch cannot be chosen in the list. The card then offers the dose that was used last in this room today. A tube that is scanned always counts, also when the stock says none is left: the worker holds it in the hand **(assumed)**. If it is out of date the form says so, and it can still be saved.
- "Bring" names only doses that are there and in date. If some are missing it says for how many pigs.

## Finish

There are three ends, and they have different names **(owner)**:

| End | Key | What it does |
|---|---|---|
| A round (morning heat check) | Finish morning heat check | saves "no heat seen" for sows without a mark. If the walk is not at its end it says where it stopped and offers "Go on at A03". It never counts stalls that nobody opened **(owner)**, and it does not stop the worker **(assumed)** |
| The visit to a room | Finish Service 1 | says what stays open for the next person. Closes nothing |
| The whole check of a batch | End heat check, in the overview behind the headline | nobody checks these sows for heat again, in no view. Sows weaned later start their own check, and a sow who shows signs, before or after the end, stays in the check. The question before the end names her **(assumed)**. The ones that were not in heat stay in sight as a list until somebody decides. It asks once. The task then says "Ended Tue 07:10" and can be opened again |

Finish lists what is late first, then what is due, and says of each kind how much is open: "2 late doses", not "2 late things" when it is one kind.

The overview shows the days of the batch as bars: how many came in heat on each day, how many are expected, and how many are overdue. A task that was opened from Home ends at Home **(owner)**.

Leaving without Finish keeps the round open. Home, the room and the afternoon round say "morning not finished".

## A sow who moves

- Her open work goes with her. The new room answers for her from the day after she came **(assumed)**, so a room is never late with a sow who arrived this morning.

## Two people

- A colleague is a letter on the aisle and in the lists, with the time when it is older than a few minutes.
- Her card says who has looked at her in this round, and when. The stall does not **(owner)**.
- While somebody is still checking, the main key is "Leave, Tom goes on". One person can finish for both **(assumed)**.
- Nobody deletes a colleague's record. It can be marked as wrong. Both lines stay in the history of the sow.
- Two matings of one sow by two people within four hours are one mating with two doses **(assumed)**.

## No signal

- Everything can be recorded. The key at the top counts what waits.
- When the signal is back, records that say the same are joined. "In heat" is never taken back by "signs".
- A real clash waits behind the key at the top, in amber, until somebody decides. The earlier record counts until then **(assumed)**.

## Not in this proposal

- The console, and where the farm sets its day numbers.
- Ending a task in all rooms of a batch at once.
- Withdrawal days, invoices, stock of medicine and vaccine.
- Pens with an electronic feeding station: a list of sows that did not eat, and a way to find them.
