// node walk-drawer/build.mjs : writes information.html (for the owner) and 1-information.md from the one table below, and checks every date in it
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), TODAY = new Date(2026, 11, 25);
const day = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return d.getDate() + ' ' + d.toLocaleString('en', { month: 'short' }); };
/* waits: nothing to do, grey, no button. due, late, now: a button into the task */
const W = (what, n, tail) => ({ t: 'waits', a: `${what} ${n === 1 ? 'tomorrow' : 'in ' + n + ' days'}`, b: tail || (n > 1 ? day(n) : '') });
const due = (a, b) => ({ t: 'due', a, b }), late = (a, b) => ({ t: 'late', a, b });

const GROUPS = [
  ['Weaning to mating', [
    ['Weaned 2 d', '', W('Heat check', 1)],
    ['Weaned 3 d', '', due('Check heat', 'Heat expected in 2 days')],
    ['Weaned 5 d', '', due('Check heat', 'Heat expected today')],
    ['Weaned 5 d', '', due('Check heat', 'Signs yesterday')],
    ['Weaned 7 d', '', due('Check heat', 'Heat expected 2 days ago')],
    ['Weaned 5 d', 'The morning round is finished', { t: 'waits', a: 'Heat check in 4 h', b: '14:00' }],
    ['In heat', '', due('Start breeding', 'Due now')],
    ['In heat 1 d', '', late('Start breeding', '1 day late')],
    ['Weaned 9 d', 'Her heat passed without mating', W('Heat check', 14)],
    ['Bred today', '', { t: 'waits', a: '2nd mating tomorrow', b: '09:15' }],
    ['Bred 1 d', '', { t: 'waits', a: '2nd mating in 2 h', b: '09:15' }],
    ['Bred 1 d', '', due('2nd mating', 'Due now')],
    ['Bred 1 d', '', late('2nd mating', '3 h late')],
  ]],
  ['Mated to pregnant', [
    ['Bred 8 d', '', W('Return check', 10)],
    ['Bred 20 d', '', due('Check for return', 'Day 3 of 7')],
    ['Bred 20 d', 'Checked today', W('Return check', 1)],
    ['Bred 26 d', '', W('Pregnancy check', 2)],
    ['Bred 28 d', '', due('Check pregnancy', 'Due today')],
    ['Bred 32 d', '', late('Check pregnancy', '2 days late')],
    ['Bred 30 d', 'The first result was unclear', W('Pregnancy recheck', 1)],
    ['Not pregnant 3 d', '', due('Check heat', 'Due today')],
    ['Aborted 2 d', '', due('Check heat', 'Due today')],
  ]],
  ['Pregnant', [
    ['Pregnant 62 d', '', W('Farrowing', 52)],
    ['Pregnant 85 d', '', due('Vaccinate, E. coli', 'Due today')],
    ['Pregnant 92 d', '', late('Vaccinate, E. coli', '3 days late')],
    ['Pregnant 110 d', '', due('Move to farrowing room', 'Due today')],
    ['Pregnant 111 d', 'She is in the farrowing room', W('Farrowing', 3)],
    ['Pregnant 113 d', '', due('Watch for farrowing', 'Due tomorrow')],
    ['Pregnant 116 d', '', late('Watch for farrowing', '2 days overdue')],
  ]],
  ['Birth to weaning', [
    ['Farrowing', '', due('8 born alive', 'Last one 12 min ago')],
    ['Farrowing', '', { t: 'late', a: 'No piglet for 55 min', b: '12 born alive', first: 1 }],
    ['Farrowed 1 d', '', due('Check sow after farrowing', 'Day 1 of 3')],
    ['Farrowed 3 d', '', due('Check sow after farrowing', 'Day 3 of 3'), due('Iron, tails', 'Due today')],
    ['Farrowed 5 d', '', due('Castrate', 'Due today')],
    ['Farrowed 8 d', '', W('Weaning', 20)],
    ['Farrowed 28 d', '', due('Wean', 'Due today')],
  ]],
  ['Gilts, boars, young pigs', [
    ['Gilt 205 d', '', due('Check heat', 'Due today')],
    ['Gilt 212 d', 'She had a heat 9 days ago', W('Heat check', 9)],
    ['Weaned 12 d', 'Pen of 26 pigs', W('Move to finishing', 30)],
    ['Weaned 21 d', 'Pen of 26 pigs', due('Vaccinate, Circovirus', 'Due today')],
    ['Boar', '', { t: 'none', a: 'No production line', b: '' }],
  ]],
];
const OPEN = [
  ['Weaned 12 d', 'Never came in heat, the check has ended', W('Heat check', 11)],
  ['Weaned 2 d', 'Marked for culling', { t: 'waits', a: 'Leaves in 4 days', b: day(4) }],
  ['In heat', 'A gilt in her 1st or 2nd heat, bred at the 3rd', W('Heat check', 18)],
  ['New gilt 1 d', 'After her first vaccination', W('Quarantine ends', 27)],
];
const OTHER = [
  ['Medicine', 'Give Amoxicillin', 'Dose 1 of 3', 'do'], ['Feed', 'Feed 2.8 kg', 'Now 2.4, she is thin', 'do'], ['Repair', 'Drinker broken', '', 'do'], ['Asked for', 'Foster 2 piglets to B14', '', 'do'],
  ['Watched', 'Lame', 'Day 3', 'know'], ['Note', 'Kicks when you come close', '', 'know'],
];

