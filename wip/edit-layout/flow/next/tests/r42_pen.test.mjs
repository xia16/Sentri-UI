// round 42, the pen editor without a screen: what the card counts is drawn, the dots are clear of it, Turn and Undo in a stall, and the words
import test from 'node:test'; import assert from 'node:assert/strict'; import { PEN_KIT, T, open, step, put } from './pen_steps.mjs';
const E4 = (ed, parts) => ({ base: ed.base, w: ed.w, l: ed.l, parts: parts || ed.parts });
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// how many of a part are drawn: the groups of its model
const drawn = (c, ed) => c.flEdLines(E4(ed)).map((l) => l.filter((u) => u.g).length);
const asked = (c, ed) => ed.parts.map((p) => { const o = p.opt || {}; return p.kind !== 'drinker' || o.type === 'infeed' || c.flEdTwin(ed, p) ? null : (o.n || 1) * (o.shared && o.type !== 'tank' && /left|right/.test(p.at) ? 2 : 1); });
test('F10: as many drinkers are drawn as were asked for, whatever is done to the pen', () => {
  let n = 0; PEN_KIT.PRESETS.forEach((q, a) => { for (let r = 0; r < 3; r++) { const { c, ed } = open(q.id), R = rng(4200 + a * 10 + r); if (c.flEdKind(ed) === 'stall') return; for (let s = 0; s < 14 && ed.parts.length < 12 && ed.w < 2500; s++) { const k = step(c, ed, R), d = drawn(c, ed), w = asked(c, ed); ed.parts.forEach((p, i) => { if (w[i] == null) return; n++; assert.equal(d[i], w[i], q.id + ' ' + r + ' ' + JSON.stringify([k, p, ed.w, ed.l])); }); } } }); assert.ok(n > 300, n + ' looked at');
});
test('a row of drinkers put to the head of a crate is the one of the crate, and that is said', () => {
  const { c, ed, said } = open('crate'), hd = c.flEdHeadAt(ed.parts); ed.parts = ed.parts.filter((p) => p.kind !== 'drinker').concat([{ uid: 70, kind: 'drinker', at: 'back', opt: { type: 'swing', n: 3 } }]); c.flEdAfter();
  c.flEdCommit(ed.parts.map((p) => (p.uid === 70 ? Object.assign({}, p, { at: hd, pos: 50 }) : p)), ed.w, ed.l, ed.parts.length - 1); const d = ed.parts.find((p) => p.uid === 70); assert.ok(!(d.opt.n > 1) && d.opt.type === 'nipple', JSON.stringify(d)); assert.equal(said.pop(), 'A crate has one drinker');
});
test('F10: + goes on as long as there is room on that wall, then says how many there is room for', () => {
  const { c, ed, said } = open('nursery'), i = ed.parts.findIndex((p) => p.kind === 'drinker'), at = ed.parts[i].at; ed.sel = i;
  for (let k = 0; k < 14; k++) { c.flEdAct('dn', '1'); assert.equal(ed.parts[i].at, at); assert.equal(drawn(c, ed)[i], ed.parts[i].opt.n); } assert.ok(ed.parts[i].opt.n >= 10, 'nipples: ' + ed.parts[i].opt.n);
  c.flEdAct('kind', 'bowl'); for (let k = 0; k < 14; k++) c.flEdAct('dn', '1'); const n = ed.parts[i].opt.n; assert.ok(n >= 6 && n < 12, 'bowls: ' + n); assert.equal(ed.parts[i].at, at); assert.equal(said.pop(), 'There is room for ' + n + ' here');
});
test('F9: a dot of the pen stands clear of what is drawn at its wall, wherever there is a place for it', () => {
  let n = 0; PEN_KIT.PRESETS.concat(PEN_KIT.PRESETS).forEach((q, a) => { const { c, ed } = open(q.id), R = rng(900 + a); if (a >= PEN_KIT.PRESETS.length) { if (c.flEdKind(ed) !== 'group') return; ed.pair = true; c.flEdBuild(); } for (let s = 0; s < 8; s++) { if (s) step(c, ed, R); ed.sel = null; ed.card = null; ed.tray = false; const bs = c.flEdDrawn(ed), pr = ed.pair ? ed.w / 2 : 0;
    c.flEdDots(ed).forEach((d) => { const t = d.id.slice(4), v = t === 'l' || t === 'r', mir = ed.pair && !v, u = v ? d.z : mir ? ed.w / 2 - Math.abs(d.x - pr) : d.x, S = v ? ed.l : ed.w, sd = ed.pair && t === 'r' ? 'l' : t, on = bs.filter((b) => (b.at ? { left: 'l', right: 'r', back: 'b', front: 'f' }[b.at] === sd : { l: b.x0 < 15 - ed.w / 2, r: b.x1 > ed.w / 2 - 15, b: b.z0 < 15 - ed.l / 2, f: b.z1 > ed.l / 2 - 15 }[sd])).map((b) => (v ? [b.z0, b.z1] : [b.x0, b.x1])), far = (x) => Math.min(999, ...on.map((b) => Math.max(b[0] - x, x - b[1])));
      n++; if ([-0.44, -0.38, -0.27, -0.12, 0, 0.12, 0.27, 0.38, 0.44].some((k) => far(mir ? ed.w / 2 - Math.abs(k) * 2 * ed.w : k * S) > 12)) assert.ok(far(u) > 12, q.id + ' ' + d.id + ' ' + Math.round(far(u)) + ' ' + JSON.stringify(ed.parts)); }); } }); assert.ok(n > 300, n + ' dots');
});
test('F6: in a single stall the trough and the water in it have one place, a nipple three', () => {
  const { c, ed } = open('gest'), fi = ed.parts.findIndex((p) => p.kind === 'feeder'), di = ed.parts.findIndex((p) => p.kind === 'drinker'); assert.equal(c.flEdCanTurn(ed.parts[fi]), false);
  ed.sel = fi; ed.drag = { x0: 0, y0: 0 }; const s = c.flEdSnap('feeder', 5, 90, ed, fi, []); ed.drag = null; const parts = ed.parts.map((p, i) => (i === fi ? Object.assign({}, p, s) : p)), n0 = ed.hist.length; c.flEdCommit(parts, ed.w, ed.l, fi); assert.equal(ed.hist.length, n0, 'let go where it was: no step');
  ed.parts[di].opt = Object.assign({}, ed.parts[di].opt, { type: 'infeed' }); assert.equal(c.flEdCanTurn(ed.parts[di]), false); ed.parts[di].opt.type = 'nipple'; assert.equal(c.flEdCanTurn(ed.parts[di]), true);
  const seen = []; for (let k = 0; k < 6; k++) { c.flEdTurn(ed.parts.findIndex((p) => p.kind === 'drinker')); seen.push(ed.parts.find((p) => p.kind === 'drinker').at); } assert.deepEqual(seen, ['left', 'right', 'front', 'left', 'right', 'front']); assert.equal(ed.hist.length, n0 + 6);
});
test('F5, F11 and the ends of the numbers: no Turn for a lamp that hangs free, one pig stays one without a step, the card stays after Undo', () => {
  const { c, ed } = open('custom'); assert.equal(c.flEdCanTurn({ kind: 'lamp', at: 'middle', opt: { x: 0, z: 0 } }), false); assert.equal(c.flEdCanTurn({ kind: 'mat', at: 'middle', opt: { x: 0, z: 0 } }), true);
  ed.per = 1; const n0 = ed.hist.length; c.flEdPer(-1); assert.equal(ed.hist.length, n0); c.flEdPer(1); assert.equal(ed.per, 2); assert.equal(ed.hist.length, n0 + 1);
  ed.card = { floor: true, snap: c.flEdState(ed) }; c.flEdUndo(); assert.ok(ed.card && ed.card.floor); assert.equal(ed.card.snap, c.flEdState(ed), 'what was undone does not come back with Cancel');
});
test('the places of a trough with dividers are the places drawn, also in a pen made smaller than the trough', () => {
  const { c, ed } = open('custom'), n = []; put(c, ed, 'feeder', 0, 5 - ed.l / 2, -1); const i = ed.sel = ed.parts.findIndex((p) => p.kind === 'feeder'); c.flEdAct('kind', 'spaces'); c.flEdPartSize('l', 296);
  for (let k = 0; k < 6; k++) { c.flEdBuild(); let d = 0; c.flEdObj(i, c.flE.b).traverse((m) => { const q = m.isMesh && m.geometry.parameters; if (q && q.width === 2.4 && q.height === 52) d++; }); n.push(c.flEdPlaces(ed, ed.parts[i])); assert.equal(n[k], d - 1, ed.w + ' ' + JSON.stringify(ed.parts[i])); c.flEdSize('w', -30); } assert.ok(n[0] > n[5], n.join());
});
// the boxes of everything drawn, as one word: two pens that look the same have the same
const look = (c) => { c.flEdBuild(); c.flE.group.updateMatrixWorld(true); const o = []; c.flE.group.traverse((m) => { if (!m.isMesh) return; const b = new T.Box3().setFromObject(m); o.push([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v * 200)).join()); }); return o.sort().join('|'); };
test('Turn shows, whatever was undone before, or the part has no Turn; Delete shows too', () => {
  let n = 0; PEN_KIT.PRESETS.forEach((q, a) => { const { c, ed } = open(q.id), R = rng(377 + a * 10); for (let s = 0; s < 7 && ed.parts.length < 12; s++) { if (s && c.flEdKind(ed) !== 'stall') step(c, ed, R);
    for (let i = 0; i < ed.parts.length; i++) { const p = ed.parts[i], h = ed.hist.length, w0 = look(c), w = q.id + ' ' + s + ' ' + JSON.stringify(p); if (c.flEdCanTurn(p) && !c.flEdWallable(ed, p)) { ed.sel = i; c.flEdTurn(i); n++; if (ed.hist.length > h) { assert.notEqual(look(c), w0, 'Turn ' + w); c.flEdUndo(); } }
      if (!s) { ed.sel = i; c.flEdRemove(i); assert.notEqual(look(c), w0, 'Delete ' + w); c.flEdUndo(); } } } }); assert.ok(n > 120, n + ' turned');
  { const { c, ed } = open('custom'); put(c, ed, 'area', 0, 0, -1); const i = ed.parts.findIndex((p) => p.kind === 'area'), o = ed.parts[i].opt; ed.sel = i; o.w = o.l = 150; assert.equal(c.flEdCanTurn(ed.parts[i]), false, 'a square'); ['none', 'all', 'open'].forEach((f) => { ed.parts[i].opt = Object.assign({}, ed.parts[i].opt, { fence: f, n: 3 }); for (let k = 0; k < 4; k++) { const w0 = look(c); c.flEdTurn(i); assert.notEqual(look(c), w0, 'a square with bays, fence ' + f); } }); }
  const { c, ed } = open('grow'); put(c, ed, 'thing', 0, 0, -1); const i = ed.parts.findIndex((p) => p.kind === 'thing'), w = () => ed.parts[i].opt.w; const w0 = w(); c.flEdTurn(i); c.flEdUndo(); put(c, ed, 'thing', 10, 30, i); const j = ed.parts.findIndex((p) => p.kind === 'thing'); c.flEdTurn(j); assert.notEqual(ed.parts[j].opt.w, w0, 'Turn, Undo, moved, Turn');
});
test('what is round and stands free has no Turn, a row of it has', () => {
  const { c } = open('custom'), m = (kind, type, n) => c.flEdCanTurn({ kind, at: 'middle', opt: { type, n, x: 0, z: 0 } }); assert.deepEqual([m('feeder', 'tube'), m('feeder', 'drop'), m('feeder', 'drop', 2), m('drinker', 'swing', 1), m('drinker', 'swing', 3), m('feeder', 'dry'), m('drinker', 'bowl')], [false, false, true, false, true, true, true]);
});
test('two crates in one pen: their creep box belongs to them, a lamp or a mat is drawn wherever it is let go', () => {
  const { c, ed } = open('twin'); assert.ok(!ed.parts.some((p) => p.kind === 'box')); assert.ok(!c.flEdParts(ed).some((p) => p.k === 'box')); assert.equal(c.flEdCanTurn(ed.parts.find((p) => p.kind === 'crate')), false);
  ['lamp', 'mat'].forEach((k) => [[-170, -100], [170, 100]].forEach((q) => { const w0 = look(c); put(c, ed, k, q[0], q[1], -1); assert.notEqual(look(c), w0, k); c.flEdUndo(); }));
  const w0 = look(c); ed.sel = ed.parts.findIndex((p) => p.kind === 'crate'); c.flEdAct('nest'); assert.notEqual(look(c), w0, 'the switch takes the creep box away');
});
test('F10: a row that a new gate leaves no room for goes to another wall, not before the gate', () => {
  const { c, ed } = open('flatdeck'); put(c, ed, 'box', 95, 95, -1); put(c, ed, 'drinker', 25, -114, -1); put(c, ed, 'gate', -40, -116, -1);
  const L = c.flEdLines(E4(ed)), on = (i) => L[i].map((u) => u.q.map((v) => v[0])).flat(), g = ed.parts.findIndex((p) => p.kind === 'gate' && p.at === 'back'), a = Math.min(...on(g)), b = Math.max(...on(g));
  ed.parts.forEach((p, i) => { if (p.kind !== 'drinker') return; assert.equal(L[i].filter((u) => u.g).length, p.opt.n || 1); if (p.at === 'back') assert.ok(Math.min(...on(i)) > b - 3 || Math.max(...on(i)) < a + 3, JSON.stringify(p)); });
});
