// Step 10. The owner's clean header D plus ONE visual, the way good widgets do it. Everything here is shared by every task:
// the card, the name, the button, the big value of a wait, label-over-value facts, and four plain forms (line, days, ring, bars).
const { C, el, css, piece } = require('../../parts.cjs');
const G = '#1F4436', T = '#E4E8E3', SOFT = '#D3DDD5', INK = C.ink, Q = C.quiet, AMBER = C.late;          // G is the only colour of a visual, T its empty part
const abs = (o, ...c) => el('div', { position: 'absolute', ...o }, ...c);
const txt = (t, o = {}) => el('span', { fontSize: 14, lineHeight: '18px', color: Q, whiteSpace: 'nowrap', ...o }, t);
const val = (t, o = {}) => el('span', { fontSize: 18, lineHeight: '24px', fontWeight: 600, letterSpacing: -.2, color: INK, whiteSpace: 'nowrap', ...o }, t);
const chip = (t) => el('span', { display: 'inline-block', padding: '0 8px', marginLeft: -2, borderRadius: 8, background: AMBER, color: C.lateInk, fontSize: 17, lineHeight: '24px', fontWeight: 600, whiteSpace: 'nowrap' }, t);
// one fact, as on D: the label over its value. side: left, right or center
const fact = (a, b, side = 'left', o = {}) => el('div', { display: 'flex', flexDirection: 'column', alignItems: { left: 'flex-start', right: 'flex-end', center: 'center' }[side], minWidth: 0, ...o }, txt(a), b.startsWith('<') ? b : val(b));
const facts = (list, o = {}) => el('div', { display: 'flex', justifyContent: 'space-between', ...o }, ...list.map(([a, b], i) => fact(a, b, i && i === list.length - 1 && list.length === 2 ? 'right' : 'left', { flex: list.length > 2 ? '1 1 0' : 'none' })));
const key = (t) => `<button style="${css({ fontFamily: "'Plus Jakarta Sans', sans-serif", border: 0, margin: '1px 0 0', cursor: 'pointer', flex: 'none', minWidth: 130, height: 42, padding: '0 16px 1px', borderRadius: 18, background: C.key, color: '#FFFFFF', fontSize: 17, fontWeight: 600, letterSpacing: -.2 })}">${t}</button>`;
// the big value that stands in the button's place while there is nothing to do
const big = (t, o = {}) => el('span', { flex: 'none', fontSize: 28, lineHeight: '38px', marginTop: 1.5, fontWeight: 600, letterSpacing: -.8, color: INK, marginRight: 10, whiteSpace: 'nowrap', ...o }, t);
// the card: D's box. name left, right = key(...) or big(...); body = the visual and its facts, 334 px wide, stands 18 px from both edges
const card = (name, right, body, h) => el('section', { position: 'relative', zIndex: 2, width: 370, height: h, boxSizing: 'border-box', borderRadius: 26, padding: '7px 8px 8px 18px', background: '#FFFFFF', color: INK, boxShadow: '0 10px 16px -8px rgba(0,0,0,.6), 0 2px 4px rgba(0,0,0,.2)', fontFamily: "'Plus Jakarta Sans', sans-serif", fontVariantNumeric: 'tabular-nums' },
  el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', height: 48 }, el('h1', { margin: 0, fontSize: 32, lineHeight: '38px', letterSpacing: -1, fontWeight: 700 }, name), right || ''), el('div', { position: 'relative', marginRight: 10 }, body));
// a row of days: her days are ONE pale band with its word over it, today is the dark tile, days outside the band stand without a ground. days = [[weekday, date], ...], win = [first, last] of the band, today = its place in the row, w = width of a day
const daysRow = (days, win, today, label, o = {}) => { const w = o.w || 334 / days.length, H = 56, y = 25;
  return el('div', { position: 'relative', height: 81 }, abs({ left: win[0] * w, top: 0 }, txt(label)), o.right ? abs({ right: 0, top: 0 }, o.right) : '', abs({ left: +(win[0] * w).toFixed(2), top: y, width: +((win[1] - win[0] + 1) * w).toFixed(2), height: H, borderRadius: 18, background: SOFT }),
    ...days.map(([a, b], i) => { const now = i === today, past = today >= 0 && i < today; return abs({ left: +(i * w).toFixed(2), top: y, width: +w.toFixed(2), height: H, borderRadius: 18, boxSizing: 'border-box', paddingTop: 8, textAlign: 'center', background: now ? G : 'none' }, a ? txt(now ? 'Today' : a, { display: 'block', fontSize: 13, lineHeight: '16px', color: now ? '#FFFFFF' : Q, fontWeight: now ? 600 : 400 }) + el('span', { display: 'block', fontSize: 18, lineHeight: '24px', fontWeight: 600, color: now ? '#FFFFFF' : past ? Q : INK }, b) : ''); }), o.end || ''); };
module.exports = { daysRow, C, G, T, SOFT, INK, Q, AMBER, el, css, abs, txt, val, chip, fact, facts, key, big, card, piece };
