# Pen drawer: start here

A farm worker taps a pen on the room map, and a drawer opens for that pen. At its top stands the **header**: a white card that says what this sow needs from one production task. This folder holds everything about the design of that drawer: what is required, what the owner has decided, what was tried, and the source of the drawings.

State of 27 December 2026. Unfinished work: it stays on its branch, with no pull request, until the owner agrees on the canvas.

## Where it stands

- **Step 11, "Apple's guide", is on the canvas and waits for the owner's answer.** The question put to them: keep this look for all the headers, or does it still look cheap?
- It has nine headers (eight tasks, Farrowing has two) in 38 states, and the drawer around them. The facts are the same as in Step 10. The owner said nothing against the content of Step 10, but of its finish: "really scuffed", "it just looks cheap".
- Nothing of it is in the live prototype, the atlas or a feature file.

![The newest headers below the ones before](pictures/step11-headers-a.png)

## Two ways to use this folder

**To carry on with this design**, read in this order:

1. This page.
2. [RULINGS.md](RULINGS.md): what the owner has decided. It wins over any reviewer's advice.
3. [history/README.md](history/README.md): the eleven steps, what the owner said to each, and what we learned. It is short, and it saves you from proposing something that was refused.
4. The canvas, page "Step 11, Apple's guide" (link below).
5. The comment at the top of [design/h/set.cjs](design/h/set.cjs): the six rules of the present look.
6. [REQUIREMENTS.md](REQUIREMENTS.md), when you draw a state: all 92 states with sample facts.

**To get an independent design**, give the other session only [REQUIREMENTS.md](REQUIREMENTS.md) and nothing else from this folder. It says nothing about looks, on purpose. The same text is a Claude Doc (link below).

## Links

The artifacts are private to the owner's claude.ai account. They open on any computer that is signed in with it.

| What | Where |
|---|---|
| Canvas "Pen drawer, step by step", one page per step | https://claude.ai/artifact/SrJ2gPR24fwZ2JGpBrPDRe (slug `d15667db-7b83-4f6b-b236-776cc3cdf945`) |
| Requirements as a Claude Doc | https://claude.ai/artifact/QzZzieedMcG7YAfXRNRKpt |
| "Sentri working notes": how the owner works, all older rulings | slug `5691b61b-ac18-4215-b6ed-7be1275ec836`, index in `memory/MEMORY.md` |
| Figma file of 25 December, no longer the place to work | https://www.figma.com/design/WCN8NrRSigze2PJw3Odo2Y |

## What is in the folder

| Path | What it is |
|---|---|
| `REQUIREMENTS.md` | Built from `requirements/part-1.md`, `design/info/states.cjs` and `requirements/part-3.md` with `node requirements/build.cjs`. Change the sources, never the result. The Claude Doc is a copy that is edited by hand, so change both. |
| `RULINGS.md` | The owner's decisions about this drawer. |
| `history/` | The steps and what came of them; the old briefs for helper agents. |
| `design/h/set.cjs` | **The present headers**, all 38 states. |
| `design/h/drawer.cjs` | **The present drawer** around the header. |
| `design/info/states.cjs` | **The source of the states**: 92 states, 35 of them waiting, with sample facts. |
| `design/info/INFO.md` | Why a fact leads in a moment, and what blind readers misread. |
| `design/parts.cjs` | Colours, icons, the map above the drawer. |
| `design/canvas.cjs`, `design/step*.cjs` | Build the canvas. `step11.cjs` is the newest page. |
| `design/w/` | Step 10. `design/real/` is Step 9, `design/explore/` Step 8, `design/sub/` Steps 4 and 5. The canvas still shows them, so they stay. |
| `tools/` | Pictures, before and after, blind pairs, the list of files to send. |
| `pictures/` | The headers of Step 10 and Step 11 as pictures. |

## Work on it

You need Node and Playwright (`npm install` and `npx playwright install chromium` in the repository, or `SENTRI_PLAYWRIGHT` set to an installed package), and a network connection for the typeface. The before and after pictures also need Python 3 with Pillow. From this folder:

```
node tools/round.cjs <empty folder outside the repository>
```

