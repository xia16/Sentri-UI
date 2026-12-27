// Farrowing on the clean header: before the first piglet (weeks, days, today, overdue) and running (begun, between, gap, oxytocin).
// Two versions are left. Ring stops at the first piglet: a ring round "min ago" sets a limit of one hour that no rule knows and says the time of the count twice.
// The Chart is gone: the days round the due day say the date a second time, and the size of each count is not in the data.
const { G, T, SOFT, INK, Q, el, abs, txt, val, fact, key, big, card } = require('./kit-round1.cjs');
const RED = '#B3261E', W = 334, H = 170, NOW = 430;                                     // now is 07:10, in minutes of the day
const min = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
const icon = (s, c, w, d) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="${d}"></path></svg>`;
const TICK = icon(15, '#FFFFFF', 3, 'M5 12.5l4.5 4.5L19 7.5'), DOSE = icon(14, G, 2.2, 'M9 3h6v3.5H9zM8 6.5h8a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2zM12 10.8v6M9 13.8h6');
const mid = { display: 'flex', alignItems: 'center', justifyContent: 'center' }, full = { background: G }, open = (c) => ({ background: '#FFFFFF', border: `3px solid ${c}` });
const disc = (cx, cy, d, o, c = '') => abs({ left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: d / 2, boxSizing: 'border-box', ...mid, ...o }, c);
const bar = (x1, x2, cy, c) => abs({ left: x1, top: cy - 3, width: x2 - x1, height: 6, borderRadius: 3, background: c });
const red = (t) => val(t, { color: RED });
// The body fills the card under the name. The facts stand on one line in every card, as far from the lower edge as from the sides (18 px).
const LOW = 154, body = (...c) => el('div', { position: 'relative', height: H - 63 }, ...c), low = (...c) => el('div', { position: 'relative', height: LOW - 63 }, ...c);   // the line before the first piglet is as high as in Breeding
const foot = (left, right = '') => abs({ left: 0, right: 0, bottom: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }, el('div', { display: 'flex', gap: 28, alignItems: 'flex-end' }, ...left), right);

const BEFORE = {
  weeks: { gone: 62, bred: '24 Oct', due: '15 Feb', left: '52' },
  days: { gone: 111, bred: '5 Sep', due: 'Mon 28 Dec', left: '3' },
  today: { gone: 114, bred: '2 Sep', due: 'Today' },
  overdue: { gone: 116, bred: '31 Aug', due: 'Wed 23 Dec', over: '2 days' },
};
const RUNNING = {
  begun: { alive: 1, at: ['07:08'], ago: '2 min ago' },
  between: { alive: 8, dead: 1, at: ['04:20', '04:50', '05:25', '06:10', '06:35', '06:58'], ago: '12 min ago' },
  gap: { alive: 3, at: ['05:35', '05:50', '06:20'], ago: '50 min ago' },
  oxytocin: { alive: 9, at: ['06:00'], ago: '1 h 10 min ago', dose: '07:00', doseAgo: '10 min ago' },
};
const out = [], add = (v, n, m, h = H) => out.push({ v, n, w: 370, h, m });

/* 1. Line: from the day she was bred to the day she is due; overdue it runs from the due day to today. Once she farrows: the last three hours with a mark at every count, and the pale end is the time since the last one. */
{ const Y = 20, line = (p, c, a, b, tick = '') => bar(12, W - 12, Y, T) + bar(12, 24 + (W - 48) * p + (p < 1 ? 0 : 12), Y, c) + disc(12, Y, 24, a, tick) + disc(W - 12, Y, 24, b);
  for (const [n, s] of Object.entries(BEFORE)) add('Line', n, card('Farrowing', s.left ? big(`In ${s.left} days`) : key('Record'), low(s.over
    ? line(1, RED, open(RED), { background: RED }) + foot([fact('Due', s.due)], fact('Overdue', red(s.over), 'right'))
    : line(s.gone / 114, G, full, s.left ? open(SOFT) : open(G), TICK) + foot([fact('Bred', s.bred)], fact('Due', s.due, 'right'))), LOW), LOW);
  const y = 17, X = (t) => W - (NOW - t) / 180 * W, put = (a, b, side) => fact(a, b, side, { gap: 4 });
  for (const [n, s] of Object.entries(RUNNING)) { const at = s.at.map((t) => Math.min(W - 7, X(min(t)))), counted = put('Counted', s.ago, s.dose ? 'left' : 'right');
    add('Line', n, card('Farrowing', key('Count'), body(bar(0, W, y, T), bar(at[0], at.at(-1), y, G), ...at.map((x) => disc(x, y, 14, full)), s.dose ? disc(X(min(s.dose)), y, 24, { background: '#FFFFFF', border: `2px solid ${G}` }, DOSE) : '',
      ...[300, 360, 420].map((m) => abs({ left: X(m) - 30, top: y + 11, width: 60, textAlign: 'center' }, txt(`0${m / 60}:00`, { fontSize: 13 }))),
      foot([put('Alive', val(String(s.alive), { fontSize: 26, letterSpacing: -.7, position: 'relative', top: -3 })), s.dead ? put('Dead', red(String(s.dead))) : '', s.dose ? counted : ''], s.dose ? put('Oxytocin', s.doseAgo, 'right') : counted)), H)); } }

/* 2. Ring: the 114 days, with the days that are left inside. Only before the first piglet. */
{ const ring = (p, s, c, ...words) => { const r = s / 2 - 4, l = 2 * Math.PI * r, o = `cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke-width="8"`; return abs({ right: 0, bottom: 10, width: s, height: s }, `<svg width="${s}" height="${s}" style="display:block"><circle ${o} stroke="${T}"></circle><circle ${o} stroke="${c}" ${p < 1 ? `stroke-linecap="round" stroke-dasharray="${l * p} ${l}" transform="rotate(-90 ${s / 2} ${s / 2})"` : ''}></circle></svg>`, abs({ inset: 0, ...mid, flexDirection: 'column' }, ...words)); };
  const small = (t, c = Q) => txt(t, { fontSize: 13, lineHeight: '16px', color: c });
  for (const [n, s] of Object.entries(BEFORE)) add('Ring', n, card('Farrowing', s.left ? '' : key('Record'), body(
    s.left ? ring(s.gone / 114, 134, G, el('span', { fontSize: 28, lineHeight: '30px', fontWeight: 600, letterSpacing: -.8 }, s.left), small('days left')) : s.over ? ring(1, 90, RED, red(s.over), small('overdue', RED)) : ring(1, 90, G, small('Due'), val(s.due)),
    foot([fact('Bred', s.bred), s.due === 'Today' ? '' : fact('Due', s.due)])), H)); }
module.exports = out;
