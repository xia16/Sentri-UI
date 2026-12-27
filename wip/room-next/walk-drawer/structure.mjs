// node walk-drawer/structure.mjs : the one table of what stands where, why, and how short on the map.
// The times and buttons are worked out from the plan of the console, never typed. Checks every line against the rule, then writes 3-structure.md and structure.html.
// "cards" prints the drawers as plain text, "sheet a|b" writes the short map lines as a plain picture page, both for a cold reading.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), bad = [], NOW = 7 * 60 + 10;
const day = (n) => { const d = new Date(2026, 11, 25 + n); return d.getDate() + ' ' + d.toLocaleString('en', { month: 'short' }); };
const days = (n) => n === 1 ? '1 day' : n + ' days', ahead = (w, n) => n === 1 ? `${w} tomorrow` : `${w} in ${days(n)}${n > 7 ? ', ' + day(n) : ''}`;

/* ---- the forms of the when: l in the drawer, c on the map, b it can be done now ---- */
// On the map: the time as short as it goes, one rule for every task. Within a week the days, after that the date. A dot in front: it is due now.
const far = (n) => n > 7 ? day(n) : n === 1 ? 'Tomorrow' : `in ${n} d`, SOON = process.argv.includes('soon');
const expected = (n) => n == null ? { l: 'Expected any day', c: 'Any day', b: 1 } : n > 0 ? { l: ahead('Expected', n), c: SOON && n <= 2 ? 'Soon' : far(n), b: n <= 2 } : n === 0 ? { l: 'Expected today', c: 'Today', b: 1 } : { l: `Expected ${days(-n)} ago`, c: `${-n} d late`, b: 1 };
const starts = (n) => ({ l: ahead('Starts', n), c: far(n), b: 0 }), late = (n) => ({ l: days(n) + ' late', c: `${n} d late`, b: 1 });
const once = (d, [from, len]) => { const n = from + len - 1 - d; return d < from ? starts(from - d) : n < 0 ? late(-n) : n === 0 ? { l: 'Due today', c: 'Today', b: 1 } : { l: `${days(n)} left`, c: `${n} d left`, b: 1 }; };   // today is not counted, as in "in 2 days"
const daily = (d, [from, len]) => d < from ? starts(from - d) : { l: `Day ${d - from + 1} of ${len}`, c: `Day ${d - from + 1} of ${len}`, b: 1 };
const dose = (n, m) => ({ l: `Dose ${n} of ${m}, today`, c: '', b: 1 }), doseNext = (n, m) => ({ l: `Dose ${n} of ${m}, tomorrow`, c: '', b: 0 }), doseLate = (n, m, k) => ({ l: `Dose ${n} of ${m}, ${days(k)} late`, c: '', b: 1, late: 1 });
const hour = (t) => { const h = Math.round((t - NOW) / 60), at = (t >= 1440 ? 'tomorrow ' : '') + String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); return h > 0 ? { l: `Starts in ${h} h, ${at}`, c: `in ${h} h`, b: 0 } : h === 0 ? { l: 'Due now', c: 'Now', b: 1 } : { l: `${-h} h late`, c: `${-h} h late`, b: 1 }; };
const seen = (n) => n ? { l: 'Seen yesterday', c: 'Signs 1 d', b: 1 } : { l: 'Seen today', c: 'Signs today', b: 0 };
const WATCH = ['Lame', 'Scours'];   // they go on until somebody takes them off: no job of the day, so no button (owner: watching is never completed)
const open = (n) => ({ l: 'Day ' + n, c: '', b: 1 }), since = (n) => ({ l: 'Since ' + day(-n), c: '', b: 0 }), birth = (w, m) => w === 'Started' && m < 45 ? { l: `Started ${m} min ago`, c: `Started ${m} min`, b: 1, do: 'Check now' } : m < 45 ? { l: `Piglet ${m} min ago`, c: `Piglet ${m} min`, b: 1, do: 'Check now' } : { l: `No piglet for ${m} min`, c: `No piglet ${m} min`, b: 1, do: 'Check now' };