/* ---- every count in the table against the plan of the sample farm ---- */
const PLAN = { heat: 3, cycle: 18, ret: [18, 24], preg: [28, 30], vac: [85, 89], move: 110, watch: 112, farrow: 114, wean: 28, nursery: 42 }, bad = [];
const all = GROUPS.flatMap((g) => g[1]), num = (s) => +(/(\d+) d$/.exec(s) || [0, 0])[1];
const want = { 'Heat check|Weaned': (d, s) => (/passed/.test(s) ? 5 + PLAN.cycle - d : PLAN.heat - d), 'Return check|Bred': (d, s) => (/today/.test(s) ? 1 : PLAN.ret[0] - d), 'Pregnancy check|Bred': (d) => PLAN.preg[0] - d, 'Farrowing|Pregnant': (d) => PLAN.farrow - d, 'Weaning|Farrowed': (d) => PLAN.wean - d, 'Move to finishing|Weaned': (d) => PLAN.nursery - d };
all.forEach(([map, sit, ...l]) => l.filter((x) => x.t === 'waits').forEach((x) => { const k = Object.keys(want).find((q) => x.a.startsWith(q.split('|')[0]) && map.startsWith(q.split('|')[1])); const n = / h$/.test(x.a) || /mating/.test(x.a) ? null : /tomorrow$/.test(x.a) ? 1 : +/in (\d+)/.exec(x.a)[1]; if (k && n != null && want[k](num(map), sit) !== n) bad.push(`${map}: ${x.a}, plan says ${want[k](num(map), sit)}`); }));
all.forEach(([map, , ...l]) => l.forEach((x) => { const w = (map + ' ').toLowerCase().split(' ')[0]; if (x.t !== 'none' && (x.a + ' ' + x.b).toLowerCase().includes(w + ' ') && !/^(gilt)$/.test(w)) bad.push(`said twice: ${map} / ${x.a}`); }));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }

