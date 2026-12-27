// What every real header shares: the frame, the name, the button, the colours, the type. Nothing about the instrument: that belongs to the task.
const P = require('../parts.cjs'), { el, css } = P;
const X = { dark: '#324A3F', mid: '#A9BBB2', line: '#BAC6C0', pale: '#DCE3DF', rest: '#EEF1EF', gone: '#D3DDD7', next: '#AFC1B8', white: '#FFFFFF', ink: '#262A2B', quiet: '#56595A', late: '#FEDE82', over: '#98362B', key: '#262A2B', ground: '#35393A' };
const W = 370, HT = 166, L = 22;   // width, usual height, left edge of the name
// abs(left, top, width, height, style, ...children): everything inside the header is placed by hand on a 370 wide sheet
const abs = (x, y, w, h, o = {}, ...c) => el('div', { position: 'absolute', left: x, top: y, ...(w == null ? {} : { width: w }), ...(h == null ? {} : { height: h }), boxSizing: 'border-box', ...o }, ...c);
const type = (s, o) => ({ fontSize: s, lineHeight: Math.round(s * 1.2) + 'px', whiteSpace: 'nowrap', fontWeight: 600, letterSpacing: s > 22 ? -.8 : -.2, ...o });
const text = (x, y, s, t, o = {}) => abs(x, y, null, null, type(s, o), t);                                   // from the left
const right = (x, y, s, t, o = {}) => abs(null, y, null, null, { left: 'auto', right: x, ...type(s, o) }, t);   // x = distance from the right edge
const mid = (cx, y, s, t, o = {}) => abs(cx - 100, y, 200, null, { textAlign: 'center', ...type(s, o) }, t);    // centred on cx
// header({ name: 'Breeding', b: 'Start', rest: true, h: 166 }, ...instrument)
const header = ({ name, b, rest, h = HT, bg }, ...c) => el('section', { ...P.FONT, position: 'relative', width: W, height: h, boxSizing: 'border-box', borderRadius: 28, overflow: 'hidden', background: bg || (rest ? X.rest : X.white), color: X.ink, boxShadow: rest ? 'none' : '0 10px 16px -8px rgba(0,0,0,.6), 0 2px 4px rgba(0,0,0,.2)', fontVariantNumeric: 'tabular-nums' }, ...c, text(L, 15, 20, name, { fontWeight: 700, letterSpacing: -.4 }), b ? el('button', { ...P.B0, position: 'absolute', right: 8, top: 8, height: 42, padding: '0 16px 1px', borderRadius: 20, background: X.key, color: '#FFFFFF', fontSize: 17, fontWeight: 600, letterSpacing: -.2 }, b) : '');
// put('Breeding', 'waitStart', header(...), 166): one drawn state on the gray of the drawer, for try.cjs
const put = (v, n, m, h = HT) => ({ v, n, w: 410, h: h + 40, m: el('div', { width: 410, height: h + 40, boxSizing: 'border-box', padding: 20, background: X.ground, ...P.FONT }, m) });
module.exports = { ...P, X, W, HT, L, abs, type, text, right, mid, header, put, css };