/* ---- the plan of the console: first day and number of days, counted from her last stage ---- */
const PLAN = { 'Return check': [18, 7, 1], 'Pregnancy check': [28, 3], 'Sow check': [1, 3, 1], 'Teeth, ear tag': [1, 1], 'Iron, tails': [1, 3], Coccidiosis: [3, 1], Castration: [3, 5], Fostering: [1, 2], Weaning: [28, 1], 'End-of-nursery check': [42, 1], 'Vaccination, E. coli': [85, 5], 'Vaccination, Circovirus': [21, 1], 'Move to Farrowing 2': [110, 3] };
const work = (d, t) => (PLAN[t][2] ? daily : once)(d, PLAN[t]), LAST = (t) => PLAN[t][0] + PLAN[t][1] - 1;
const DO = { Heat: 'Check today', '1st heat': 'Check today', '2nd heat': 'Check today', Farrowing: 'Check today', 'Signs of heat': 'Check today', 'Return check': 'Check today', 'Sow check': 'Check today', 'Heat check': 'Check today', 'Pregnancy check': 'Check', '2nd pregnancy check': 'Check', Fostering: 'Check', 'End-of-nursery check': 'Check', '1st mating': 'Start breeding', '2nd mating': 'Start breeding', 'Teeth, ear tag': 'Start', 'Iron, tails': 'Start', Coccidiosis: 'Give', Castration: 'Start', Weaning: 'Wean', 'Vaccination, E. coli': 'Give', 'Vaccination, Circovirus': 'Give', 'Move to Farrowing 2': 'Move', Amoxicillin: 'Give', 'Feed, 2.4 kg': 'Set feed', 'Drinker broken': 'Fix', 'Move to B14': 'Move', 'Fan 2 stopped': 'Fix' }, btn = (t, w) => w.do || DO[t];
/* on the map: the last stage in a short word, the days beside it. Only heat is a sign: the one that was read without help */
const SHORT = { 'In heat': ':Heat:', Weaned: 'Weaned', Bred: 'Bred', 'Not pregnant': 'Not preg', Aborted: 'Aborted', Pregnant: 'Preg', 'Farrowing for': 'Farrowing', Farrowed: 'Litter' };
const SIGN = { 'In heat': ':Heat:', Weaned: ':sWeaned:', Bred: ':sBred:', 'Not pregnant': ':sEmpty:', Aborted: ':sEmpty:', Pregnant: ':sPregnant:', 'Farrowing for': ':sBirth:', Farrowed: ':sLitter:' };
const STEP = { '2nd mating': '2nd ', '2nd pregnancy check': '2nd ', '2nd heat': '2nd ' }, FOUND = { 'In heat': ':Heat:', Signs: 'Signs today', Mated: '2nd in 24 h', Bred: 'Bred 1 d', Returned: ':Heat:', Pregnant: 'Preg 28 d', 'Not pregnant': 'Not preg', Unclear: '2nd in 3 d', Done: ':tick:' };

