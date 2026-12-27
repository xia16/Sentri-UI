'use strict';

const { widget, card, phone, pen, TASKS, C, el, WAIT } = require('../../widget.cjs');
const { ink, quiet, pale, late, lateInk } = C;
const white = '#FFFFFF';

// Before the first piglet, compare the due date with today. The pen already
// gives gestation. After that, compare the live count with the pen, check
// deaths and see the gap since the last arrival. Leave the start and duration,
// sow, pen and visit details to the map and record. No estimated litter size.
const tomorrow = { name: 'Waiting tomorrow', due: 26 };
const today = { name: 'Waiting today', due: 25 };
const overdue = { name: 'Waiting late', due: 23 };

// Times are illustrative, in minutes since the first birth. Now is 07:10.
function litter(name, alive, dead, duration, births) {
  return { name, alive, dead, duration, births, ago: duration - births.at(-1) };
}
const usual = litter('Running usual', 8, 1, 180, [0, 16, 38, 50, 81, 109, 122, 138, 168]);
const first = litter('Running first', 1, 0, 2, [0]);
const long = litter('Running 50 min', 14, 2, 180, [0, 8, 17, 26, 32, 41, 52, 59, 68, 79, 88, 94, 105, 111, 122, 130]);

const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (left, top, content, style = {}) =>
  el('div', { position: 'absolute', left, top, ...style }, content);
const type = (x, y, value, size = 16, weight = 600, color = ink, style) =>
  at(x, y, value, { color, fontSize: size, lineHeight: size + 4, fontWeight: weight,
    letterSpacing: size >= 30 ? -1.25 : size >= 18 ? -.45 : -.1, whiteSpace: 'nowrap', ...style });
const center = (x, y, text, size, weight, color, style) =>
  type(x, y, text, size, weight, color, { transform: 'translateX(-50%)', ...style });
const right = (x, y, text, size, weight, color) =>
  type(x, y, text, size, weight, color, { transform: 'translateX(-100%)' });
