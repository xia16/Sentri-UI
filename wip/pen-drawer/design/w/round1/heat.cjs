// Heat and Return: her days as the one visual. Two forms: a band of days, a line from the day she was weaned or bred.
// The days come from the sample facts by the rules in info/states.cjs: heat is likely on day 4 or 5 after weaning, a return is possible on day 18 to 24 after breeding.
const { G, T, SOFT, INK, Q, el, abs, txt, fact, key, big, card, daysRow } = require('./kit-round1.cjs');
const W = 334, NOW = new Date(Date.UTC(2026, 11, 25)), add = (d, n) => new Date(+d + n * 864e5), diff = (a, b) => Math.round((a - b) / 864e5);
const wd = (d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()], no = (d) => d.getUTCDate(), mon = (d) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()], dm = (d) => `${no(d)} ${mon(d)}`;
const dec = (n) => new Date(Date.UTC(2026, 11, n));
const HEAT = { task: 'Heat', begun: 'Weaned', label: 'Expected', win: [4, 5], end: 7, or: ' or ', day: 65 }, RET = { task: 'Return', begun: 'Bred', label: 'Heat possible', win: [18, 24], end: 24, or: '–', day: 54 };
// day = how wide a day with a date is: the two days of Heat are as wide as the button (130), the seven of Return fill the card
// state id, task, day 0, what stands at the right: a button, or the wait and what it leads to
const S = [['before', HEAT, dec(25), 'In 3 days', 'First check'], ['expected', HEAT, dec(20)], ['noon', HEAT, dec(20), '16:00', 'Next check'], ['last', HEAT, dec(18)], ['before', RET, dec(24), 'In 17 days', 'First check'], ['middle', RET, dec(5)], ['noon', RET, dec(5), '16:00', 'Next check'], ['last', RET, dec(1)]]
  .map(([id, t, d0, wait, what]) => ({ id, t, d0, wait, what, day: diff(NOW, d0), from: add(d0, t.win[0]), to: add(d0, t.win[1]) }));
const DOT = '#6F8479';
const range = (s) => `${no(s.from)}${mon(s.from) === mon(s.to) ? '' : ' ' + mon(s.from)}${s.t.or}${dm(s.to)}`, at = (x, y, ...c) => abs({ left: +x.toFixed(2), top: y }, ...c);
// top = where the word under the wait stands in the body
const out = [], draw = (v, h, top, body) => S.forEach((s) => out.push({ v: `${v}: ${s.t.task}`, n: s.id, w: 370, h, m: card(s.t.task, s.wait ? big(s.wait) : key('Check'), el('div', { position: 'relative', height: h - 70 }, s.wait ? abs({ right: 0, top }, txt(s.what)) : '', body(s)), h) }));

/* 1. Band: her days are one pale band, today is the dark day. Only the first day, the last day and today have a date, a day between them is a dot: her window, not a calendar. Days outside the band are not drawn */
draw('Band', 154, 0, (s) => { const DAY = s.t.day, n = s.t.win[1] - s.t.win[0], H = 56, y = 25, step = Math.min(DAY, (W - DAY) / n), x = (d) => (d - s.t.win[0]) * step;
  const day = (d) => { const date = add(s.d0, d), now = d === s.day, past = d < s.day;
    if (!now && d > s.t.win[0] && d < s.t.win[1]) return at(x(d) + DAY / 2 - 3, y + 25, el('div', { width: 6, height: 6, borderRadius: 3, background: DOT }));
    return abs({ left: +x(d).toFixed(2), top: y, width: DAY, height: H, borderRadius: 18, boxSizing: 'border-box', paddingTop: 8, textAlign: 'center', background: now ? G : 'none' }, txt(now ? 'Today' : wd(date), { display: 'block', fontSize: 13, lineHeight: '16px', color: now ? '#FFFFFF' : Q, fontWeight: now ? 600 : 400 }), el('span', { display: 'block', fontSize: 18, lineHeight: '24px', fontWeight: 600, color: now ? '#FFFFFF' : past ? Q : INK }, no(date))); };
  const list = Array.from({ length: n + 1 }, (_, i) => s.t.win[0] + i); if (s.day > s.t.win[1]) list.push(s.day);
  return at(0, 0, txt(s.t.label + (mon(s.from) === mon(NOW) ? '' : ' in ' + s.from.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })))) + abs({ left: 0, top: y, width: +(n * step + DAY).toFixed(2), height: H, borderRadius: 18, background: SOFT }) + list.map(day).join(''); });

/* 2. Line: from the day she was weaned or bred; the thick part is her window, the small dot is today and lies inside it on every one of her days. A day is the same step everywhere */
draw('Line', 154, -8, (s) => { const D = 14, P = 22, y = 14, l = D / 2, r = s.t.win[1] === s.t.end ? P / 2 : D / 2, c = (d) => l + d * (W - l - r) / s.t.end, x = c(s.t.win[0]) - P / 2, now = c(s.day), bar = (a, wide, h, bg) => abs({ left: +a.toFixed(2), top: y + (P - h) / 2, width: +wide.toFixed(2), height: h, borderRadius: h / 2, background: bg });
  return bar(0, W, 6, T) + bar(x, c(s.t.win[1]) + P / 2 - x, P, SOFT) + bar(0, now, 6, G) + bar(now - D / 2, D, D, G)
    + at(0, y + 30, fact(s.t.begun, dm(s.d0))) + at(x, y + 30, fact(s.t.label, range(s))); });

/* 3. Days: every day has its date. Heat: the five days on which she is checked, heat is expected on the two in the band. Return: her seven days, all in the band */
S.forEach((s) => { const heat = s.t === HEAT, first = heat ? 3 : s.t.win[0], n = s.t.end - first + 1, list = Array.from({ length: n }, (_, i) => add(s.d0, first + i)), i = s.day - first;
  out.push({ v: `Days: ${s.t.task}`, n: s.id, w: 370, h: 154, m: card(s.t.task, s.wait ? big(s.wait) : key('Check'), daysRow(list.map((d) => [wd(d), String(no(d))]), heat ? [1, 2] : [0, 6], i >= 0 ? i : -1, s.t.label + (mon(s.from) === mon(NOW) ? '' : ' in January'), s.wait ? { right: txt(s.what) } : {}), 154) }); });
module.exports = out;