const P = 'p', L = 'l', A = 'd', H = (n) => [P, 'Heat', expected(n)], F = (n) => [P, 'Farrowing', expected(n)], W = (d, t, who, k = P) => [k, t, work(d, t), who], M = (t, h, m) => [P, t, hour(h * 60 + m)];
const EC = 'Vaccination, E. coli', MF = 'Move to Farrowing 2', PC = 'Pregnancy check', T12 = '12 piglets', T16 = '16 piglets', SIGNS = (n) => [P, 'Signs of heat', seen(n)];
const CASES = [
  ['Weaning to mating', [
    ['Weaned 2 d', '', H(3)], ['Weaned 3 d', '', H(2)], ['Weaned 5 d', '', H(0)], ['Weaned 7 d', '', H(-2)],
    ['Weaned 4 d', 'signs seen yesterday', SIGNS(1)],
    ['In heat today', '', M('1st mating', 7, 10)], ['In heat 1 d', 'not mated', [P, '1st mating', late(1)]],
    ['Bred today', 'mated at 06:30', M('2nd mating', 30, 30)], ['Bred 1 d', '', M('2nd mating', 9, 15)], ['Bred 1 d', '', M('2nd mating', 7, 10)], ['Bred 1 d', '', M('2nd mating', 4, 10)],
    ['In heat 4 d ago', 'never mated', H(17)],
  ]],
  ['Mated to pregnant', [
    ['Bred 8 d', '', W(8, 'Return check')], ['Bred 20 d', '', W(20, 'Return check')], ['Bred 26 d', '', W(26, PC)], ['Bred 28 d', '', W(28, PC)], ['Bred 30 d', '', W(30, PC)], ['Bred 32 d', '', W(32, PC)],
    ['Bred 32 d', 'first result unclear', [P, '2nd pregnancy check', starts(1)]],
    ['Not pregnant 3 d', '', H(null)], ['Aborted 2 d', '', H(null)],
  ]],
  ['Pregnant', [
    ['Pregnant 62 d', '', F(52)], ['Pregnant 85 d', '', F(29), W(85, EC, '', L)], ['Pregnant 92 d', '', F(22), W(92, EC, '', L)], ['Pregnant 110 d', '', F(4), W(110, MF, '', L)],
    ['Pregnant 113 d', 'not moved', F(1), W(113, MF, '', L)], ['Pregnant 116 d', '', F(-2)],
  ]],
  ['Birth to weaning', [
    ['Farrowing for 1 h', 'no piglet so far', [P, 'Farrowing', birth('Started', 50)]], ['Farrowing for 3 h', '', [P, 'Farrowing', birth('Piglet', 12)]],
    ['Farrowed 1 d', '', W(1, 'Sow check'), ...['Teeth, ear tag', 'Iron, tails'].map((t) => W(1, t, T16)), W(1, 'Fostering', '16 piglets, 14 teats')],
    ['Farrowed 3 d', '', W(3, 'Sow check'), ...['Iron, tails', 'Coccidiosis', 'Castration'].map((t) => W(3, t, T12))],
    ['Farrowed 5 d', '', W(5, 'Castration', T12)], ['Farrowed 8 d', '', W(8, 'Weaning')], ['Farrowed 28 d', '', W(28, 'Weaning')],
  ]],
  ['Gilts, boars, pens of young pigs', [
    ['Gilt 205 d old', 'no heat so far', [P, '1st heat', expected(null)]], ['Gilt 212 d old', 'in heat 9 days ago', [P, '2nd heat', expected(12)]],
    ['Weaned 21 d', '26 young pigs', W(21, 'End-of-nursery check'), W(21, 'Vaccination, Circovirus', '24 pigs', L), [A, 'Amoxicillin', dose(1, 3), '2 pigs']],
    ['Boar', ''],
  ]],
];
const today = { l: 'Due today', c: 'Today', b: 1 };
const DAILY = [
  ['Treatment', 'Amoxicillin', dose(1, 3)], ['Treatment, given today', 'Amoxicillin', doseNext(2, 3)], ['Treatment, a dose missed', 'Amoxicillin', doseLate(2, 3, 1)], ['Feed change', 'Feed, 2.4 kg', today], ['Repair', 'Drinker broken', open(2)],
  ['Asked for', 'Move to B14', today, '4 piglets'], ['Monitoring, the sow', 'Lame', open(3)], ['Monitoring, her litter', 'Scours', open(1), '3 piglets'], ['Warning', 'Kicks people', since(14)],
];
const ROOM = [['Heat check', 'Batch 46', { ...daily(4, [3, 5]), l: daily(4, [3, 5]).l + ', morning' }], [EC, 'Batch 44', once(85, [85, 5])], [MF, 'Batch 42', late(1)], ['Fan 2 stopped', '', open(2)]];
const gone = 'gone from the list';
const AFTER = [
  ['Heat', 'In heat', [M('1st mating', 7, 10)]], ['Heat', 'Signs', [SIGNS(0)]], 
  ['1st mating', 'Mated', [M('2nd mating', 31, 10)]], ['2nd mating', 'Bred', [W(1, 'Return check')]],
  ['Return check', 'Returned', [M('1st mating', 7, 10)]], ['Return check', 'Signs', [SIGNS(0)]],
  [PC, 'Pregnant', [F(86)]], [PC, 'Not pregnant', [H(null)]], [PC, 'Unclear', [[P, '2nd pregnancy check', starts(3)]]],
  ['Farrowing', 'Started', [[P, 'Farrowing', birth('Started', 1)]]], ['Farrowing', 'Finished', [W(0, 'Sow check'), ...['Teeth, ear tag', 'Iron, tails'].map((t) => W(0, t, '13 piglets')), W(0, 'Fostering', '13 piglets, 14 teats')]], ['Iron, tails', 'Done', gone], ['Castration', 'Done', [W(3, 'Weaning')]], ['Weaning', 'Weaned', [H(5)]],
  [EC, 'Given', gone], [MF, 'Moved', gone], ['Amoxicillin', 'Given', [[A, 'Amoxicillin', doseNext(2, 3)]]], ['Feed, 2.4 kg', 'Set', gone], ['Drinker broken', 'Fixed', gone], ['Lame', 'Recovered', gone],
];
const OPEN = [
  ['Weaned 12 d', 'never came in heat, the check has ended', H(14)],
  ['Gilt 190 d old', 'new, in quarantine', [P, 'Quarantine', { ...daily(1, [1, 28]), b: 0 }]], ['Weaned 2 d', 'marked for culling', [P, 'Culling', starts(4)]],
];
/* ---- why: what the worker decides with it, and what it costs not to know ---- */
const WHY = JSON.parse(fs.readFileSync(path.join(D, 'why.json'), 'utf8'));