const svg = (w, h, body) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" style="display:block" aria-hidden="true">${body}</svg>`;
const dot = (x, y, r, fill = ink, stroke = 'none', width = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const rect = (x, y, w, h, r, fill = ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d, stroke, width, fill = 'none') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"/>`;
const polar = (x, y, r, turn) => [x + r * Math.sin(turn * 2 * Math.PI), y - r * Math.cos(turn * 2 * Math.PI)];
const ray = (x, y, a, b, turn, color, width) =>
  path(`M${polar(x, y, a, turn)} L${polar(x, y, b, turn)}`, color, width);
const arc = (x, y, r, start, end, color, width) =>
  path(`M${polar(x, y, r, start)} A${r},${r} 0 ${end - start > .5 ? 1 : 0} 1 ${polar(x, y, r, end)}`, color, width);

function header(s, design) {
  const task = !s.due ? TASKS.farrowing : s.due > 25 ? TASKS.expected : { t: 'Farrowing', b: 'First piglet' };
  const { own, bg } = design(s);
  return widget({ ...task, tall: true, bg }, own);
}
function sheet(v, n, design, state) {
  return { v, n, w: 410, h: 206, m: card(header(state, design), 206) };
}

// Running
function count(x, y, value, label, size = 32, color = ink) {
  return at(x, y, el('span', { fontSize: size, lineHeight: size + 4, fontWeight: 700, letterSpacing: -1 }, value) +
    el('span', { fontSize: 16, lineHeight: 20, fontWeight: 600, color: quiet }, label), {
    display: 'flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap', color,
  });
}
const since = (s, y = 0) =>
  right(326, y, 'Last piglet', 14, 600, quiet) + right(326, y + 26, s.ago + ' min ago', 19, 700);
const stats = s => count(0, 5, s.alive, 'alive', 32) + count(109, 10, s.dead, 'dead', 26, quiet) + since(s);

// All marks represent recorded piglets. Group by outcome, never by birth
// order. With a single piglet, cap its diameter to keep the count prominent.
function litterGrid(s) {
  const total = s.alive + s.dead;
  const columns = Math.ceil(Math.sqrt(total));
  const pitch = 90 / columns;
  const r = Math.min(28, pitch * .412);
  const grid = times(total, i => {
    const x = pitch * (i % columns + .5), y = pitch * (Math.floor(i / columns) + .5);
    return i < s.alive ? dot(x, y, r) :
      dot(x, y, r - 1.15, white, quiet, 2.3) + ray(x, y, 1.4 - r, r - 1.4, .125, quiet, 2.3);
  });
  return { own: count(0, 9, s.alive, 'alive', 30) + count(0, 53, s.dead, 'dead', 23, quiet) +
    at(103, 5, svg(90, 90, grid)) + right(326, 21, 'Last piglet', 15, 600, quiet) +
    right(326, 51, s.ago + ' min ago', 20, 700) };
}

function trace(s) {
  // Always three hours of time. At the first visit most of this rail is empty.
  const pos = t => 4 + 318 * (180 - s.duration + t) / 180;
  const track = rect(0, 12, 326, 4, 2, pale) + rect(pos(0), 12, pos(s.births.at(-1)) - pos(0), 4, 2, C.rowkey) +
    s.births.map(t => rect(pos(t) - 3.5, 0, 7, 28, 3.5)).join('');
  return { own: type(0, 6, s.alive + ' alive', 20, 700) + type(91, 10, s.dead + ' dead', 16, 600, quiet) +
    right(326, 11, 'Last piglet ' + s.ago + ' min ago', 15, 600) + at(0, 42, svg(326, 28, track)) +
    type(0, 80, '04:10', 13, 600, quiet) + right(326, 80, 'Now', 13, 600, quiet) };
}

function minuteDial(s) {
  const turn = s.ago / 60;
  const dial = dot(45, 45, 44, ink) +
    times(60, i => ray(45, 45, i % 5 ? 36 : 32, 38, i / 60, i % 5 ? C.rowkey : white, i % 5 ? 1 : 2)) +
    arc(45, 45, 26, 0, turn, white, 4) + ray(45, 45, -6, 26, turn, white, 3) + dot(45, 45, 4, white);
  return { own: at(0, 4, svg(90, 90, dial)) + type(108, 16, 'Last piglet', 15, 600, quiet) +
    type(107, 47, s.ago + ' min ago', 21, 700) + right(326, 13, s.alive + ' alive', 19, 700) +
    right(326, 49, s.dead + ' dead', 19, 600, quiet) };
}

function splitRing(s) {
  const share = s.alive / (s.alive + s.dead);
  const ring = dot(45, 45, 34, 'none', pale, 19) + (s.dead
    ? arc(45, 45, 34, 0, share, ink, 19).replace('round', 'butt')
    : dot(45, 45, 34, 'none', ink, 19));
  return { own: at(0, 5, svg(90, 90, ring)) +
    count(108, 10, s.alive, 'alive', 26) + count(108, 52, s.dead, 'dead', 25, quiet) + since(s, 22) };
}

function birthSteps(s) {
  const summit = 52, base = 166;
  const rise = s.births.map((t, i) => `H${370 * t / s.duration}V${base - summit * (i + 1) / s.births.length}`).join('');
  const bg = svg(370, 166, path(`M0 166${rise}H370V166Z`, 'none', 0, ink));
  return { bg, own: stats(s) };
}

function tallies(value, width, color) {
  const unit = Math.min(12, (width - 7) / value);
  return svg(width, 36, times(value, i => {
    const x = 4 + unit * i;
    return i % 5 === 4 ? path(`M${x - unit * 4 - 2} 30L${x - unit + 3} 6`, color, 3.5)
      : path(`M${x} 4V32`, color, 3.5);
  }));
}
function tallyBook(s) {
  return { own: at(0, 10, tallies(s.alive, 112, ink)) + at(135, 10, tallies(s.dead, 60, quiet)) +
    type(0, 59, s.alive + ' alive', 20, 700) + type(135, 61, s.dead + ' dead', 18, 600, quiet) + since(s, 22) };
}

function intervalBars(s) {
  const gaps = s.births.map((t, i) => (s.births[i + 1] ?? s.duration) - t);
  const dx = 152 / gaps.length;
  const dy = 57 / Math.max(...gaps);
  const bars = times(gaps.length, i => {
    const height = dy * gaps[i];
    return rect(i * dx + 1, 57 - height, Math.min(13, dx - 3), height, 3, i === gaps.length - 1 ? ink : C.rowkey);
  });
  return { own: count(0, 7, s.alive, 'alive', 30) + count(0, 49, s.dead, 'dead', 26) +
    at(174, 5, svg(152, 57, bars)) + right(326, 72, 'Last piglet ' + s.ago + ' min ago', 14, 600) };
}

function bubbles(s) {
  // Compare areas within this litter. A zero has no disk.
  const small = 43 * Math.sqrt(s.dead / s.alive);
  const r = 129;
  const dead = s.dead ?
    center(r, 49 - small, s.dead, 18, 700, white, { background: quiet, borderRadius: '50%',
      width: small * 2, lineHeight: small * 2, textAlign: 'center' }) :
    center(r, 38, '0', 18, 700, quiet);
  return { own: at(0, 6, center(43, 8, s.alive, 31, 700, white) + center(43, 53, 'alive', 14, 600, white),
    { width: 86, height: 86, background: ink, borderRadius: '50%' }) +
    dead + type(158, 39, 'dead', 16, 600, quiet) + since(s, 24) };
}

function hourStacks(s) {
  const grid = times(3, i => {
    const n = s.births.filter(t => Math.floor(t / 60) === i).length;
    return times(n, j => rect(2 + i * 34, 82 - j * 12, 29, 9, 3, ink));
  });
  return { own: type(0, 8, 'Per hour', 14, 600, quiet) + svg(102, 92, grid) +
    count(130, 9, s.alive, 'alive', 28) + count(242, 9, s.dead, 'dead', 24) + right(326, 57, 'Last piglet ' + s.ago + ' min ago', 16, 600) };
}

function pairedBars(s) {
  const pair = (y, n, label, color) => type(0, y, n + ' ' + label, 17, 700, color) +
    at(84, y + 2, svg(100, 18, rect(0, 0, 100 * n / Math.max(s.alive, s.dead), 18, 5, color)));
  return { own: pair(14, s.alive, 'alive', ink) + pair(58, s.dead, 'dead', quiet) + since(s, 22) };
}

function lastHour(s) {
  // The two hands give the time of the last piglet, the dots are arrivals in the past hour.
  const last = 430 - s.ago;
  const face = dot(45, 45, 44, pale) + times(12, i => ray(45, 45, 36, 39, i / 12, quiet, 1.5)) +
    ray(45, 45, 0, 19, last / 720, ink, 5) + ray(45, 45, 0, 30, last / 60, ink, 3) +
    s.births.filter(t => t > s.duration - 60).map(t => dot(...polar(45, 45, 32, (430 - s.duration + t) / 60), 4)).join('');
  const time = [Math.floor(last / 60), last % 60].map(n => String(n).padStart(2, '0')).join(':');
  return { own: at(0, 5, svg(90, 90, face)) + type(108, 12, 'Last piglet', 15, 600, quiet) +
    type(107, 41, time, 32, 700) + type(242, 13, s.alive + ' alive', 19, 700) + type(242, 52, s.dead + ' dead', 19, 600, quiet) };
}

function ribbon(s) {
  const ribbons = s.births.map((t, i) => {
    const x = t * 370 / s.duration, end = s.births[i + 1];
    return rect(x + 1.5, 117, (end ?? s.duration) * 370 / s.duration - x - 3, 54, 4, end ? ink : pale);
  }).join('');
  return { own: stats(s), bg: svg(370, 166, ribbons) };
}

// Waiting. 3 Sep + 114 days is 26 Dec. Today and overdue are alternative
// due dates relative to the same Friday, without reusing that mating date.
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const surface = s => s.due > 25 ? WAIT : white;
const accent = s => s.due < 25 ? late : ink;
const inverse = s => s.due < 25 ? lateInk : white;
const dueLabel = s => s.due > 25 ? 'Due date' : s.due === 25 ? 'Due today' : '2 days late';
const spot = (x, y, s, size = 38) => center(x, y, s.due, 18, 700, inverse(s), {
  width: size, lineHeight: size, textAlign: 'center', borderRadius: '50%', background: accent(s),
});

function weekStrip(s) {
  const week = times(5, i => {
    const x = 37 + 65 * i, day = 23 + i, due = s.due === day;
    const label = due ? (s.due === 26 ? 'Due' : dueLabel(s)) : day === 25 ? 'Today' : days[i + 2];
    return center(x, 11, label, 14, due ? 700 : 600, due || day === 25 ? ink : quiet) +
      (due ? spot(x, 42, s, 44) : center(x, 52, day, 19, day === 25 ? 700 : 500, day === 25 ? ink : quiet));
  });
  return { own: week };
}

function leaf(s) {
  const book = rect(1, 9, 80, 78, 13, accent(s)) + rect(4, 34, 74, 50, 10, surface(s)) +
    times(2, i => rect(10 + 52 * i, 3, 10, 18, 5, surface(s)) + rect(12 + 52 * i, 0, 6, 19, 3, accent(s)));
  const weekday = ['Wednesday', 'Thursday', 'Friday', 'Saturday'][s.due - 23];
  const cap = center(41, 17, 'DEC', 13, 700, inverse(s), { background: accent(s), letterSpacing: .6 });
  return { own: at(0, 5, svg(82, 88, book)) + cap + center(41, 44, s.due, 32, 700) +
    type(104, 14, s.due === 26 ? 'Due date' : weekday, 16, 600, quiet) +
    type(103, 44, s.due === 26 ? weekday : dueLabel(s), 28, 700) };
}

function dueRuler(s) {
  const x = 163 + 51 * (s.due - 25);
  const body = times(25, i => rect(9 + 12.75 * i, i % 4 ? 20 : 10, i % 4 ? 2 : 3, i % 4 ? 9 : 29, 1, i === 12 ? ink : C.rowkey)) +
    dot(x, 24, 22, surface(s)) + (s.due !== 25 ? path('M158 0L163 6L168 0Z', 'none', 0, ink) : '');
  return { own: type(0, 4, dueLabel(s), 26, 700) + right(326, 12, 'December', 16, 600, quiet) +
    at(0, 44, svg(326, 48, body)) + spot(x, 49, s) };
}

function month(s) {
  // Monday first. December 2026 starts on Tuesday. The filled dot marks
  // the due date and a ring locates today when the dates differ.
  const grid = times(31, i => {
    const x = 9 + (i + 1) % 7 * 18, y = 9 + Math.floor((i + 1) / 7) * 18;
    return i + 1 === s.due ? dot(x, y, 8.5, accent(s)) : i === 24 ? dot(x, y, 4.5, 'none', ink, 2) : dot(x, y, 5, s.due > 25 ? white : pale);
  });
  const upcoming = s.due === 26;
  return { own: at(200, 5, svg(126, 90, grid)) +
    type(0, 13, upcoming ? 'Saturday' : days[s.due - 21] + ' ' + s.due + ' Dec', 16, 600, quiet) +
    type(0, 43, upcoming ? '26 Dec' : dueLabel(s), 28, 700) };
}

function weekDial(s) {
  const angle = (s.due - 21) / 7;
  const face = times(7, i => arc(48, 46, 35, (i - .3) / 7, (i + .3) / 7, i === s.due - 21 ? accent(s) : pale, 12)) +
    ray(48, 46, 0, 22, angle, ink, 3.5) + dot(48, 46, 4);
  return { own: svg(96, 92, face) + type(116, 8, days[s.due - 21] + ' ' + s.due + ' Dec', 16, 600, quiet) +
    type(115, 36, dueLabel(s), 28, 700) };
}

function dateBand(s) {
  const segments = times(5, i => rect(74 * i + 1, 105, 72, 64, 4, s.due === 23 + i ? accent(s) : s.due > 25 ? white : pale));
  const dates = times(5, i => center(15 + 74 * i, 66, 23 + i, 18, i === 2 ? 700 : 500, s.due === 23 + i ? inverse(s) : ink,
    { background: s.due === 23 + i ? accent(s) : 'transparent' }));
  return { bg: svg(370, 166, segments), own: type(0, 4, dueLabel(s), 24, 700) + right(326, 11, 'December', 16, 600, quiet) + dates };
}

const running = [
  ['Litter grid', litterGrid], ['Birth trace', trace], ['Minute dial', minuteDial],
  ['Split ring', splitRing], ['Birth steps', birthSteps], ['Tally book', tallyBook],
  ['Interval bars', intervalBars], ['Count bubbles', bubbles], ['Hourly stacks', hourStacks],
  ['Paired bars', pairedBars], ['Last hour', lastHour], ['Birth ribbon', ribbon],
];
const waiting = [
  ['Week strip', weekStrip], ['Calendar leaf', leaf], ['Due ruler', dueRuler],
  ['Month dots', month], ['Week dial', weekDial], ['Date band', dateBand],
];
const explored = [
  ...running.map(([name, design]) => sheet('EXPLORED', 'Running ' + name, design, usual)),
  ...waiting.map(([name, design]) => sheet('EXPLORED', 'Waiting ' + name, design, today)),
];
function series(v, runningDesign, waitingDesign, states) {
  return states.map(s => sheet(v, s.name, s.due ? waitingDesign : runningDesign, s));
}
function drawer(design) {
  const pens = r => [
    pen(10, r(-1), 'A04', '2457', 'Preg 116 d', [['eye', 0]]),
    pen(10, r(0), 'A03', '3538', 'Farrowing 3 h', [['fix', 1], ['dose', 1]], 1),
    pen(10, r(1), 'A02', '4619', 'Preg 113 d'),
    pen(211, r(-1), 'B04', '4242', 'Preg 116 d', [['eye', 0]]),
    pen(211, r(0), 'B03', '5323', 'Farrowing 1 h', [['warn', 0]]),
    pen(211, r(1), 'B02', '6404', 'Farrowing 3 h'),
  ];
  return { v: 'PICK in the drawer', n: 'Farrowing', w: 390, h: 520,
    m: phone(header(usual, design), { tall: true, pens }) };
}
const all = [tomorrow, today, overdue, usual, first, long];
module.exports = [
  ...explored,
  ...series('PICK Litter grid', litterGrid, month, all),
  drawer(litterGrid),
  ...series('Second Minute dial', minuteDial, leaf, [usual, long, tomorrow]),
  ...series('Third Birth trace', trace, dueRuler, [usual, long, tomorrow]),
  ...series('Fourth Count bubbles', bubbles, weekStrip, [usual, overdue, tomorrow]),
];
