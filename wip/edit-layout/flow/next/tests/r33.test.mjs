// round 33, View: the pigs, their real sizes, and how any number of them stands in any pen: as they live, and lined up when the pen is opened.
// The floors of 92 real group pens (2 to 464 pigs) come from their 3D models: tools/penfloors.cjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const at = (f) => new URL('../' + f, import.meta.url), T = await import(at('vendor/three.module.min.js')), P = await import(at('pigs.module.js'));
const CLASS = ['sow', 'gilt', 'boar', 'finisher', 'grower', 'weaner', 'piglet'];
test('a pig has the measures of a real one, in every class', () => {
  CLASS.forEach((c) => { const L = P.CLASSES[c], [l, w, h] = P.sizeOf(T, c + '-stand'); assert.ok(l > L * 0.98 && l < L * 1.09, c + ' length ' + l); assert.ok(w > L * 0.2 && w < L * 0.36, c + ' width ' + w); assert.ok(h > L * 0.44 && h < L * 0.55, c + ' height ' + h); });
  // measured: a sow of 240 kg is 1.71 m long, 0.40 wide at the shoulder (the ears stand out a little more), 0.88 high
  const s = P.sizeOf(T, 'sow-stand'); assert.ok(Math.abs(s[2] - 0.88) < 0.05); assert.ok(s[1] < 0.56);
});
test('a pig that lies is low, its legs rest on the floor', () => {
  CLASS.forEach((c) => ['belly', 'side', 'sideB', 'sideT'].forEach((p) => { const h = P.sizeOf(T, c + '-' + p)[2] / P.CLASSES[c]; assert.ok(h < 0.34, c + '-' + p + ' stands ' + h); }));
  const B = P.sizeOf(T, 'sow-side'), k = P.sizeOf(T, 'sow-sideT'); assert.ok(B[1] > B[2] * 1.6 && k[1] < B[1], 'her legs reach out, and less when she draws them in');
});
test('a pig is cheap to draw, and cheaper from afar', () => {
  ['sow-stand', 'sow-side', 'finisher-belly', 'weaner-eat', 'piglet-belly'].forEach((k) => { const n = ['hi', 'lo', 'xs'].map((l) => P.triCount(T, k, l)); assert.ok(n[0] < 4300 && n[1] < 1500 && n[2] < 520 && n[0] > n[1] && n[1] > n[2], k + ' ' + n); });
});
test('every pig of a room is one copy that can be moved or put away, with its shadow', () => {
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} }; globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  const f = P.pigKit(T).field(); f.add('sow-stand', { x: 1, y: 0, z: 2, yaw: 0 }); f.add('weaner-belly', { x: 0, y: 0, z: 0, yaw: 1 }); f.add('weaner-belly', { x: 0.5, y: 0, z: 0, yaw: 1 }); const g = f.build(); ['hi', 'lo', 'xs'].forEach((l) => assert.equal(g[l].children.reduce((n, q) => n + q.count, 0), 3));
  const im = g.hi.children.find((q) => q.count === 2), o = im.userData.items[1], mt = new T.Matrix4(), v = new T.Vector3(); im.userData.place(1, Object.assign({}, o, { x: 4, z: 5 })); im.getMatrixAt(1, mt); v.setFromMatrixPosition(mt); assert.ok(Math.abs(v.x - 4) < 1e-6 && Math.abs(v.z - 5) < 1e-6); im.userData.place(1, Object.assign({}, o, { s: 0 })); im.getMatrixAt(1, mt); assert.equal(Math.abs(mt.elements[0]), 0); assert.ok(g.base.children.some((q) => q.userData.place));
});
test('the circles that keep pigs out of walls and out of each other cover the drawn body', () => {
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} }; globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) }; const kit = P.pigKit(T);
  ['stand', 'walk', 'eat', 'look', 'belly', 'bellyB', 'side', 'sideB', 'sideT'].forEach((pose) => ['sow', 'gilt', 'boar', 'finisher', 'grower', 'weaner'].forEach((c) => {
    const g = kit.geo(c + '-' + pose, 'hi'), a = g.attributes.position, L = P.CLASSES[c], C = P.bodyOf(pose).concat(P.tipOf(pose)), seen = new Set(); let far = 0;
    for (let q = 0; q < g.userData.body; q++) { const i = g.index.getX(q); if (seen.has(i)) continue; seen.add(i); let d = 9; for (const b of C) d = Math.min(d, Math.hypot(b[0] - a.getX(i) * 1.65 / L, b[1] - a.getZ(i) * 1.65 / L) - b[2]); far = Math.max(far, d * L / 1.65); }
    // (what stands out lies between two circles; it was 12 to 18 cm for a sow once, and she showed on the far side of a wall)
    assert.ok(far < L * 0.04, c + '-' + pose + ' stands out ' + (far * 100).toFixed(1) + ' cm'); }));
});
// ---------- the floor of a pen ----------
const room = (w, l, st, walls) => { const nx = Math.round(w / st), nz = Math.round(l / st), b = new Uint8Array(nx * nz); (walls || []).forEach(([x0, z0, x1, z1]) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * st - w / 2, z = (j + 0.5) * st - l / 2; if (x > x0 && x < x1 && z > z0 && z < z1) b[i + nx * j] = 1; } }); return P.penFloor(w, l, st, b, 0.12); };
test('a corner nobody can get to is no floor', () => {
  const G = room(6, 4, 0.05, [[1.2, -2, 1.3, 2]]); assert.equal(P.clearAt(G, 2.2, 0) > 0, true, 'a third of the pen, behind a wall, is still a pen'); const g = room(6, 4, 0.05, [[2.3, -2, 2.4, 2]]); assert.equal(P.clearAt(g, 2.7, 0), 0, 'a strip behind a wall is not'); assert.ok(Math.abs(P.clearAt(g, 0, 0) - 2) < 0.1);
});
// ---------- 92 real pens ----------
const KIND = { sows: 'sow', gilts: 'gilt', finishers: 'finisher', growers: 'grower', weaners: 'weaner', sick: 'sow', boar: 'boar', sow: 'sow' }, m = (l) => l.map((f) => { const o = {}; Object.keys(f).forEach((k) => { o[k] = f[k] / 100; }); return o; });
const PENS = JSON.parse(fs.readFileSync(at('../cases/pens/floors.json'), 'utf8')).filter((q) => q.n > 1 && q.kind !== 'litter').map((q) => {
  const b = new Uint8Array(q.nx * q.nz); let k = 0, v = 0; q.b.split(',').forEach((r) => { const n = parseInt(r, 36); b.fill(v, k, k + n); k += n; v = 1 - v; });
  const cls = KIND[q.kind], len = P.CLASSES[cls], G = P.penFloor(q.w, q.l, q.st, b, len * P.WIDE * 0.42), slots = /sow|gilt/.test(cls) ? q.slots.map((s) => { const sl = s.sl / 100, k = sl > 1.5 ? Math.min(1, (sl - 0.12) / (len * 1.075)) : 1, f = sl ? sl / 2 - 0.05 - len * k * 0.53 : 0; return { x: s.x / 100 + s.dx * f, z: s.z / 100 + s.dz * f, yaw: P.yawTo(s.dx, s.dz), k }; }) : []; return { id: q.id, n: q.n, cls, len, G, slots, feeds: q.feeds.map((o) => ({ x: o.x / 100, z: o.z / 100, a: o.a })), drinks: m(q.drinks), soft: m(q.soft), full: q.n * len * len * P.WIDE / G.area };
});
const body = (p, len) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = len / 1.65; return P.bodyOf(p.pose || 'stand').map((b) => [p.x + (b[0] * c + b[1] * s) * f, p.z + (-b[0] * s + b[1] * c) * f, b[2] * f]); };
const faults = (q, L, press) => { const B = L.map((p) => body(p, q.len)); let on = 0, wall = 0; B.forEach((a, i) => { if (a.some((c) => P.clearAt(q.G, c[0], c[1]) < c[2] * 0.78)) wall++; for (let j = 0; j < i; j++) if (Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) < q.len * 1.4 && a.some((c) => B[j].some((d) => Math.hypot(c[0] - d[0], c[1] - d[1]) < (c[2] + d[2]) * press))) { on++; break; } }); return on + wall; };
test('there are 92 real pens to test with, from 2 to 464 pigs', () => { assert.equal(PENS.length, 92); assert.equal(Math.min(...PENS.map((q) => q.n)), 3); assert.equal(Math.max(...PENS.map((q) => q.n)), 464); });
test('as they live: every pig is there, none on another, in a wall or in a trough', () => {
  let bad = []; PENS.forEach((q) => { const own = P.inStalls(q.G, q.n, q.slots, q.len), inn = q.slots.slice(0, own), G2 = P.hold(q.G, inn, q.len), L = P.scatter(P.makeRng(q.n * 31 + 7), G2, q.n - own, { cls: q.cls, len: q.len, feeds: q.feeds, drinks: q.drinks, soft: q.soft }); assert.equal(L.length + own, q.n, q.id + ' has all its pigs'); if (faults(q, L, 0.8)) bad.push(q.id);
    const stand = inn.map((p) => body(p, q.len * p.k)); if (L.some((p) => body(p, q.len).some((c) => stand.some((b) => b.some((d) => Math.hypot(c[0] - d[0], c[1] - d[1]) < (c[2] + d[2]) * 0.85))))) bad.push(q.id + ' in a sow at the trough'); });
  assert.ok(bad.length <= 2, 'pigs on one another in ' + bad); 
});
test('as they live: hardly a pig on her feet hides the one behind her, and some eat', () => {
  // (seen from the front of the pen, a little from the right, as a room opens)
  let hid = 0, all = 0, eat = 0, fed = 0; PENS.forEach((q) => { const G = Object.assign({}, q.G, { view: [-Math.sin(0.36), -Math.cos(0.36)] }), own = P.inStalls(G, q.n, q.slots, q.len), l = P.scatter(P.makeRng(q.n * 31 + 7), P.hold(G, q.slots.slice(0, own), q.len), q.n - own, { cls: q.cls, len: q.len, feeds: q.feeds, drinks: q.drinks, soft: q.soft });
    hid += P.hides(G, l, q.len); all += l.length; if (q.feeds.length && l.length > 2) { fed++; if (own || l.some((p) => p.pose === 'eat')) eat++; } });
  assert.ok(hid < all * 0.03, hid + ' of ' + all + ' hide another one'); assert.ok(eat > fed * 0.75, eat + ' of ' + fed + ' pens with a feeder have a pig that eats');
});
test('full pens: in half of them at least somebody eats, and few lie parked in long rows', () => {
  let fed = 0, eat = 0, all = 0, par = 0; PENS.filter((q) => q.full > 0.5 && q.n >= 8 && q.n <= 80 && !q.slots.length).forEach((q) => { const G = Object.assign({}, q.G, { view: [-Math.sin(0.36), -Math.cos(0.36)] }), l = P.scatter(P.makeRng(q.n * 31 + 7), G, q.n, { cls: q.cls, len: q.len, feeds: q.feeds, drinks: q.drinks, soft: q.soft }), W = q.len * P.WIDE;
    if (q.feeds.length) { fed++; if (l.some((p) => p.pose === 'eat')) eat++; }
    // parked: two neighbours or more that lie the same way, to 7 degrees
    all += l.length; par += l.filter((p) => l.filter((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < W * 1.6 && Math.abs(((p.yaw - o.yaw + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2) < 0.12).length > 1).length; });
  assert.ok(fed > 5 && eat >= fed * 0.5, eat + ' of ' + fed + ' full pens have a pig that eats'); assert.ok(par < all * 0.28, par + ' of ' + all + ' lie parked');
});
test('nobody on her feet stands in front of the head of one that lies, where there is room', () => {
  let bad = 0, all = 0; PENS.filter((q) => q.full < 0.5).forEach((q) => { const v = [-Math.sin(0.36), -Math.cos(0.36)], G = Object.assign({}, q.G, { view: v.slice() }), own = P.inStalls(G, q.n, q.slots, q.len), k = q.len / 1.65, l = P.scatter(P.makeRng(q.n * 31 + 7), P.hold(G, q.slots.slice(0, own), q.len), q.n - own, { cls: q.cls, len: q.len, feeds: q.feeds, drinks: q.drinks, soft: q.soft }).map((p) => [p, body(p, q.len)]);
    l.forEach(([p, a]) => { if (!/^(belly|side)/.test(p.pose)) return; all++; const h = a[6]; if (l.some(([o, b]) => o !== p && !/^(belly|side|eat)/.test(o.pose) && b.slice(0, 6).some((c) => { const on = (h[0] - c[0]) * v[0] + (h[1] - c[1]) * v[1], off = (h[0] - c[0]) * -v[1] + (h[1] - c[1]) * v[0]; return on > 0 && on < 0.5 * k && Math.abs(off) < 0.2 * k; }))) bad++; }); });
  assert.ok(bad < all * 0.01, bad + ' of ' + all + ' heads are behind a standing pig');
});
test('the pig a sign is about is one that is seen well and does not eat', () => {
  PENS.forEach((q) => { const G = Object.assign({}, q.G, { view: [-Math.sin(0.36), -Math.cos(0.36)] }), l = P.scatter(P.makeRng(q.n * 31 + 7), G, q.n, { cls: q.cls, len: q.len, feeds: q.feeds, drinks: q.drinks, soft: q.soft }), f = P.foremost(G, l, q.len, 2);
    assert.ok(new Set(f).size === l.length && (l.length === q.n || q.slots.length), q.id + ' keeps all its pigs'); /* (the floor alone does not hold the ones that stand in stalls) */ if (l.filter((p) => p.pose !== 'eat').length > 3) assert.ok(f[0].pose !== 'eat', q.id + ': the marked pig eats');
    const c = body(f[0], q.len), hid = f.slice(1).some((p) => { const b = body(p, q.len); return c.slice(1, 5).filter((x) => b.slice(0, 6).some((y) => { const on = (x[0] - y[0]) * G.view[0] + (x[1] - y[1]) * G.view[1], off = (x[0] - y[0]) * -G.view[1] + (x[1] - y[1]) * G.view[0]; return on > 0 && on * 0.72 < (x[2] + y[2]) * 0.8 && Math.abs(off) < y[2] * 0.7; })).length > 2; });
    assert.ok(!hid || q.full > 0.6, q.id + ': the marked pig is behind another one'); });
});
test('lined up: every pig is there, side by side, all one way in rows, none on another (in a pen with stalls nobody lines up)', () => {
  let bad = []; PENS.filter((q) => !q.slots.length).forEach((q) => {
    const R = P.lineAll(P.makeRng(5), q.G, q.n, { cls: q.cls, len: q.len }); assert.equal(R.pigs.length, q.n, q.id); const free = R.pigs; if (faults(q, free, 0.84)) bad.push(q.id);
    const ways = new Set(free.map((p) => p.yaw.toFixed(2))); assert.ok(ways.size <= 2, q.id + ' looks ' + ways.size + ' ways');
  }); assert.ok(bad.length <= 2, 'not clean: ' + bad);
});
test('the same pen always looks the same, and does not keep one waiting', () => {
  const q = PENS.find((p) => p.id === 'grow-17'), go = () => P.scatter(P.makeRng(3), q.G, q.n, { cls: q.cls, len: q.len, feeds: q.feeds }), a = go(), t0 = performance.now(); assert.deepEqual(go(), a); assert.ok(performance.now() - t0 < 400);
});
test('a few pigs lie together and away from the feed; some eat', () => {
  const G = room(5, 6, 0.05), feeds = [{ x: 0, z: 2.8 }]; let eat = 0, lie = 0, near = 0, wall = 0; for (let s = 1; s < 12; s++) { const L = P.scatter(P.makeRng(s), G, 12, { cls: 'sow', len: 1.72, feeds }); assert.equal(L.length, 12); L.forEach((p) => { if (p.pose === 'eat') eat++; if (/belly|side/.test(p.pose)) { lie++; if (Math.hypot(p.x, p.z - 2.8) < 1.2) near++; if (P.clearAt(G, p.x, p.z) < 0.95) wall++; } }); }
  assert.ok(eat >= 8, eat + ' eat'); assert.ok(lie > 80 && lie < 125, lie + ' lie'); assert.ok(near < lie * 0.08, near + ' of ' + lie + ' lie at the feed'); assert.ok(wall > lie * 0.4, wall + ' of ' + lie + ' lie at a wall');
});
test('more pigs than a pen can hold: as many as stand there side by side, lying and in line', () => { const G = room(2, 2, 0.05), a = P.scatter(P.makeRng(1), G, 30, { cls: 'finisher', len: 1.3 }).length; assert.ok(a > 4 && a < 11, a + ' of 30'); assert.equal(P.lineAll(P.makeRng(1), G, a, { cls: 'finisher', len: 1.3 }).pigs.length, a); });
// ---------- a litter ----------
test('a litter lies at her belly between her legs, or asleep in the warm', () => {
  const field = () => { const a = []; return { a, add: (k, o) => a.push([k, o]) }; }, f = field(); P.litterAt(f, P.makeRng(7), { x: 0, z: 0, y: 0, yaw: 0, belly: 1, litter: 12, mode: 'suck' }); assert.equal(f.a.length, 13); assert.match(f.a[0][0], /^sow-side/); f.a.slice(1).forEach(([k, o]) => { assert.match(k, /^piglet/); assert.ok(o.z > 0.3 && o.z < 0.6 && Math.abs(o.x) < 0.75, 'at ' + o.x + ', ' + o.z); });
  const g = field(); P.litterAt(g, P.makeRng(3), { x: 0, z: 0, y: 0, yaw: 0, belly: 1, litter: 10, mode: 'heap', heat: { x: 0.2, z: 0.9 } }); g.a.slice(1).forEach(([, o]) => assert.ok(Math.hypot(o.x - 0.2, o.z - 0.9) < 0.42));
});
// ---------- who lives where ----------
const src = fs.readFileSync(at('view.pens.js'), 'utf8'), C = new Function('Component', 'PIGS_MODULE', src + '; return { C: Component.prototype, kind: pigKind, n: pigsIn };')(function Component() {}, P);
const farm = (rooms, types, stock) => Object.assign(Object.create(C.C), { M: () => ({ rooms, types, stock }), Dv: () => ({ room: Object.fromEntries(rooms.map((r) => [r.id, { pens: r.pens }])) }), E: { typicalPer: () => 1 }, hs: (t) => { let h = 7; for (const x of t) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h; } });
const TY = [{ id: 'st', uses: ['Gestation'], perPen: { Gestation: 1 } }, { id: 'gr', uses: ['Gestation'], perPen: { Gestation: 12 } }, { id: 'fi', uses: ['Finishing'], perPen: { Finishing: 25 } }];
test('a new room gets the pigs its pens are made for; its name says how many', () => {
  const r = { id: 'x', name: 'X', pens: [1, 2, 3, 4].map((i) => ({ code: 'A' + i, type: 'fi' })) }, plan = { cell: { x: {} }, room: { x: {} } }; farm([r], TY).pkPlan(plan, false); const c = Object.values(plan.cell.x); assert.ok(c.length >= 3 && c.every((q) => q.kind === 'finishers' && q.n >= 20 && q.n <= 25)); assert.equal(plan.room.x.short, c.reduce((a, q) => a + q.n, 0) + ' finishers');
});
test('stalls that became a group pen hold a group, and pens that are gone hold nobody', () => {
  const r = { id: 'g', name: 'G', pens: [{ code: 'A1', type: 'gr' }, { code: 'B1', type: 'st' }] }, plan = { cell: { g: { A1: { kind: 'sow', tag: '1' }, B1: { kind: 'sow', tag: '2' }, C9: { kind: 'sow', tag: '3' } } }, room: { g: { short: '3 sows' } } }; farm([r], TY).pkPlan(plan, false);
  assert.equal(plan.cell.g.C9, undefined); assert.equal(plan.cell.g.B1.tag, '2', 'who still fits stays'); assert.equal(plan.cell.g.A1.kind, 'sows'); assert.ok(plan.cell.g.A1.n > 9); assert.equal(plan.room.g.short, plan.cell.g.A1.n + 1 + ' sows');
});
test('a farm set up from nothing stays empty, and the real number of pigs wins', () => {
  const r = { id: 'x', name: 'X', pens: [{ code: 'A1', type: 'gr' }] }, plan = { cell: { x: {} }, room: { x: {} } }; farm([r], TY).pkPlan(plan, true); assert.deepEqual(plan.cell.x, {}); const p2 = { cell: { x: {} }, room: { x: {} } }; farm([r], TY, { x: { A1: { kind: 'sows', n: 7 } } }).pkPlan(p2, true); assert.equal(p2.room.x.short, '7 sows');
});
test('who is in a pen: IDs are all different, the ones that need a look come with their reason', () => {
  const c = { kind: 'sows', n: 300, flag: { lvl: 'urgent', why: 'Lame', n: 2 } }, f = Object.assign(farm([], TY), { IP: { cell: { r: { A1: c } } } }), w = f.gpPeople('r', 'A1'); assert.equal(w.length, 300); assert.equal(new Set(w.map((p) => p.id)).size, 300); assert.deepEqual(w.filter((p) => p.st).map((p) => p.why), ['Lame', 'Lame']);
  assert.equal(f.gpGroupCell('r', 'A1'), c); assert.equal(C.kind({ kind: 'finishers' }).one, 'finisher'); assert.equal(C.n({ kind: 'sow' }), 1); assert.equal(C.n({}), 0);
});