/* ---- the rule, as a check ---- */
const WHEN = { Expected: /^Expected (today|tomorrow|any day|in \d+ days(, \d+ \w{3})?|\d+ days? ago)$/, Starts: /^Starts (tomorrow|in \d+ days(, \d+ \w{3})?|in \d+ h, (tomorrow )?\d\d:\d\d)$/, Left: /^\d+ days? left$/, Due: /^Due (today|now)$/, Late: /^\d+ (days?|h) late$/, Day: /^Day \d+ of \d+(, tomorrow|, morning|, afternoon)?$/, Dose: /^Dose \d+ of \d+, (today|tomorrow|\d+ days? late)$/, Open: /^Day \d+$/, Since: /^Since \d+ \w{3}$/, Birth: /^((Started|Piglet) \d+ min ago|No piglet for \d+ min)$/, Seen: /^Seen (today|yesterday)$/ };
const STAGE = /^(Weaned|In heat|Bred|Not pregnant|Aborted|Pregnant|Farrowed) (\d+ d|today)$|^In heat \d+ d ago$|^Farrowing for \d+ h$|^Gilt \d+ d old$|^Boar$/, ANIMAL = /^(Heat|1st heat|2nd heat|Farrowing)$/, EVERYDAY = /^(Return check|Sow check|Quarantine)$/;
const all = CASES.flatMap((g) => g[1]), rows = [...all, ...OPEN].flatMap(([m, , ...r]) => r.map((x) => [m, ...x])), extra = [...DAILY.map(([k, t, w, who]) => [k, A, t, w, who]), ...ROOM.map(([t, who, w]) => ['room', L, t, w, who]), ...AFTER.flatMap((x) => Array.isArray(x[2]) ? x[2].map((y) => ['after ' + x[0], ...y]) : [])];
const text = ([, t, w]) => (STEP[t] || '') + (STEP[t] ? w.c.replace(/^[NT]/, (x) => x.toLowerCase()) : w.c), WIDE = 13;
const pen = (x) => (x[2].b ? ':dot: ' : '') + text(x);
const words = (set) => (m) => { const s = Object.keys(set).find((k) => m.startsWith(k)), n = /(\d+ (d|h))/.exec(m); return / ago$/.test(m) ? m.replace('In heat', 'Heat') : s ? `${set[s]} ${n ? n[1] : set[s][0] === ':' ? '' : 'today'}`.trim() : m === 'Boar' ? '' : 'Gilt ' + n[1]; }, stage = words(SHORT), pictures = words(SIGN);
// "facts" gives the production statuses to the live drawer (sunk/): the same words, never typed twice
if (process.argv[2] === 'facts') { console.log(JSON.stringify(CASES.flatMap(([stage, cs]) => cs.map(([map, note, ...ls]) => ({ stage, map, short: words(SHORT)(map), note, lines: ls.map(([k, t, w, who]) => ({ k, t, l: w.l, c: w.c, who: who || '', btn: w.b ? btn(t, w) : '' })) }))))); process.exit(); }
const size = (s) => s.replace(/:\w+:/g, '##').length;   // a sign is as wide as two letters
[...all, ...OPEN].forEach(([m]) => { if (!STAGE.test(m)) bad.push('map line is not stage + time: ' + m); if (size(stage(m)) > WIDE) bad.push('map line too long: ' + stage(m)); });
[...rows, ...extra].forEach((x) => { const [m, kind, t, w, who] = x, f = Object.keys(WHEN).filter((k) => WHEN[k].test(w.l)), at = `${m} / ${t} / ${w.l}`;
  if (f.length !== 1) bad.push('description has no form, or two: ' + at);
  if (/\d+ (d|h|min|days)\b|today|due|expected|late|since|morning|^(Check|Give|Start|Watch|Do|Fix|Move her|Move the) /i.test(t) || t.length > 24) bad.push('title is not a name: ' + at);
  if ((f[0] === 'Expected') !== (ANIMAL.test(t) && f[0] !== 'Birth')) bad.push('Expected is for what the animal does, and only that: ' + at);
  if (f[0] === 'Day' && !EVERYDAY.test(t) && m !== 'room' || EVERYDAY.test(t) && /Left|Due|Late/.test(f[0])) bad.push('Day n of m is for work of every day, and only that: ' + at);
  if (f[0] === 'Since' && (kind !== A || w.b)) bad.push('Since is only for a note: ' + at);
  if ((f[0] === 'Starts' || /, tomorrow$/.test(w.l)) && w.b) bad.push('a button before its day: ' + at);
  if ((f[0] === 'Seen') !== (t === 'Signs of heat')) bad.push('Seen is only for signs: ' + at);
  if (/late$|^Due|left$/.test(w.l) && !w.b) bad.push('can be done, and no button: ' + at);
  if (w.b && !btn(t, w) && !WATCH.includes(t)) bad.push('a button without a word: ' + at);
  if (who && !/^(\d+ (pigs|piglets)(, \d+ teats)?|Batch \d+)$/.test(who)) bad.push('who is not a number of pigs or a batch: ' + at);
  if (size(text(x.slice(1))) > (t === 'Farrowing' ? 16 : WIDE)) bad.push('too long for a pen: ' + text(x.slice(1)));   // a farrowing crate is wider
  if (m !== 'room' && !WHY.lines[t]) bad.push('no reason why: ' + t); });
