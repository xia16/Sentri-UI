// what the walks g14_15_20 and g22_23 start from: a farm of one room with a set size, put there as if it had been built before. Everything after that is done by hand
const K = require('./lanes_lib.cjs');
exports.K = K;
const T = (id, name, use, per, w, l, more) => Object.assign({ id: id, name: name, uses: [use], perPen: { [use]: per }, w: w, l: l, color: 0 }, more || {});
exports.TYPES = [T('gest', 'Gestation stall', 'Gestation', 1, 65, 210), T('boar', 'Boar pen', 'Boars', 1, 300, 350), T('nurs', 'Nursery pen', 'Nursery', 10, 150, 240), T('floor-2', 'Floor-fed group pen', 'Gestation', 2, 180, 300, { base: 'floorfed', from: 'floorfed', hidden: true })];
exports.start = async (U, room, view) => {
  for (let k = 0; k < 8 && (await U.peek(() => window.__flow.ui().roomId)); k++) { await U.key('Escape', 900); }
  const doc = { schema: 'layout/1', version: 1, types: exports.TYPES, sections: [], zones: [], rooms: [Object.assign({ id: 'room-1', section: '', num: 1, at: { x: -500, z: -1140 }, rot: 0, aLeft: true }, room)] };
  await U.peek((d) => { const f = window.__flow, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, doc);
  await U.wait(1200); if (view !== '3D') await U.press('Plan', 700); await U.tag(room.name, 'room', 1500);
};
exports.box = (w, l) => [[0, 0], [w, 0], [w, l], [0, l]];
// what stands in the room, with the rows across, and whether any pen is outside
exports.st = async (U) => { const s = await K.st(U); s.rows2 = await U.peek(() => window.__flow.flGeom().ends.map((e) => ({ n: e.name, v0: Math.round(e.v0), v1: Math.round(e.v0 + e.depth), u0: Math.round(e.u0), u1: Math.round(e.u0 + e.len) }))); return s; };
exports.x = (s, n) => { const l = s.lanes.find((q) => q.n === n); return l ? l.x0 + '-' + l.x1 : 'none'; };
// a field on the card by its label, typed over
exports.field = async (U, sel, v) => { await U.exact(sel); await U.tap(sel, 250); await U.key('Meta+a', 100); await U.type(String(v)); await U.key('Enter', 1000); };
exports.undo = async (U, n) => { for (let i = 0; i < n; i++) await U.tap('[data-fl="undo"]', 800); };
