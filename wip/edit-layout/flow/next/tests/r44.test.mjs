// round 44: what the fourth pass of testers and the random hand found after round 43
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as E from '../layout.engine.js'; import { begin, act } from '../../tools/fuzz.mjs';
const sketch = () => JSON.parse(fs.readFileSync(new URL('../farms/sketch.json', import.meta.url), 'utf8'));
const over = (d, r) => { const q = E.derive(d).room[r.id], P = q.pens.concat(q.spaces || []).map((p) => [p.u - p.su / 2, p.u + p.su / 2, p.v - p.sv / 2, p.v + p.sv / 2]); let n = 0; P.forEach((a, i) => P.slice(i + 1).forEach((b) => { if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 5 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 5) n++; })); return n; };
test('a lane across a room with cut corners never lies on a longer lane, however wide the room is pulled', () => {
  for (const lane of [0, 1]) {
    let d = sketch(); const id = d.rooms.find((x) => /Sketch/.test(x.name)).id, go = (o) => { const r = E.applyOps(d, [o].flat()); assert.deepEqual(r.problems, []); d = r.doc; return d.rooms.find((x) => x.id === id); };
    go([{ op: 'add_pen_type', id: 'sp', name: 'Space', uses: ['Gestation'], perPen: { Gestation: 1 }, w: 240, l: 400, space: true }, { op: 'add_run', room: id, lane, type: 'sp', n: 1 }]);
    for (let w = 1860; w < 3500; w += 400) { const r = go({ op: 'set_room_size', room: id, w, l: 1215, clear: true }); assert.equal(over(d, r), 0, w + ' cm wide, lane ' + 'AB'[lane] + ' is the longer one'); }
  }
});

test('a path that goes along with its room does not come to lie on itself, out and back over the same ground', async () => {
  const H = await begin('room:working:69', {});
  for (const a of [["click",["a","","Add path"],false],["map",{"at":[5.05,28.843757300637662]}],["map",{"at":[5.05,24.5]}],["pull",["pm","0",""],-13,-82,null],["drag",{"room":"barn-1","f":[0.5806576125323772,0.3475031001493335]},{"room":"barn-1","f":[0.510864919051528,0.5686476154252886]},null],["click",["k","room:barn-1",""],false],["click",["fl","addlane",""],false],["click",["fl","endrow:door",""],false]]) await act(H, a);
  H.doc.paths.forEach((p) => p.pts.forEach((b, i, L) => { if (!i || i === L.length - 1) return; const a = L[i - 1], c = L[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; assert.ok(!(u[0] * v[0] + u[1] * v[1] < 0 && Math.abs(u[0] * v[1] - u[1] * v[0]) / Math.max(Math.hypot(...u), Math.hypot(...v)) < 8), JSON.stringify(L)); }));
});
test('a row of stalls at the front wall can be copied: the pen grows, and the copy stands behind it', async () => {
  const H = await begin('room:heldout:68', {});
  for (const a of [['click', ['k', 'room:barn-1', '']], ['click', ['k', 'lane:1', '']], ['click', ['fl', 'pick:open', '']], ['click', ['fl', 'np:open', '']], ['click', ['fl', 'np:pick:gstalls', '']], ['click', ['fl', 'ed:quarter', '']], ['drag', { ed: [0.47, 0.04] }, { ed: [0.57, 0.65] }, null]]) await act(H, a);
  const ed = () => H.P.FL.ed, rows = () => ed().parts.filter((p) => p.kind === 'stalls'); assert.equal(rows().length, 1); assert.equal(ed().sel, 2);
  const l = ed().l; await act(H, ['click', ['fl', 'ed:copy', '']]); assert.equal(rows().length, 2, ed().msg); assert.ok(ed().l > l); assert.doesNotMatch(ed().msg, /as wide as it can be/);
});