all.forEach(([m, , ...r]) => { if (m !== 'Boar' && !r.some((x) => x[0] === P)) bad.push(m + ': no production line'); if (!/^p*l*d*$/.test(r.map((x) => x[0]).join(''))) bad.push(m + ': the kinds are not in their order'); if (r.some((x) => x[0] === L && !x[2].b)) bad.push(m + ': planned work before its day'); if (new Set(r.map((x) => x[1])).size !== r.length) bad.push(m + ': one title twice'); });
all.forEach(([m, , ...r]) => { const d = +(/ (\d+) d$/.exec(m) || [])[1]; r.forEach(([, t, w]) => { const e = { 'Heat|Weaned': 5, 'Farrowing|Pregnant': 114 }[t + '|' + m.split(' ')[0]]; if (e && w.l !== expected(e - d).l) bad.push(`${m}: ${t} ${w.l}, the plan says ${expected(e - d).l}`); if (PLAN[t] && w.l !== work(d, t).l) bad.push(`${m}: ${t} ${w.l}, the plan says ${work(d, t).l}`); }); });
/* the counting, on fixed days: "2 days left" on the 25th means the 27th is the last day, the same as "in 2 days" */
[[27, 'Starts tomorrow'], [28, '2 days left'], [29, '1 day left'], [30, 'Due today'], [31, '1 day late']].forEach(([d, l]) => { const g = once(d, [28, 3]).l; if (g !== l) bad.push(`day ${d} of a job for days 28 to 30 says "${g}", not "${l}"`); });
[...Object.values(WHY.lines), ...WHY.stages.map((x) => x.slice(1))].forEach(([q, w]) => { if (!q || !w) bad.push('a reason is empty'); else if (w.split(' ').length > 24) bad.push(`reason too long (${w.split(' ').length} words): ` + w); });
if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); }

/* ---- signs, drawn from the app's own set. The ones in signs.json are new ---- */
const IC = new Function(fs.readFileSync(path.join(D, '../src/icons.js'), 'utf8').match(/const IC = \{[\s\S]*?\n\};/)[0] + ' return IC;')();
Object.assign(IC, JSON.parse(fs.readFileSync(path.join(D, 'signs.json'), 'utf8')));
const svg = (n, z = 17) => { if (!IC[n]) throw Error('no sign ' + n); return `<svg class="ic" width="${z}" height="${z}" viewBox="0 0 24 24" fill="${/^(Heat|dot)$/.test(n) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${n === 'bang' ? 3.4 : 2}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${n}"><path d="${IC[n]}"/></svg>`; };
const signs = (s, z) => s.replace(/:(\w+):/g, (_, n) => svg(n, z));

