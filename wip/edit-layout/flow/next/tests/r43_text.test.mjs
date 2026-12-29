// round 43, "text": numbers as people type them, names and codes that are taken, words said twice
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as E from '../layout.engine.js'; import { open, put } from './pen_steps.mjs';
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), numOf = new Function(/const NUM_U = [\s\S]*?\n}\n/.exec(src('flow.ui.js'))[0] + 'return numOf;')();
const way = { lo: 40, hi: 3000, cm: 60, zero: true }, pen = { lo: 40, hi: 6000, cm: 100 }, pcs = { n: 'pen', lo: 1, hi: 300 };
test('2: one reading of a number for every field', () => {
  [['1.5', 150], ['１.５', 150], ['1,5', 150], ['１，５', 150], ['1。5', 150], [' 1.5 ', 150], ['1.5 m', 150], ['150cm', 150], ['150 厘米', 150], ['1.5 米', 150], ['1500mm', 150], ['.5', 50], ['240', 240], ['+2', 200]].forEach(([t, v]) => assert.deepEqual(numOf(t, pen), { v }, t));
  [['12', 12], ['１２', 12], ['12 pens', 12], ['2.0', 2]].forEach(([t, v]) => assert.deepEqual(numOf(t, pcs), { v }, t)); assert.deepEqual(numOf('1,200', { n: 'pig', lo: 1, hi: 3000 }), { v: 1200 }); assert.deepEqual(numOf('', pen), {}); assert.deepEqual(numOf('  ', pcs), {});
});
test('3: what can not be is said in the unit of the field', () => {
  [['9999', 'At most 60 m'], ['61', 'At most 60 m'], ['0', 'At least 0.4 m'], ['0.01', 'At least 0.4 m'], ['-3', 'At least 0.4 m'], ['x', 'Type a number'], ['1.2.3', 'Type a number'], ['2 x 3', 'Type a number'], ['5 pens', 'Type a number']].forEach(([t, no]) => assert.deepEqual(numOf(t, pen), { no }, t));
  [['301', 'At most 300 pens'], ['0', 'At least 1 pen'], ['2.5', 'Type a whole number'], ['3 m', 'Type a number'], ['-3', 'At least 1 pen']].forEach(([t, no]) => assert.deepEqual(numOf(t, pcs), { no }, t));
  assert.deepEqual(numOf('0', way), { v: 0 }); assert.deepEqual(numOf('0.2', way), { no: 'At least 0.4 m, or 0 for none' }); assert.deepEqual(numOf('12', { in: 'cm', lo: 35, hi: 120 }), { no: 'At least 35 cm' }); assert.deepEqual(numOf('1.2 m', { in: 'cm', lo: 35, hi: 120 }), { v: 120 }); assert.deepEqual(numOf('90', { in: '°', lo: -89, hi: 89 }), { no: 'At most 89°' });
});
test('3: a number of the pen editor that can not be leaves the pen as it is, and no step', () => {
  for (const id of ['nursery', 'crate', 'fpen', 'esf', 'gest']) { const { c, ed, said } = open(id), go = (k, i) => ['', 'x', '0', '-3', '9999', '1.2.3'].forEach((t) => {
    if (/^edp-(p[xz]|up|slant|turn)$/.test(k) && /^(0|-3)$/.test(t)) return; ed.sel = i; const s = c.flEdState(ed); said.length = 0; ed.msg = ''; c.flEdNumSet(k, t); assert.equal(c.flEdState(ed), s, id + ' ' + k + ' ' + t); assert.equal(ed.hist.length, 0, id + ' ' + k + ' ' + t); assert.equal(said.length > 0, t !== '', id + ' ' + k + ' ' + t + ': ' + said); });
    ['edw', 'edl', 'edwh', 'edper'].forEach((k) => go(k, null)); ed.parts.forEach((p, i) => { ed.sel = i; const l = c.flEdSizes(ed, i).concat(c.flEdPlaceRows(ed, i)).map((r) => 'edp-' + r.k); if (p.kind === 'stalls') l.push('edbn'); if (p.kind === 'drinker' && c.flEdKind(ed) === 'group') l.push('eddn'); l.forEach((k) => go(k, i)); }); }
});
test('4: another kind of drinker keeps the number', () => {
  const { c, ed } = open('nursery'), i = () => { ed.sel = ed.parts.findIndex((p) => p.kind === 'drinker'); return ed.parts[ed.sel].opt; }; i(); c.flEdNumSet('eddn', '4'); const t = i().type; ['bowl', 'swing', 'nipple'].filter((k) => k !== t).forEach((k) => { i(); c.flEdAct('kind', k); assert.deepEqual([i().type, i().n], [k, 4]); });
  i(); c.flEdAct('kind', 'tank'); assert.equal(i().type, 'tank'); assert.ok(i().n >= 1 && i().n <= 4);
});
const farm = () => { const d = E.emptyDoc(); return E.applyOps(d, [{ op: 'add_zone', id: 'z', name: 'Zone 2' }, { op: 'add_zone', id: 'y', name: 'North' }, { op: 'add_section', id: 'a', name: 'Farrowing', zone: 'z' }, { op: 'add_section', id: 'b', name: 'Gestation', zone: 'z' }, { op: 'add_section', id: 'c', name: 'Farrowing', zone: 'y' }]); };
test('1: the code of a section is taken when another one of its zone has it', () => {
  const d = farm().doc; assert.equal(E.nameTaken(d, 'code', 'b', 'far'), 'FAR is already the code of Farrowing. Give this one another code'); assert.equal(E.nameTaken(d, 'code', 'b', 'GES'), ''); assert.equal(E.nameTaken(d, 'code', 'b', 'SOW'), ''); assert.equal(d.sections.find((s) => s.id === 'c').code, 'FAR', 'another zone');
  const q = E.applyOps(d, [{ op: 'add_section', name: 'Farrowing North', zone: 'z' }, { op: 'add_section', name: 'Farrowing South', zone: 'z' }]).doc.sections.map((s) => s.code); assert.equal(new Set(q.slice(0, 2).concat(q.slice(3))).size, 4, 'codes given by the page differ: ' + q);
});
test('6: a word is not said twice', () => {
  assert.deepEqual(['Section 5', 'Weaners', 'East section'].map((n) => E.kindName('Section', n)), ['Section 5', 'Section Weaners', 'East section']); const say = farm().changes; assert.deepEqual(say.slice(0, 2), ['Zone 2 added', 'Zone North added']);
  assert.ok(!/'(Zone|Section|Room) ' \+ (\w+\.)?name\b/.test(src('layout.engine.js')));
});
test('8: a lane more in a full room with a set size does not throw its door into the corner', () => {
  const { C } = new Function('Component', 'OVH', src('flow.ui.js') + '\nreturn { C: Component.prototype };')(class {}, { K: {} }), D0 = JSON.parse(src('tests/sample_farm.json')), d = D0.doc || D0, r = d.rooms.find((x) => x.name === 'Sick room');
  const me = Object.assign(Object.create(C), { M: () => d, E, tmap: () => E.typesMap(d), ui: () => ({ roomId: r.id, view: 'room' }), roomById: (id) => d.rooms.find((x) => x.id === id), bump() {}, flShare() {} }), g0 = me.flSize(r), door = () => E.roomGeom(r, E.typesMap(d)).doors.find((x) => x.main);
  me.flEnsureBase(r.id); me.flRaw({ op: 'set_room_size', room: r.id, w: Math.round(g0.W), l: Math.round(g0.L), clear: true, push: true }); const was = door().offset, p = me.flRaw({ op: 'place_lane', room: r.id, beside: 0, side: 'right' }); me.flRaw({ op: 'add_run', room: r.id, lane: p.info.lane, type: r.lanes[0].runs[0].type, n: 3 });
  assert.ok(Math.abs(door().offset - was) < 200 && door().w === 160, was + ' -> ' + door().offset + ', ' + door().w + ' wide');
  const W = E.fitSize(r, E.typesMap(d)).W; me.flRaw({ op: 'fit_room', room: r.id, push: true }); const g = E.roomGeom(r, E.typesMap(d)), L = g.lanes; assert.equal(Math.round(g.W), W); assert.deepEqual([L[0].x0, L[1].x0 - L[0].x1, L[2].x0 - L[1].x1, g.W - L[2].x1].map(Math.round), [120, 120, 120, 120], 'made bigger: its walkways are as wide as before');
});