It measures all cards (it must say `0 faults`), builds the canvas and takes the pictures, in about 20 seconds. **Look at the pictures**: most faults the owner named were never found by a measurement.

To change a card, edit `design/h/set.cjs`. For a new round, copy `design/h` to a new letter, write `design/step12.cjs` after the model of `step11.cjs` with the present phones as "Before", and add it to the list in `design/canvas.cjs`. The last page in that list is the one the canvas opens with.

**Put it on the canvas.** Get the live version, and compare the live files with your last build, because the owner may have changed something there. Then send only what is new or changed: `python3 tools/newfiles.py <old>/project <new>/project list.json` writes that list. Send it as a patch on the live version (`project/canvas.json` and the `project/*.dc.html` files). Leave `project/ds/sentri/tokens.json` alone; the canvas made it by itself.

## What is next

1. The owner's answer to Step 11. If it still looks cheap, ask which card troubles them most and work on that one.
2. The 54 states that Step 11 does not show, in the same language:
   - **Heat:** first day of the check; both rounds of the day finished; signs just recorded; signs last time; never in heat, waiting for the next one\*; next heat possible\*; no date.
   - **Breeding:** did not stand for the 1st mating\*; 2nd mating may be done already\*; semen used up; three matings; no longer stands\*; 2nd mating never recorded\*; all matings done.
   - **Return:** her days are close; first day; both rounds finished; signs just recorded; signs last time; did not come back; came back into heat.
   - **Pregnancy:** signs of heat in her return days; unclear just recorded; second look due; pregnant; not pregnant.
   - **Farrowing, before:** may start any day; one day past; injected; overdue and injected\*.
   - **Farrowing, running:** litter found in the morning; oxytocin did not help\*; perhaps the last one; left open overnight; first ones born dead; finished.
   - **Sow check:** check tomorrow; check tomorrow after a hard birth; piglets lost; no living piglets; late; something is wrong\*; second look\*.
   - **Piglet processing:** two done and three open tomorrow; one job left; tagging begun; two weak piglets left out; piglets moved in; all done.
   - **Weaning:** three are younger; sow still to check\*; three stay\*; piglets still in the pen\*; all out.

   \* a proposal: no rule for this moment is settled yet.
3. The rest of the drawer, one thing at a time: two production tasks at once, three or four daily tasks (that list scrolls), the entrance for the AI note, the way to the sow's own page (`3538 >`).
4. Then carry the agreed design into the prototype, the atlas and the features, as [the design workflow](../../docs/design-workflow/README.md#canvas-first) says.

## Known weak points of Step 11

- The last corrections were never judged by fresh eyes. The version before them was: three AI judges, unlabelled pairs, seven screens; all three found it better made than Step 10 on every screen and never slower to understand. **No real worker has seen any of it.**
- Keys are drawn 44 high, Apple's smallest size. The requirements ask for 48 to touch, so a key needs an invisible edge or more height.
- Dark green marks today. The repository's own rule says "Green means approved or done only". The owner allowed black-green in this drawer, but was never asked about this difference.
- A dose that is late has a gray "Give", while its yellow tag is the loudest thing on the screen. Two judges stumbled over it.
- A card with nothing to do is as bright as one with work.
- Not drawn: a pressed key, Chinese words, long numbers and names, phones narrower than 390.

## Questions only the owner can answer

- Is the task after mating called "Return"? Every new reader asked "return where?". Proposal: "Return to heat".
- Piglet processing: days as columns, or a list with the last day? Both are on the canvas, page Step 10.
- What should a worker do at a sow that is overdue?
- What the key says before the first piglet. "Start" and "Count" were misread; now "First piglet".

More of them stand in section 10 of [REQUIREMENTS.md](REQUIREMENTS.md).

## Other Sentri work, and where it lives

| Work | Branch | Start with |
|---|---|---|
| The room walk around this drawer: map, tasks, finish; five rounds, not approved | this branch | [`wip/room-next/README.md`](../room-next/README.md) |
| Room round 6, components of the room | `claude/room-walk` | `wip/room/HANDOFF.md` |
| Edit layout in the console | `claude/edit-layout-flow` | `wip/edit-layout/HANDOFF.md` |
| Home on the phone | `codex/mobile-home-progress` | `wip/home-progress/README.md` |
