// planfarms.cjs: the real rooms of flow/cases/plans.*.json as farms for the net of audit.cjs, without a hand that builds them: 12 rooms a farm, turned 0, 90, 180, 270 in turn, with the lines and sensors a barn has.
//   const { farms } = require('./planfarms.cjs'); farms()[0]     a document the page takes; the farms of flow/cases/farms and flow/next/farms (whole documents) come after them
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..');
const J = (f) => JSON.parse(fs.readFileSync(path.join(F, f), 'utf8')), cm = (x) => Math.round(parseFloat(x) * 100);
const USE = [[/crate|farrow/i, 'Farrowing'], [/nurs|flat|wean/i, 'Nursery'], [/grow|finish|straw/i, 'Finishing'], [/gilt/i, 'Gilts'], [/boar/i, 'Boars'], [/sick/i, 'Sick']];
function plans(all, types) {
  const T = {}, tid = (r) => { const sp = r.type === 'Space', k = [sp ? r.name || 'Space' : r.type, cm(r.w), cm(r.l)].join('/'); if (!T[k]) { const id = 'q' + types.length, use = sp ? null : (USE.find((u) => u[0].test(r.type)) || [0, 'Gestation'])[1], twin = types.some((t) => t.name === (sp ? r.name || 'Space' : r.type)); types.push(sp ? { id: id, name: (r.name || 'Space') + (twin ? ' ' + types.length : ''), space: true, uses: ['Gestation'], perPen: { Gestation: 0 }, w: cm(r.w), l: cm(r.l), color: 5 } : { id: id, name: r.type + (twin ? ' ' + types.length : ''), uses: [use], perPen: { [use]: Math.max(1, Math.round(cm(r.w) * cm(r.l) / (/crate|stall/i.test(r.type) ? 1e9 : 25000))) }, w: cm(r.w), l: cm(r.l), color: types.length % 8 }); T[k] = id; } return T[k]; };
  return all.map((p, i) => {
    const run = (r) => Object.assign({ type: tid(r), n: +r.n || 1 }, r.gap ? { gap: cm(r.gap) } : {}), lanes = [], ends = [], by = {}, wk = { wall: 90, between: 90 };
    p.lanes.forEach((l) => { const src = l.runs || (by[l.like] || {}).runs0 || []; const o = { runs: src.map(run) }, w = l.walk || {}; if (!o.runs.length) return; if (l.at === 'far' || l.at === 'door') { ends.push(Object.assign({ at: l.at }, o)); return; } if (l.at !== 'first' && w.left != null) o.gap = cm(w.left); if (l.at === 'first' && w.left != null) wk.left = cm(w.left); if (w.right != null) wk.right = cm(w.right); if (l.face === 'right') o.flip = true; lanes.push(o); by[String.fromCharCode(64 + lanes.length)] = { runs0: src }; });
    return { id: 'r' + i, name: p.stage + ' ' + (i + 1), num: i + 1, rot: 0, aLeft: true, aisle: wk, lanes: lanes, ends: ends, plan: p.id };
  });
}
// lines over the first pens of a lane, sensors on the walls: what stands in the way of names and numbers
function devices(r, E, tm) {
  const g = E.roomGeom(r, tm), d = [], n = +r.id.slice(1); (g.lanes || []).concat(g.ends || []).forEach((l, i) => { let k = 0; const c = []; (l.runs || []).forEach((q) => { const t = tm[q.type]; if (t && t.space) return; for (let j = 0; j < q.n; j++) c.push(l.name + (++k)); }); if (!c.length) return; if ((i + n) % 3 !== 2) d.push({ id: r.id + '-f' + i, kind: 'feeder', pens: c.slice((i + n) % 2 ? 0 : Math.min(3, c.length - 1)) }); if ((i + n) % 4 === 0) d.push({ id: r.id + '-w' + i, kind: 'water', pens: c }); if ((i + n) % 5 === 1) d.push({ id: r.id + '-s' + i, kind: 'scale', pens: c.slice(0, 2) }); });
  return d.concat([{ id: r.id + '-c', kind: 'climate', wall: 'back', offset: Math.round(g.dW * 0.3) }, { id: r.id + '-v', kind: 'fan', wall: 'back', offset: Math.round(g.dW * 0.7) }, { id: r.id + '-n', kind: 'nh3', wall: n % 2 ? 'right' : 'left', offset: Math.round(g.dL * 0.5) }, { id: r.id + '-t', kind: 'temp', u: Math.round(g.dW / 2), v: Math.round(g.dL * 0.4) }]);
}
async function farms(o) {
  o = o || {}; const E = await import(path.join(F, 'next', 'layout.engine.js')), types = [], rooms = plans(J('cases/plans.working.json').concat(J('cases/plans.heldout.json')), types), out = [], N = o.per || 12;
  for (let i = 0; i < rooms.length; i += N) {
    const part = rooms.slice(i, i + N), ids = new Set(); part.forEach((r) => (r.lanes.concat(r.ends)).forEach((l) => l.runs.forEach((q) => ids.add(q.type)))); const ty = types.filter((t) => ids.has(t.id)), tm = E.typesMap({ types: ty });
    let x = 0, z = 0, deep = 0; part.forEach((r, k) => { r.rot = (k * 90 + (o.turn || 0)) % 360; delete r.plan; if (!o.bare) r.devices = devices(r, E, tm); const f = E.fpOf(Object.assign({ at: { x: 0, z: 0 } }, r), E.roomGeom(r, tm)); if (k % 4 === 0 && k) { x = 0; z += deep + 900; deep = 0; } r.at = { x: x, z: z }; x += f.x1 - f.x0 + 600; deep = Math.max(deep, f.z1 - f.z0); });
    out.push({ name: 'Plans ' + (i + 1) + ' to ' + (i + part.length), version: 1, types: ty, zones: [], sections: [], rooms: part });
  }
  for (const f of ['cases/farms/h-farm.json', 'cases/farms/l-farm.json', 'cases/farms/two-wings.json', 'next/farms/acres.json', 'next/farms/groupgest.json', 'next/farms/sketch.json', 'next/farms/weaner.json']) { const d = J(f), D = d.doc || d; out.push(Object.assign({ name: f }, D)); }
  return out;
}
module.exports = { farms, plans };
if (require.main === module) farms().then(async (l) => { const E = await import(path.join(F, 'next', 'layout.engine.js')); l.forEach((d) => { const q = E.derive(JSON.parse(JSON.stringify(d))); console.log(d.name, d.rooms.length + ' rooms', q.rooms.reduce((n, r) => n + r.pens.length, 0) + ' pens', (q.problems || []).slice(0, 2)); }); });
