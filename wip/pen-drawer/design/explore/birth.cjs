// Farrowing waiting, Farrowing running, Sow check: at most three versions per task, the best first.
// Two ways to set a fact: PAIR = a small word with its value under it; PHRASE = the value and its quiet word on one line ("12 piglets").
// Type only: the drawn versions lost. Drawn and dropped: the days around the due day (the words say it whole); the time since the count as a bar of one hour
// (it sets a limit of an hour that nobody ruled, and 1 h 10 min and "yesterday" look the same); the same from the count to now; a line between the count and "Now" (12 and 50 min look the same).
const { C, css, widget, card, TASKS, OW } = require('../widget.cjs');
const INK = C.ink, SOFT = C.quiet;

/* ---- type. Every row stands on a baseline, so sizes can be mixed. UP and DOWN: what Plus Jakarta Sans takes over and under it ---- */
const UP = (size) => Math.round(size * 1.038), DOWN = (size) => Math.round(size * .222);
const type = (size, weight, color = INK) => ({ fontSize: size, lineHeight: `${UP(size) + DOWN(size)}px`, fontWeight: weight, letterSpacing: size > 26 ? -1 : size > 19 ? -.5 : -.2, color, whiteSpace: 'nowrap' });
const on = (x, base, size, weight, t, color, o = {}) => `<div data-pair style="${css({ position: 'absolute', left: x, top: base - UP(size), ...type(size, weight, color), ...o })}">${t}</div>`;
const end = (base, size, weight, t, color, o = {}) => on('auto', base, size, weight, t, color, { right: 0, ...o });          // ends at the right edge
const word = (t, size, side, color = SOFT, weight = 500) => `<span style="${css({ fontSize: size, fontWeight: weight, letterSpacing: -.3, color, [side < 0 ? 'marginRight' : 'marginLeft']: 7 })}">${t}</span>`;
const before = (t, size, color, weight) => word(t, size, -1, color, weight), after = (t, size, color, weight) => word(t, size, 1, color, weight);
const tag = (t, size) => `<span style="${css({ fontWeight: 700, fontSize: size, color: C.lateInk, background: C.late, borderRadius: Math.round(size / 3), padding: `${size > 20 ? 0 : 1}px 8px`, margin: '0 -8px' })}">${t}</span>`;   // late: the letters keep their edge, the plate hangs out
const LABEL = 20, VALUE = 55, MID = 43;                                          // baselines in the normal zone of 58: a word and its value, or one row alone
const pair = (x, w, value, size = 34, color = SOFT) => on(x, LABEL, 15, 500, w, color) + on(x, VALUE, size, 700, value);
const pairEnd = (w, value, size = 20, color = SOFT) => end(LABEL, 15, 500, w, color) + end(VALUE, size, 600, value);

/* ---- one row of cards per version, four cards long ---- */
const out = [], raw = {};
const version = (v, task, moments, draw) => { raw[v] = {}; moments.forEach(([n, m, w = {}], i) => { const { own = '', tall = 0, extra = {} } = m.line ? {} : draw(m), html = widget({ ...task, ...w, ...extra, tall }, own); raw[v][n] = { html, tall, wait: !!w.wait }; out.push({ v: v + (i > 3 ? ' (2)' : ''), n, w: 410, h: tall + 106, m: card(html, tall + 106) }); }); };

/* ================= Farrowing, waiting ================= */
const EXPECTED = { t: TASKS.expected.t, b: 'First piglet' };
const WAITING = [['Two days before', { due: 'In 2 days' }], ['Tomorrow', { due: 'Tomorrow' }], ['Usual', { due: 'Today' }], ['Day 115', { due: 'Yesterday' }], ['Day 116', { over: '2 days' }], ['Overdue, induced', { over: '3 days', induced: 'Yesterday 14:00' }], ['Weeks before', { line: 1 }, { b: undefined, when: 'In 52 days', wait: true }]];
const statement = (m, warm) => pair(0, m.over ? 'Overdue' : 'Due', m.over || m.due, 34, m.over ? C.lateInk : SOFT) + induced(m, warm);
const induced = (m, warm) => (m.induced ? pairEnd('Induced', m.induced, 20, warm ? C.lateInk : SOFT) : '');
// "Overdue 2 days" on one amber plate, as wide as its words; the letters stand exactly where "Due" and the day stand
const plate = (m) => `<div style="${css({ position: 'absolute', left: -10, top: 1, padding: '3px 12px 1px 10px', background: C.late, borderRadius: 14 })}"><div style="${css(type(15, 500, C.lateInk))}">Overdue</div><div style="${css({ ...type(34, 700, C.lateInk), marginTop: -3 })}">${m.over}</div></div>`;
const half = `<div style="${css({ position: 'absolute', left: 0, right: 0, top: 55, bottom: 0, background: C.late })}"></div>`;
version('Waiting 1, the day under its word', EXPECTED, WAITING, (m) => ({ tall: 58, own: m.over ? plate(m) + induced(m) : statement(m) }));
version('Waiting 2, overdue fills the lower half', EXPECTED, WAITING, (m) => ({ tall: 58, extra: m.over ? { bg: half } : {}, own: statement(m, 1) }));
version('Waiting 3, one phrase', EXPECTED, WAITING, (m) => ({ tall: 58, own: on(0, MID, 34, 700, m.over ? tag(before('Overdue', 17, C.lateInk, 600) + m.over, 34) : before('Due', 17) + m.due) + (m.induced ? end(28, 15, 500, 'Induced', SOFT) + end(48, 15, 600, m.induced) : '') }));

