// round 43, old: the rules behind what was found on farms built from nothing
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const guide = vm.runInNewContext(src('flow.guide.js').split('Object.assign(Component.prototype')[0] + '; guideText');
test('a room whose lane has no pens yet says how they get in', () => {
  assert.equal(guide({ at: 'room', lanes: 0, empty: true })[1], 'Click the lane to put pens in it');
  assert.equal(guide({ at: 'room', lanes: 2, empty: true, over: 'strip' })[1], 'Click the lane to put pens in it');
  assert.equal(guide({ at: 'room', lanes: 0, empty: false })[1], 'Drag the door or a wall to move it');
  assert.match(guide({ at: 'room', lanes: 2, empty: true })[1], /^Drag pens, doors or walls/);
});
const farmNet = vm.runInNewContext(src('flow.net.js') + '; farmNet');
test('a way out of a gap of 80 cm stays that narrow until the longer room beside it ends', () => {
  const long = { id: 'a', x0: -5, z0: -12, x1: 3.5, z1: 12.5 }, short = { id: 'b', x0: 4.3, z0: -4.5, x1: 11.8, z1: 5 };
  const ways = farmNet({ rooms: [long, short], doors: [{ id: 'a:0', room: 'a', main: true, x: -0.75, z: -12, nx: 0, nz: -1, w: 1.6 }, { id: 'b:0', room: 'b', main: true, x: 4.3, z: 0.25, nx: -1, nz: 0, w: 1.6 }], links: [], have: [], roads: [], keepOut: [], prev: [] });
  assert.ok(ways.length > 1); assert.equal(ways.filter((p) => p.w < 0.9).length, 1);
  ways.forEach((p) => p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], v = Math.abs(a.x - b.x) < 0.01, h = p.w / 2; [long, short].forEach((r) => { const ox = Math.min(Math.max(a.x, b.x) + (v ? h : 0), r.x1) - Math.max(Math.min(a.x, b.x) - (v ? h : 0), r.x0), oz = Math.min(Math.max(a.z, b.z) + (v ? 0 : h), r.z1) - Math.max(Math.min(a.z, b.z) - (v ? 0 : h), r.z0); assert.ok(!(ox > 0.05 && oz > 0.05), 'on room ' + r.id + ' ' + JSON.stringify(p)); }); }));
  // the pieces hang together end to end
  const ends = ways.map((p) => p.pts[0]).concat(ways.map((p) => p.pts[p.pts.length - 1])); assert.ok(ways.filter((p) => p.w < 0.9).every((p) => p.pts.some((q) => ends.filter((e) => Math.hypot(e.x - q.x, e.z - q.z) < 0.03).length > 1)));
});
const { begin, chain, facts } = await import('../../tools/fuzz.mjs');
test('a room grew in two steps and loses a pen again: no room goes further off than it stood', async () => {
  const H = await begin('file:cases/farms/h-farm.json', {}); let S = facts(H); const st = {}, at = (n) => { const f = H.P.fp(H.doc.rooms.find((r) => r.name === n)); return [f.x0, f.z0]; }, go = async (a) => { const q = await chain(H, S, a, st); assert.ok(q.did); S = q.S || S; }, pens = ['pull', 'pens', ''];
  const a0 = at('Gilts'); await go(['click', ['k', 'room:farrowing-4', ''], false]); await go(['click', ['k', 'lane:0', ''], false]); await go(['pull', pens, 0, -100, null]); await go(['pull', pens, 0, -80, null]); const a1 = at('Gilts');
  await go(['click', ['fl', 'nminus:0', ''], false]); const a2 = at('Gilts'), far = (a) => Math.hypot(a[0] - a0[0], a[1] - a0[1]); assert.ok(far(a1) > 1); assert.ok(far(a2) <= far(a1) + 0.02, far(a1) + ' ' + far(a2));
});
test('what a room loses when it is made like another one is counted, with a code or without', () => {
  const c = vm.runInNewContext(src('flow.devs.js').split('Object.assign(Component.prototype')[0] + '; dvCame'); assert.equal(c([{ id: 'a', code: '' }, { id: 'b', code: '' }], [{ id: 'a', code: '' }]).less, ' · 1 device was taken down'); assert.equal(c([{ id: 'a', code: 'X' }], []).gone, ' · X was taken down');
});
test('one more drinker in a pen too shallow for it: the drinkers keep a place (it was no number)', async () => {
  const { open: pen } = await import('./pen_steps.mjs'), { c, ed } = pen('flatdeck'); ed.w = 240; ed.l = 80;
  ed.parts = [{ kind: 'feeder', at: 'front', opt: { type: 'dry', n: 1 }, pos: 60, uid: 1 }, { kind: 'thing', opt: { w: 100, l: 60, h: 80, x: -70, z: -9 }, at: 'floor', uid: 4 }, { kind: 'area', opt: { w: 120, l: 74, x: -60, z: 0, fence: 'none', floor: 'bed', side: 'right', up: 187 }, at: 'floor', uid: 5 }, { kind: 'drinker', at: 'back', opt: { type: 'nipple', rev: true }, uid: 2, pos: 41.7 }];
  ed.sel = 3; c.flEdAct('dn', 3); const p = ed.parts.find((q) => q.uid === 2); assert.ok(p.pos == null || Number.isFinite(p.pos), JSON.stringify(p)); assert.ok(p.pos !== null && !Number.isNaN(p.pos), JSON.stringify(p));
});
