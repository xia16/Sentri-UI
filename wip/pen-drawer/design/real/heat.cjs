// Heat and Return, sisters. Shared: her days lie side by side along the foot of the card, one day is always the same width in a task, and the day of the next check is cut out of them:
// dark when it can be checked now, in the tone of the days to come while she waits, deeper green when signs were seen in it. Behind it pale (over), before it green (still to come).
// Their own: Heat has two likely days, so the days are a hill, and nobody knows its end, so it fades. Return has seven equal days, so the land is level, and it has a hard end with a date.
const K = require('./kit.cjs'), { X, el, abs, text, right, header, put, L, W } = K;
const H = 188, FH = 76, TOP = H - FH, GAP = 1.5, LY = H - 33;   // the land is FH high; LY = the line all words in the land stand on
const TONE = { over: '#D3DDD7', now: X.dark, soon: '#AFC1B8', found: '#D3DDD7', road: X.white };
const ROAD = .54, LOW = .62, EVEN = .8, OPEN = 62;
// height of a day, 0 to 1. Heat: days 4 and 5 are likely, they are higher. Level: every day the same.
const hill = (d) => (d >= 4 && d < 6 ? 1 : LOW), level = () => EVEN;
// the likely days stand up as a block of their own, with a joint at both ends
const blocks = (p, q, tone, f) => { if (f !== hill) return [[p, q, tone, f]]; const e = [p, ...[4, 6].filter((d) => d > p && d < q), q]; return e.slice(1).map((d, i) => [e[i], d, tone, hill(e[i])]); };
// The day of the next check is OPEN px wide, so that its word stands free; all other days share the rest evenly.
const scale = ({ a, z, open }) => (d) => { if (open == null) return (d - a) * W / (z - a); const w = (W - OPEN) / (z - a - 1); return (Math.min(d, open) - a) * w + Math.max(0, Math.min(1, d - open)) * OPEN + Math.max(0, d - open - 1) * w; };