/* ================= Farrowing, running ================= */
const RUNNING = [['Usual', { n: 8, ago: '12 min', gone: 1, dead: 1 }], ['Just begun', { n: 1, ago: 'Just now' }], ['A long gap early', { n: 3, ago: '50 min', gone: 1 }], ['Late in the birth', { n: 14, ago: '50 min', gone: 1, dead: 2 }], ['Oxytocin given', { n: 9, ago: '1 h 10 min', gone: 1, oxy: '06:40' }], ['Over night', { n: 13, ago: 'Yesterday 23:10' }], ['Left open', { n: 8, open: 1 }], ['Oxytocin and one dead', { n: 9, ago: '1 h 10 min', gone: 1, oxy: '06:40', dead: 1 }]];
const TIME = 78;                                                                 // where the time begins: "14" fits before it, "Yesterday 23:10" after it
const oxytocin = (m, base) => (m.oxy ? end(base, 15, 600, before('Oxytocin', 15) + m.oxy) : ''), dead = (m, x) => (m.dead ? (x ? on(x, 36, 17, 600, `${m.dead} dead`, SOFT) : end(VALUE, 17, 600, `${m.dead} dead`, SOFT)) : '');
const past = (m, quiet) => m.ago + (m.gone ? (quiet ? after('ago', quiet) : ' ago') : '');
version('Running 1, the number and the time side by side', TASKS.farrowing, RUNNING, (m) => ({ tall: 58, own: pair(0, 'Alive', m.n) + (m.open ? pair(TIME, 'To record', '2 more', 28) : pair(TIME, 'Counted', past(m, 17), 28)) + oxytocin(m, LABEL) + dead(m) }));
version('Running 2, the number over the time', TASKS.farrowing, RUNNING, (m) => ({ tall: 82, own: on(0, 36, 34, 700, m.n + after('alive', 20)) + dead(m, m.n > 9 ? 116 : 98) + oxytocin(m, 36) + on(0, 75, 24, 700, m.open ? `2 more${after('to record', 17)}` : before('Counted', 17) + past(m)) }));

/* ================= Sow check ================= */
const HELPED = 'Helped at birth', SOW = [['Usual', { n: 12 }], ['Helped at birth', { n: 12, found: HELPED }], ['Three stillborn', { n: 11, found: '3 born dead' }], ['Lost some since', { n: 10, died: 2 }], ['Last day', { n: 12, last: 1 }], ['Late', { n: 12, late: '1 day late' }], ['Tomorrow', { line: 1 }, { b: undefined, when: 'Tomorrow', wait: true }], ['Tomorrow, helped at birth', { found: HELPED }, { b: undefined, when: 'Tomorrow', wait: true }]];
const beside = (m) => (m.found ? (m.n ? end(MID, 24, 700, m.n + after('piglets', 15)) : '') : m.died ? end(MID, 24, 700, m.died + after('died', 15)) : m.last ? end(MID, 17, 600, 'Last day today') : m.late ? end(MID, 17, 700, tag(m.late, 17)) : '');
version('Sow 1, one row', TASKS.sow, SOW, (m) => ({ tall: 58, own: on(0, MID, m.found ? 28 : 34, 700, m.found || m.n + after('piglets', 20)) + beside(m) }));
version('Sow 2, the rest under it', TASKS.sow, SOW, (m) => ({ tall: 72, own: on(0, 36, 34, 700, m.found || m.n + after('piglets', 20)) + on(0, 66, 20, 700, m.late ? tag(m.late, 17) : m.found ? (m.n ? m.n + after('piglets', 17) : '') : m.died ? m.died + after('died', 17) : m.last ? `<span style="font-size:17px;font-weight:600">Last day today</span>` : '') }));
module.exports = out;
module.exports.raw = raw;                                                        // raw[version][moment] = { html, tall, wait }: the widget alone, for phone()