const [, , mode, which] = process.argv;
if (mode === 'cards') { const b = ([, t, w, who]) => `   ${t}\n   ${who ? who + ' · ' : ''}${w.l}${w.b && btn(t, w) ? `      [ ${btn(t, w)} ]` : ''}`, more = { 'Bred 20 d': [3], 'Farrowed 5 d': [5, 7], 'Pregnant 62 d': [6, 8], 'Weaned 5 d': [2, 4] }; let n = 0;
  console.log(all.filter((c) => c[0] !== 'Boar').map(([m, s, ...r]) => `CARD ${++n}. On the map: ${/young/.test(s) ? s + ', ' : ''}${m}\nTap opens:\n${[...r, ...(more[m] || []).map((q) => [A, ...DAILY[q].slice(1)])].map(b).join('\n')}`).join('\n\n')); process.exit(0); }
if (mode === 'sheet') { const f = which === 'signs' ? pictures : stage, S = JSON.parse(fs.readFileSync(path.join(D, 'sheet.json'), 'utf8')).filter((x) => which !== 'signs' || !/^Task/.test(x[0])); let n = 0;
  const cell = (c) => `<td><small>${++n}</small><i>${c[2] ? signs(c[2], 18) : ''}</i><b>${c[0]}</b><span>${signs(c[1], 20)}</span></td>`, line = (cs) => { let o = ''; for (let i = 0; i < cs.length; i += 4) o += '<tr>' + cs.slice(i, i + 4).map(cell).join('') + '</tr>'; return `<table>${o}</table>`; };
  const at = (t, d) => work(d, t).c;
  fs.writeFileSync(process.argv[4], `<!DOCTYPE html><meta charset="utf-8"><style>body{font:18px system-ui;margin:20px;width:690px;color:#20291f}h2{font-size:18px;margin:22px 0 6px}table{border-collapse:collapse}td{border:1px solid #cdd6c1;padding:8px 8px;width:150px;vertical-align:top}i{float:right;margin-left:6px;display:flex;gap:4px;font-style:normal;font-size:15px}small{float:right;margin-left:6px;color:#8a9484;font-size:12px}b{display:block;font-size:18px}span{display:flex;gap:3px;align-items:center;height:24px;white-space:nowrap}</style>` + S.map(([h, cs]) => `<h2>${h}</h2>` + line(cs.map(([id, m, c]) => [id, m[0] === '=' ? m.slice(1) : f(m), c]))).join('')); process.exit(0); }

/* ---- the note and the plain page, both from the same text ---- */
const N = '\u00a0', nb = (s) => s.replace(/ /g, N), line = ([, t, w, who]) => `**${t}**<br>${who ? who + ' · ' : ''}${w.l}${w.b && btn(t, w) ? ` · [${nb(btn(t, w))}]` : ''}`;
const T = (l, r) => `| ${l} |\n|${l.split('|').map(() => '---').join('|')}|\n${r.map((x) => `| ${x.join(' | ')} |`).join('\n')}`, uniq = (a) => [...new Set(a)];
const shape = (s) => s.replace(/\d+/g, 'n').replace(/days/g, 'day').replace(/, n [A-Z][a-z]{2}$/, '');   // one example of each form is enough
const lines = [...all.flatMap(([m, , ...r]) => r.map((x) => [x, m])), ...DAILY.map((x) => [[A, ...x.slice(1)], ''])], of = (ts) => lines.filter(([x]) => ts.includes(x[1]));
const low = (s) => s[0].toLowerCase() + s.slice(1), found = (ts) => AFTER.filter(([t, f]) => ts.includes(t) && f && !/nothing|Started|Finished/.test(f)).map(([, f, n]) => [nb(FOUND[f] || ':tick:'), Array.isArray(n) ? `then ${n[0][1]}, ${low(n[0][2].l)}` : n]);
const why = ([h, ...ts]) => { const t0 = ts[0], corner = WHY.corner[t0], map = (x, m) => corner ? (x[2].b || corner === 'Warn' ? `:${corner}: in the corner` : 'no sign') : nb(pen(x));
  const pairs = of(ts).map(([x, m]) => [map(x, m), `${h === x[1] ? '' : `**${x[1]}**<br>`}${x[3] ? x[3] + ' · ' : ''}${x[2].l}${x[2].b && btn(x[1], x[2]) ? ` · [${nb(btn(x[1], x[2]))}]` : ''}`]), rows = pairs.filter(([c, l], i) => pairs.findIndex(([d, k]) => shape(k) === shape(l)) === i);
  return `### ${h}\n\n${WHY.lines[t0][0]}\n\n${WHY.lines[t0][1]}\n\n${T('Map | Drawer', [...rows, ...(corner ? [] : found(ts))])}`; };