// land({ a, z }, parts, ticks, fade): the days a to z over the whole width. A part is [from, to, tone, height or function]
const land = (v, parts, card, ticks = [], fade = 0) => { const { a, z } = v, x = scale(v), y = (h) => FH * (1 - h), id = 'f' + fade + card.slice(1);
  const shape = ([p, q, tone, h]) => { const f = typeof h === 'function' ? h : () => h, open = fade && q >= z, l = x(p) + (p > a ? GAP : 0), r = q >= z ? W : x(q) - GAP, A = p > a ? 6 : 0, B = q < z ? 6 : 0, n = 60, at = (u) => y(f(p + (q - p) * (u - x(p)) / (x(q) - x(p)), p, q)).toFixed(1);
    const top = Array.from({ length: n + 1 }, (_, i) => l + A + (r - B - l - A) * i / n).map((u) => `L${u.toFixed(1)} ${at(u)}`).join('');
    return `<path d="M${l} ${FH}V${+at(l) + A}Q${l} ${at(l)} ${l + A} ${at(l + A)}${top}Q${r} ${at(r)} ${r} ${+at(r) + B}V${FH}Z" fill="${open ? `url(#${id})` : TONE[tone]}"/>`; };
  return abs(0, TOP, W, FH, {}, `<svg width="${W}" height="${FH}" viewBox="0 0 ${W} ${FH}" style="display:block"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${W - fade}" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="${TONE.soon}"/><stop offset="1" stop-color="${TONE.soon}" stop-opacity="0"/></linearGradient></defs>${parts.map(shape).join('')}${ticks.map(([d, h, long = 13]) => `<rect x="${x(d) - 1}" y="${y(h) - 1}" width="2" height="${long}" fill="${card}"/>`).join('')}</svg>`); };
// a word that stands in the middle of a stretch of days, moved a little off the round corners of the card
const word = (v, p, q, t, tone, dy = 0) => { const x = scale(v), c = (x(p) + x(q)) / 2 + (q - p === 1 ? (p === v.a ? 3 : q === v.z ? -3 : 0) : 0), dark = tone === 'now'; return abs(c - 70, LY - dy, 140, 18, { textAlign: 'center', fontSize: 15, lineHeight: '18px' }, el('span', { fontSize: 15, lineHeight: '18px', fontWeight: 700, letterSpacing: -.3, whiteSpace: 'nowrap', color: dark ? X.white : X.ink, background: TONE[tone] }, t)); };
const paper = (b) => (b ? X.white : X.rest);
// the tones of the land lie under the two lower corners of the card too, so that no light rim shows there
const corner = (t, side) => (t ? `linear-gradient(${TONE[t]},${TONE[t]}) ${side} 100% / 25px 30px no-repeat, ` : '');
const head = (name, b, big, small, [lt, rt], ...c) => header({ name, b, rest: !b, h: H, bg: corner(lt, '0') + corner(rt, '100%') + paper(b) }, ...c, text(L, 49, 28, big, { fontWeight: 700 }), small ? text(L, 82, 15, small, { fontWeight: 500, color: X.quiet }) : '');
const C = 'Check', label = (t, end) => (end ? right : text)(L, LY, 15, t, { fontWeight: 700, letterSpacing: -.3 });

// days({ day: the day of the next check, look: now | soon | found, sign: a day before it with signs, name: word in it }) for a hill or for level days
const days = ({ v, f, day, look, t = 'Today', sign, ticks, fade, from, to, up = 0 }, card) => { v = { ...v, open: day }; const h = up ? 1 : f === hill ? hill(day) : f, parts = [];
  if (day > v.a) sign != null ? parts.push(...(sign > v.a ? blocks(v.a, sign, 'over', f) : []), [sign, sign + 1, 'found', up ? 1 : f === hill ? hill(sign) : f], ...(sign + 1 < day ? blocks(sign + 1, day, 'over', f) : [])) : parts.push(...blocks(v.a, day, 'over', f));
  parts.push([day, day + 1, look, h]); if (day + 1 < v.z) parts.push(...blocks(day + 1, v.z, 'soon', f));
  const cut = new Set([v.a, day, day + 1, sign, sign == null ? null : sign + 1]), all = []; for (let d = Math.ceil(v.a); d < v.z; d++) if (!cut.has(d) && d < v.z - .6 && !(f === hill && (d === 4 || d === 6))) all.push([d, f(d, v.a, v.z)]);
  return land(v, parts, card, all, fade) + word(v, day, day + 1, t, look) + (sign != null ? word(v, sign, sign + 1, 'Signs', 'found') : '') + (from ? label(from) : '') + (to ? label(to, 1) : ''); };
// Heat after weaning: 6.5 days fit. From day 9 on the days move on, so that today never leaves the card.
const SPAN = 6.5, heat = (b, big, small, day, look, o = {}) => { const a = Math.max(3, day - 5); return head('Heat', b, big, small, [day > a ? 'over' : look], days({ v: { a, z: a + SPAN }, f: hill, day, look, fade: 96, ...o }, paper(b)), likely(a, day, o.sign, small)); };
// the two high days say what they are, or, once they are over, which day it was or that no heat was seen, on the longer side of them that is still free beside the day of the next check
const likely = (a, day, sign, small) => { const v = { a, z: a + SPAN, open: day }, p = Math.max(a, sign != null && sign >= 4 ? sign + 1 : 4), left = [p, Math.min(6, day), 'over'], right = [Math.max(4, day + 1), 6, 'soon'], [f, g, k] = left[1] - left[0] >= right[1] - right[0] ? left : right; return g - f < 1 ? '' : word(v, f, g, k === 'soon' ? (g - f > 1 ? 'Heat likely' : 'Likely') : day < 6 ? 'Thu' : small ? '' : 'No heat seen', k); };
const heatWait = (left) => { const v = { a: 3 - left, z: 3 - left + SPAN }; return head('Heat', '', `Check in ${left} days`, '', ['road', 'soon'], land(v, [[v.a, 3, 'road', ROAD], ...blocks(3, v.z, 'soon', hill)], X.rest, [...Array.from({ length: left - 1 }, (_, i) => [v.a + 1 + i, ROAD, 6]), [5, 1]]), word(v, v.a, v.a + 1, 'Today', 'road'), word(v, 4, 6, 'Heat likely', 'soon', 20), word(v, 4, 6, '29 or 30 Dec', 'soon')); };
// seven equal days, for Return and for a later heat; n = which of the seven is next
const edge = (n, look, sign) => [n > 0 ? (sign === 0 ? 'found' : 'over') : look, n < 6 ? 'soon' : look];   // tones at the two ends of seven days
const seven = (name, b, big, small, n, look, o = {}) => head(name, b, big, small, edge(n, look, o.sign), days({ v: { a: 0, z: 7 }, f: level, day: n, look, up: 1, ...o }, paper(b)));
// the way to seven days that are far: 25 days wide, her seven always at its end; gone = days that are over, left = days still to go
const way = (name, left, small, dates) => { const v = { a: 0, z: 25 }, gone = 18 - left, wide = left * W / 25 > 60; return head(name, '', `In ${left} days`, small, ['over', 'soon'], land(v, [[0, 18, 'road', ROAD], [0, gone, 'over', ROAD], [18, 25, 'soon', level]], X.rest, [...Array.from({ length: left - 1 }, (_, i) => [gone + 1 + i, ROAD, 6]), ...[1, 2, 3, 4, 5, 6].map((i) => [18 + i, EVEN, 6])]),
  abs(wide ? gone * W / 25 + 8 : gone * W / 25 - 50, LY, null, null, { background: wide ? TONE.road : TONE.over, fontSize: 15, lineHeight: '18px', fontWeight: 700, letterSpacing: -.3 }, 'Today'), ...[].concat(dates).map((t, i, l) => word(v, 18, 25, t, 'soon', (l.length - 1 - i) * 18))); };
// no date: level days without an end
const any = (b, big, small, n, look, o = {}) => head('Heat', b, big, small, [n > 0 ? 'over' : look], days({ v: { a: 0, z: SPAN }, f: level, day: n, look, up: 1, fade: 190, ...o }, paper(b)));

const rows = [], add = (v, l) => l.forEach(([n, m]) => rows.push(put(v, n, m, H)));
add('Heat', [
  ['before', heatWait(3)],
  ['first', heat(C, 'Expected tomorrow', '', 3, 'now')],
  ['expected', heat(C, 'Expected today', '', 5, 'now')],
  ['noon', heat('', 'Next check 16:00', 'No heat seen', 5, 'soon')],
  ['evening', heat('', 'Next check tomorrow', 'No heat seen', 6, 'soon', { t: '07:00' })],
  ['signsJust', heat('', 'Only signs this morning', 'Next check 16:00', 5, 'soon')],
  ['signs', heat(C, 'Heat signs yesterday', 'Expected today', 5, 'now', { sign: 4 })],
  ['last', heat(C, 'Expected 2 days ago', '', 7, 'now')],
  ['never', way('Heat', 15, 'No heat seen after weaning', '9 to 15 Jan')],
  ['again', seven('Heat', C, 'Heat possible', '', 1, 'now', { from: '24', to: '30 Dec' })],
  ['any', any(C, 'Heat any day', 'Checked 3 days, no heat', 3, 'now')],
]);
add('Return', [
  ['before', way('Return', 17, 'Heat possible', '11 to 17 Jan')],
  ['near', way('Return', 3, 'Heat possible', ['28 Dec', 'to 3 Jan'])],
  ['first', seven('Return', C, 'Heat possible', '', 0, 'now', { to: '31 Dec' })],
  ['middle', seven('Return', C, 'Heat possible', '', 2, 'now', { from: '23 Dec', to: '29 Dec' })],
  ['noon', seven('Return', '', 'Next check 16:00', 'Heat possible until 29 Dec', 2, 'soon')],
  ['evening', seven('Return', '', 'Next check tomorrow', 'Heat possible until 29 Dec', 3, 'soon', { t: '07:00' })],
  ['signsJust', seven('Return', '', 'Heat signs this morning', 'Next check 16:00', 2, 'soon', { from: '23 Dec', to: '29 Dec' })],
  ['signs', seven('Return', C, 'Heat signs yesterday', '', 2, 'now', { sign: 1, from: '23', to: '29 Dec' })],
  ['last', seven('Return', C, 'Last day today', '', 6, 'now', { from: '19 Dec' })],
]);
if (process.env.EDGE) { rows.length = 0;
  add('Heat edges', [
    ['weaned yesterday', heatWait(2)], ['day 3 noon', heat('', 'Next check 16:00', 'No heat seen', 3, 'soon')], ['day 4', heat(C, 'Expected today', '', 4, 'now')], ['day 6', heat(C, 'Expected yesterday', '', 6, 'now')], ['day 8', heat(C, 'Expected 3 days ago', '', 8, 'now')], ['day 10', heat(C, 'Expected 5 days ago', '', 10, 'now')],
    ['day 6, signs', heat(C, 'Signs yesterday', 'Expected yesterday', 6, 'now', { sign: 5 })], ['never, 1 day', way('Heat', 2, 'No heat seen after weaning', ['27 Dec', 'to 2 Jan'])], ['any, first day', any(C, 'Heat any day', '', 0, 'now')], ['any, 16 days', any(C, 'Heat any day', 'Checked 16 days, no heat', 3, 'now')], ['any, waiting', any('', 'Next check 16:00', 'Heat any day', 0, 'soon')]]);
  add('Return edges', [
    ['9 days', way('Return', 9, 'Heat possible', '3 to 9 Jan')], ['1 day', way('Return', 2, 'Heat possible', ['27 Dec', 'to 2 Jan'])], ['day 19', seven('Return', C, 'Heat possible', '', 1, 'now', { from: '24', to: '30 Dec' })], ['day 23', seven('Return', C, 'Last day tomorrow', '', 5, 'now', { from: '20 Dec' })], ['last, signs', seven('Return', C, 'Heat signs yesterday', 'Last day today', 6, 'now', { sign: 5, from: '19 Dec' })], ['last, noon', seven('Return', '', 'Next check 16:00', 'Last day today', 6, 'soon', { from: '19 Dec' })],
    ['first, noon', seven('Return', '', 'Next check 16:00', 'Heat possible', 0, 'soon', { to: '31 Dec' })], ['signs 2 days', seven('Return', C, 'Heat signs Wednesday', '', 4, 'now', { sign: 2, from: '21 Dec' })]]); }
module.exports = rows; // for Pregnancy `not`: the form of Heat `any` while she waits for the first check
module.exports.notPregnant = () => any('', 'Check tomorrow', 'Not pregnant', 0, 'soon', { t: '07:00' });
module.exports.WHY = {
  Heat: 'Measures how near today is to her two likely days: the days after weaning are a hill, days 4 and 5 high and level, and it fades to the right because no day is the last. Weakest at evening and noon, where the hour of the next check is only a word. Killed: a curve that is highest between day 4 and 5 (it claimed a chance by the hour), an outlined half day for the next check (an empty box), a hill that ends after day 7.',
  Return: 'Measures how many of her seven equal days are over and how many are left, up to a hard last day; while she waits, how much of the way from mating to them is gone. Weakest at signs, where the green day has no word of its own. Killed: a scale of its own for each wait (17 days and 3 days could not be compared), half days (slivers), dates in a free label above the block.',
};
