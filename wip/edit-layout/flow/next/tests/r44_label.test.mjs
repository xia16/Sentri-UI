// round 44, label: messages beside the card that is really there, and names, letters and numbers that make way for each other without leaving their place
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const S = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const method = (f, n) => { const m = S(f).match(new RegExp('\\n  ' + n + '\\([^\\n]*\\) \\{[\\s\\S]*?(\\},\\n|\\n  \\},)')); return m ? '  ' + m[0].trim() : ''; };
function V() {} new Function('Component', 'PIGS_MODULE', 'PEN_KIT', S('view.r9.js'))(V, {}, {});
const P3 = (x, y, z) => ({ x, y, z, clone() { return P3(this.x, this.y, this.z); } });
test('a message ends left of the card that is open, however wide that card is', () => {
  function C() {} new Function('Component', 'PEN_KIT', S('flow.guide.js'))(C, {}); const box = (l, r) => ({ getBoundingClientRect: () => ({ left: l, right: r, width: r - l }) });
  for (const w of [320, 352, 400]) for (const u of [{ vm: 'edit', view: 'zone' }, { vm: 'edit', view: 'room' }, { vm: 'edit', view: 'farm' }]) { let asked = null; const c = Object.assign(new C(), { ovS: () => ({}), FL: { sel: { k: 'lane', i: 0 } }, plc: {}, labelsEl: { parentNode: Object.assign(box(73, 1433), { querySelectorAll: () => [box(1421 - w, 1421)] }) }, gdSpot: (h, l, r) => { asked = r; return { box: { l: 0, r: r, b: 12 } }; } }); c.gdToast(Object.assign({ toast: { text: 'x' } }, u)); assert.ok(asked >= w + 12, u.view + ', card of ' + w + ' px: the message ends ' + asked + ' px from the right'); }
});
test('the number of a very small pen tries a small step first, beside its own pen', () => {
  const rm = { id: 'r', pens: [] }, c = Object.assign({ camera: 1, Y: { YF: 0 }, flRm: () => rm, wpos: (r, x, y, z) => P3(x, y, z), flS: (p) => ({ x: p.x * 12, y: p.z * 12 }) }, new Function('return {' + method('flow.ui.js', 'flPenAside') + '}')());
  const l = c.flPenAside({ roomId: 'r', pen: { x: 0, z: 0, sx: 2, sz: 0.7, front: [1, 0] } }) || []; assert.ok(l.length > 8, 'there are places to try'); assert.ok(Math.hypot(...l[0]) <= 12); assert.ok(l.some((d) => Math.hypot(d[0], d[1]) > 23), 'and then the larger ones');
});
const W = 1200, H = 800, rect = (L) => ({ l: L.sx - L.w / 2, r: L.sx + L.w / 2, t: L.sy - L.h / 2, b: L.sy + L.h / 2 }), hit = (a, b, m) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m / 2 && a.b > b.t - m / 2;
test('Farm view: when no common step is free for the row of letters, the one under a warning sign goes on by itself', () => {
  const v = new V(), ls = [0, 1, 2, 3, 4].map((i) => ({ kind: 'lane', vis: true, roomId: 'r', lane: i, sx: 300 + i * 60, sy: 700, w: 34, h: 34, pos: P3(300 + i * 60, 0, 700), rm: { gm: { lanes: [{}, {}, {}, {}, {}] } } })), pens = ls.map((L, i) => ({ kind: 'pen', roomId: 'r', pen: { lane: i, j: 0 }, pos: P3(L.sx, 0, 600) }));
  // a sign on the letter of the third lane, others above and below in the neighbours' way, so that no step suits all five
  const signs = [[420, 700], [300, 726], [540, 742], [360, 762], [480, 665], [300, 640], [540, 625]].map((q) => ({ kind: 'flag', vis: true, roomId: 'r', sx: q[0], sy: q[1], w: 26, h: 26 }));
  Object.assign(v, { FLOWMODE: true, IP: {}, W: W, H: H, flowOn: () => false, labels: new Map(ls.concat(pens).map((L, i) => [i, L])) }); v.vwRowAside(ls.concat(signs), rect, () => false, (p) => ({ x: p.x, y: p.z }), { roomId: 'r' }, true);
  const on = ls.filter((L) => signs.some((s) => hit(rect(L), rect(s), 7))); assert.equal(on.length, 0, 'letters still under a sign: ' + on.map((L) => L.lane)); ls.forEach((L, i) => { assert.ok(Math.abs(L.sy - 700) <= 66 && Math.abs(L.sx - 300 - i * 60) < 1, 'lane ' + i + ' stays in its own line'); });
});
test('the last number of a lane steps aside from the name of a narrow space, and stays beside its own pen', () => {
  const v = new V(); assert.equal(typeof v.vwSpaceNo, 'function', 'there is such a step'); const rm = { id: 'r', pens: [] }, near = [[10, 0], [-10, 0], [0, 10], [0, -10], [24, 0], [0, 24], [0, -24]];
  const num = { kind: 'pen', vis: true, roomId: 'r', rm: rm, pen: { jr: 3, x: 400, z: 300, sx: 60, sz: 20 }, sx: 400, sy: 300, w: 30, h: 16 }, first = { kind: 'pen', vis: true, roomId: 'r', rm: rm, pen: { jr: 1, x: 400, z: 320, sx: 60, sz: 20 }, sx: 400, sy: 320, w: 30, h: 16 }, name = { kind: 'space', vis: true, roomId: 'r', sx: 400, sy: 283, w: 40, h: 18 };
  Object.assign(v, { W: W, H: H, camera: 1, Y: { YF: 0 }, vwRunN: () => 4, wpos: (r, x, y, z) => P3(x, y, z), flS: (p) => ({ x: p.x, y: p.z }), flPenAside: () => near, flPenLost: () => false }); if (!v.inPoly) v.inPoly = (c, x, y) => x > c[0][0] && x < c[1][0] && y > c[0][1] && y < c[2][1];
  const on = v.vwSpaceNo([num, first, name], rect, () => false, [], { roomId: 'r' }); assert.equal(on(rect(num)), false, 'free of the name'); assert.ok(Math.hypot(num.sx - 400, num.sy - 300) <= 12, 'a small step'); assert.deepEqual([first.sx, first.sy], [400, 320], 'other numbers stay');
  // a name that goes itself, because a mark lies on it, moves nobody
  num.sx = 400; num.sy = 300; v.vwSpaceNo([num, name], rect, () => false, [rect(name)], { roomId: 'r' }); assert.deepEqual([num.sx, num.sy], [400, 300]);
});