const row = ([m, s, ...r]) => [`${nb(stage(m)) || 'no line'}${s ? `<br>${s}` : ''}`, r.filter((x) => x[0] === P).map(line).join('<br>') || 'nothing', r.filter((x) => x[0] !== P).map(line).join('<br>')];
const head = fs.readFileSync(path.join(D, '3-structure.head.md'), 'utf8').replace('<!-- odd -->', T('Pig | My proposal', OPEN.map(([m, s, x]) => [s, line(x)]))).split('<!-- why -->');
const md = head[0] + `
## The map without a task

Number 1 is how far along she is: her last stage and the days since. A gilt has no stage before her first mating, so her number is her age in days.

${T('Map | Stage | Why this is number 1', WHY.stages.map(([m, q, w]) => [nb(stage(m)) || 'no line', q, w]))}

## Every task: number 1, why, map and drawer

First the question the worker has at that pen, then why this line answers it. Production and planned work: the pen with that task on. A line without a button is not due yet; with a check on it has the button all the same. Daily things: the sign on the plain map. "Then" is what the drawer shows after your answer.

${WHY.groups.map(([g, ts]) => `## ${g}\n\n${ts.map(why).join('\n\n')}`).join('\n\n')}
` + head[1] + `
## All situations, to look one up

${CASES.map(([t, r]) => `### ${t}\n\n${T('Pen | Production | Planned and daily', r.map(row))}`).join('\n\n')}

### The drawer of the room: a whole batch

${T('Drawer', ROOM.map(([t, who, w]) => [line([L, t, w, who])]))}
`;
fs.writeFileSync(path.join(D, '3-structure.md'), md);
const inl = (s) => signs(s.replace(/&/g, '&amp;').replace(/<(?!br>)/g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), 17);
const html = (md.split(/\n\n+/).map((b) => { b = b.trim(); if (!b) return ''; const h = /^(#+) (.+)$/.exec(b); if (h) return `<h${h[1].length}>${inl(h[2])}</h${h[1].length}>`;
  if (b[0] === '|') { const r = b.split('\n').map((l) => l.slice(1, -1).split('|').map((c) => inl(c.trim()))); return `<div class="t"><table><thead><tr>${r[0].map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${r.slice(2).map((x) => `<tr>${x.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
  if (/^(-|\d+\.) /.test(b)) { const g = b[0] === '-' ? 'ul' : 'ol'; return `<${g}>${b.split('\n').map((l) => `<li>${inl(l.replace(/^(-|\d+\.) /, ''))}</li>`).join('')}</${g}>`; } return `<p>${inl(b.replace(/\n/g, ' '))}</p>`; }).join('\n')).replace(/<h2>(All situations[^<]*)<\/h2>([\s\S]*)$/, '<details><summary>$1</summary>$2</details>');
fs.writeFileSync(path.join(D, 'structure.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Room walk: map and drawer</title><style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#141a13);--ink:light-dark(#20291f,#eef2ea);--soft:light-dark(#5a6656,#a9b5a3);--rule:light-dark(#dfe4d8,#333d2f)}:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:28px 16px 80px}h1{font-size:28px;line-height:1.15;margin:0 0 10px}h2{font-size:21px;margin:44px 0 8px}h3{font-size:17px;margin:30px 0 2px}h3+p{font-weight:500;margin:2px 0}p,ul,ol{margin:6px 0;max-width:62ch}details{margin-top:44px}summary{font-size:21px;font-weight:700;cursor:pointer;padding:8px 0}ul,ol{padding-left:22px}li{margin:4px 0}
.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.4}th{text-align:left;font-weight:500;font-size:13px;color:var(--soft)}th,td{padding:8px 12px 8px 0;border-bottom:1px solid var(--rule);vertical-align:top}td:last-child,th:last-child{padding-right:0}.ic{vertical-align:-3px}td:first-child:has(.ic){white-space:nowrap}
</style></head><body><main>${html}</main></body></html>`);
console.log(`${all.length + DAILY.length + ROOM.length + OPEN.length} situations, ${rows.length + extra.length} lines: one rule, a reason for each, at most ${WIDE} letters on a pen`);