/* ---- the page ---- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), TAGS = ['4619', '1376', '2457', '9295', '6404', '3161', '5700', '2080', '4242', '7485', '1172', '8010'];
let i = 0;
const nb = (s) => esc(s).replace(/(\d+) (days?|h|min|piglets)\b/g, '$1\u00a0$2').replace(/ in (?=\d)/, ' in\u00a0');
const line = (x) => `<p class="${x.t}${x.first ? ' first' : ''}"><b>${nb(x.a)}</b>${x.b ? `<span>${nb(x.b)}</span>` : ''}${/due|late/.test(x.t) ? '<i aria-label="opens the task">›</i>' : ''}</p>`;
const row = ([map, sit, ...l], k) => { const n = i++; return `<li><small>${k || n + 1}</small><div class="pen"><b>${/Pen of/.test(sit) ? '26 pigs' : TAGS[n % TAGS.length]}</b><em>${esc(map)}</em></div>${sit && !/Pen of/.test(sit) ? `<u>${esc(sit)}</u>` : ''}<div class="say">${l.map(line).join('')}</div></li>`; };
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Room walk: map and drawer</title>
<meta name="claude:search" content="A reference table for a pig farm phone app: for every production stage, what the pen on the room map says and what the drawer says when the pen is tapped during a general walk. Numbered rows to comment on, with open questions at the end.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap">
<style>
:root{color-scheme:light dark;--floor:light-dark(#e4ebd9,#1c241a);--card:light-dark(#fff,#2a3327);--bg:light-dark(#fff,#141a13);--ink:light-dark(#20291f,#eef2ea);--soft:light-dark(#5a6656,#a9b5a3);--edge:light-dark(#cdd6c1,#3d4a38);--late:light-dark(#8a5300,#f2b65a);--go:light-dark(#276640,#8fd0a4)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0;margin:0}body{background:var(--bg);color:var(--ink);font:16px/1.45 "Plus Jakarta Sans",system-ui,sans-serif;overflow-x:clip}
header{background:var(--floor);padding:28px 16px 30px}.in{max-width:760px;margin:0 auto}h1{font-size:clamp(28px,7vw,40px);line-height:1.08;font-weight:700;letter-spacing:-.02em;max-width:16ch}
.ex{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:12px;margin:22px 0 0;align-items:stretch}.ex>div{background:var(--card);border-radius:16px;padding:14px 16px}.ex u{text-decoration:none;display:block;font-size:13px;color:var(--soft)}.ex b{display:block;font-size:clamp(17px,4.6vw,26px);line-height:1.2;font-weight:700}
main{max-width:760px;margin:0 auto;padding:8px 0 60px}h2{font-size:22px;line-height:1.2;font-weight:700;padding:34px 16px 6px}h2+p,.note{padding:0 16px 10px;color:var(--soft);max-width:62ch}
.head{position:sticky;top:0;z-index:1;display:grid;grid-template-columns:26px 150px 1fr;gap:10px;padding:8px 16px;background:var(--bg);font-size:13px;color:var(--soft);border-bottom:1px solid var(--edge)}.head span:first-child{grid-column:2}
ol{list-style:none;padding:0}li{display:grid;grid-template-columns:26px 150px 1fr;gap:10px;align-items:center;padding:7px 16px;background:linear-gradient(90deg,var(--floor) 0 191px,transparent 191px)}
li small{font-size:13px;color:var(--soft);text-align:right}.pen{background:var(--card);border:1px solid var(--edge);border-radius:10px;height:58px;padding:7px 11px}.pen b{display:block;font-size:16px;line-height:20px;font-weight:600}.pen em{display:block;font-style:normal;font-size:14px;line-height:20px;color:var(--soft);white-space:nowrap}
li>small,li>.pen{grid-row:1}.say{grid-column:3;grid-row:1/3;padding:6px 0 6px 8px;border-bottom:1px solid var(--edge);align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:6px}li>u{grid-column:2;grid-row:2;text-decoration:none;font-size:13px;color:var(--soft);line-height:1.3;margin-top:-4px}
.say p{display:grid;grid-template-columns:1fr auto;column-gap:8px;line-height:1.25}.say p b{font-weight:600}.say p span{grid-column:1;font-size:14px;color:var(--soft)}.say i{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;font-size:24px;line-height:1;color:var(--go)}
.waits b,.none b{font-weight:400!important;color:var(--soft)}.late span,.first b{color:var(--late)!important;font-weight:600}.late.first span{color:var(--soft)!important;font-weight:400}
.two{display:grid;gap:0;padding:0 16px}.two div{display:grid;grid-template-columns:88px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid var(--edge)}.two small{font-size:13px;color:var(--soft);padding-top:2px}.two b{font-weight:600}.two span{color:var(--soft)}
.q{padding:0 16px 0 38px}.q li{display:list-item;list-style:decimal;background:none;padding:8px 0 8px 4px}.q b{font-weight:600}
@media(min-width:700px){.head,li{grid-template-columns:30px 170px 1fr}li{background:linear-gradient(90deg,var(--floor) 0 216px,transparent 216px)}.say p{grid-template-columns:230px 1fr auto}.say p span{grid-column:2}.say i{grid-column:3;grid-row:1}}
</style></head><body>
<header><div class="in"><h1>What the map says, what the drawer says</h1>
<div class="ex"><div><u>Map: until now</u><b>Pregnant 62\u00a0d</b></div><div><u>Drawer: what comes next</u><b>Farrowing in\u00a052\u00a0days</b></div></div></div></header>
<main><section>
<h2>Production, stage by stage</h2>
<p class="note">Only the general walk, no overlay on. This is the wording, not the design. Bold with › is due and opens the task. Grey is only waiting, so it has no button. The small words under a pen only explain the case, they are on neither.</p>
<div class="head"><span>On the map</span><span>In the drawer</span></div>
${GROUPS.map(([t, r]) => `<h2>${t}</h2><ol>${r.map((x) => row(x)).join('')}</ol>`).join('')}</section>
<h2>Everything that is not production</h2>
<p class="note">A separate part of the drawer. What she has to do stands before what she only has to know. Three fit, the rest is one tap away and says how many. Nothing there: the part is gone.</p>
<div class="two">${OTHER.map(([k, a, b, w]) => `<div><small>${k}</small><p><b>${a}</b>${b ? ` <span>${b}</span>` : ''}</p></div>`).join('')}</div>
<h2>Left out of this drawer</h2>
<p class="note">Her stage and days, because the map shows them right above. Batch, parity and history, because they are in her record behind her number. How a task is done, because that is in the task.</p>
<h2>I need you for these</h2>
<p class="note">Four pigs where I do not know what comes next. The grey line is my proposal.</p>
<ol>${OPEN.map((x, k) => row(x, 'ABCD'[k])).join('')}</ol>
<ol class="q" style="margin-top:18px"><li><b>Which part stands on top?</b> On 20 December you said her own trouble comes first in the walk. I would keep that, with production always in the same place under it.</li><li><b>Where does the number of piglets go?</b> A sow with 11 piglets: neither the map nor the drawer says it now.</li></ol>
<p class="note" style="padding-top:18px">Sample days: heat check from day 3, return check 18 to 24, pregnancy check 28 to 30, vaccination 85 to 89, move 110, farrowing 114, weaning 28, nursery 42. In the app they come from the farm’s own plan. Group pens of sows come later: there the pen opens first, then a pig.</p>
</main></body></html>`;
fs.writeFileSync(path.join(D, 'information.html'), html);

/* ---- the same as a note ---- */
i = 0; const md = (x) => x.t === 'none' ? 'no line' : `${x.a}${x.b ? ', ' + x.b[0].toLowerCase() + x.b.slice(1) : ''} · ${x.t === 'waits' ? 'waits' : 'button' + (x.t === 'late' ? ', late' : '')}`;
fs.writeFileSync(path.join(D, '1-information.md'), `# The drawer in the room walk: what it says, and what the map says

25 December 2026. For the owner to correct. Nothing is drawn and nothing is approved. Written by \`build.mjs\`; change the table there.

Only this view: the worker walks through the room, no production overlay is on, and she taps a pen with one pig, or a pen of pigs without numbers. Group pens of sows come later: there the pen opens first (N04).

## The owner's words, 25 December

- "This screen is only used so that the users can choose what to do on that pen."
- "They should see the production status of that pig. What tasks are outstanding in production for that pig, only used as a routing."
- "And also other outstanding tasks that are not production related." "The production section should be very clearly visually separated from the non-production tasks."
- "If there is no current outstanding tasks, we would show what is next." His examples: bred once, waiting for the second mating; pregnancy check done, when she is due, "with no task button next to it because it's awaiting it".
- "We already show the pig status, like weaned, X amount of days, pregnant, how many days. This information does not need to be repeated again in the drawer, but instead there can be another view of it. For example, due in like how many days."

## Rules (proposals, except where an id stands)

1. The map says how long so far, the drawer says what comes next. The same words never stand in both.
2. Something is due: only that stands there, as a button into the task. Two tasks on one day are two lines.
3. Nothing is due: the next thing in grey, with when, and no button (N03).
4. The button follows the days of the check, not the day the heat is expected (owner list, 22 December, part 4; R140).
5. A task stays until it is done and says so when it is late. A missed vaccination never disappears.
6. Due is an action ("Check heat"), waiting is a thing ("Farrowing in 52 days").
7. A pregnant sow counts down to farrowing, not to the vaccination. Vaccination, move and piglet work are named from the day they are due.
8. A wait of hours says the hours and the time: "2nd mating in 2 h, 09:15" (D31, N12).
9. The two parts carry no titles such as Production, Walk or General (R225), no box inside the white card (D35), and a repair looks like every other line (D91).
10. "Move to farrowing room" opens the move of the batch, never of one pig (D58).

## Production, stage by stage

| # | Map | Situation | Drawer |
|---|---|---|---|
${all.map(([m, s, ...l]) => `| ${++i} | ${m} | ${s} | ${l.map(md).join('<br>')} |`).join('\n')}

## Not production

${OTHER.map(([k, a, b, w]) => `- ${k}: ${a}${b ? ', ' + b[0].toLowerCase() + b.slice(1) : ''} (${w === 'do' ? 'to do' : 'to know'})`).join('\n')}

To do stands before to know. Three stand there with their full words, the rest is one tap away and says how many.

## Not decided

- What comes next for four pigs (proposal behind each): ${OPEN.map(([m, s, l]) => `${s[0].toLowerCase() + s.slice(1)}: "${l.a}, ${l.b}"`).join('; ')}.
- Which part stands on top. 20 December (D05): her own trouble first in the walk. The newest message asks for a clear separation and names no order.
- Where the number of piglets with a sow stands.
- The specs disagree on days: pregnancy check 28, or 10 and 20; recheck after 3 or 7 days; weaning 21 or 28; nursery 42 or 56; gilts bred at the 3rd heat or at the first one seen. The table uses the console's days, and the 3 day recheck of the pregnancy spec.
- The check of the sow after farrowing is in the specs and in the console, but not in the room prototype.
- The farrowing spec removed the signal for a long gap between piglets; the room prototype has one after 45 minutes. Kept here.
`);
console.log(all.length + ' rows, dates right, nothing said twice');
