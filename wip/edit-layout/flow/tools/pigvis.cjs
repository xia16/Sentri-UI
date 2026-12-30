// pigvis.cjs: how much of every pig, and of her head, can be seen in View when a room opens. The places are read from the page itself, for the 92 real pens
// (cases/pens/rooms.json); then every pig is drawn from back to front as discs at their height, as the camera sees them (as the room is turned, 1 radian up).
//   . env; DBG=1 ROOT=<one> OUT=<dir> node tools/pigvis.cjs [room,room]
// Prints how many heads show less than 0.86 of themselves and how many trunks less than 0.62: the limits at which judges began to remark on a pen (round 33).
const { hands } = require('./farmer.cjs'), fs = require('fs'), path = require('path'), CASES = path.join(__dirname, '..', 'cases', 'pens') + path.sep;
const UP = 1, SIN = Math.sin(UP), COS = Math.cos(UP);
// (turn: how far round the room is turned in View, see rmYaw)
// share of [head, trunk] that is seen, for each pig. A: [{ x, z, yaw, pose, k }], bodies: pose -> [[along, across, radius]] with the snout last
function seen(A, len, bodies, turn) {
  const V = [-Math.sin(turn), -Math.cos(turn)], U0 = [Math.cos(turn), -Math.sin(turn)];
  const k = len / 1.65, g = 0.02 * Math.max(1, k), discs = A.map((p, i) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = p.k * k, low = /^(belly|side)/.test(p.pose), l = bodies[p.pose];
    return l.map((b, j) => { const x = p.x + (b[0] * c + b[1] * s) * f, z = p.z + (-b[0] * s + b[1] * c) * f, tip = j === l.length - 1, head = tip || j === 5 || j === 6, r = b[2] * f * (tip ? 1.3 : low ? 1 : 1.08), h = (low ? (/^side/.test(p.pose) ? 0.13 : 0.19) : p.pose === 'eat' && head ? 0.35 : 0.6) * f, far = x * V[0] + z * V[1];
      return { i: i, head: head, r: r, u: x * U0[0] + z * U0[1], v: far * SIN + h * COS, deep: far * COS - h * SIN }; }); });
  const draw = (l) => { const M = new Map(); l.slice().sort((a, b) => b.deep - a.deep).forEach((d) => { const n = Math.ceil(d.r / g), a = Math.round(d.u / g), b = Math.round(d.v / g); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if ((i * i + j * j) * g * g <= d.r * d.r) M.set((a + i) * 1e5 + b + j, d); }); return M; };
  const all = A.map(() => [0, 0]); draw(discs.flat()).forEach((d) => { all[d.i][d.head ? 0 : 1]++; });
  return discs.map((l, i) => { const own = [0, 0]; draw(l).forEach((d) => { own[d.head ? 0 : 1]++; }); return own.map((n, j) => (n ? all[i][j] / n : 1)); });
}
(async () => {
  const only = (process.argv[2] || '').split(',').filter(Boolean), doc = JSON.parse(fs.readFileSync(CASES + 'rooms.json', 'utf8')); if (only.length) doc.rooms = doc.rooms.filter((r) => only.includes(r.name));
  let x = 0; doc.rooms.forEach((r) => { r.at.x = x; const t = doc.types.find((q) => q.id === r.lanes[0].runs[0].type); x += Math.max(t.w * r.lanes[0].runs[0].n, t.l) + 900; });
  const U = await hands('vis', {}); await U.farm();
  await U.peek((d) => { const f = window.__l3, K = window.__PK, M = f.M(); d.types.forEach((t) => { if (t.baseName) { const p = K.PRESETS.find((q) => q.name === t.baseName); t.base = t.preset = p && p.id; } }); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.sample = false; f.blankPlan = false; f.sync('all'); f.IPfull = f.introPlan(false); f.IP = f.IPfull; f.afterVm(); f.reframe(200); f.put({}); }, doc); await U.wait(600);
  let pigs = 0, heads = 0, trunks = 0; const rows = [];
  for (const r of doc.rooms) {
    const q = await U.peek(async (id) => { const f = window.__l3, P = window.__PG; f.goRoom(id); await new Promise((q) => setTimeout(q, 60)); const a = f.rooms.find((y) => y.id === id).penRec.A1; if (!a || !a.adds.length) return null; const A = a.adds.map((q) => ({ x: q[1].x, z: q[1].z, yaw: q[1].yaw, k: q[1].s || 1, pose: q[0].replace(/^[a-z]+-/, '') })), B = {}; A.forEach((p) => { B[p.pose] = P.bodyOf(p.pose).concat([/^look/.test(p.pose) ? [0.78, /B$/.test(p.pose) ? -0.22 : 0.22, 0.09] : p.pose === 'eat' ? [0.6, 0, 0.125] : [0.84, 0, 0.05]]); }); return { len: a.pen.len, A: A, B: B, turn: f.rmYaw(f.rooms.find((y) => y.id === id), f.ui()) }; }, r.id);
    if (!q || q.A.length > 200) continue; const s = seen(q.A, q.len, q.B, q.turn), h = s.filter((v) => v[0] < 0.86), t = s.filter((v) => v[1] < 0.62); pigs += s.length; heads += h.length; trunks += t.length; if (h.length || t.length) rows.push(r.name + ': heads ' + h.map((v) => Math.round(v[0] * 100)).join(' ') + (t.length ? ', trunks ' + t.map((v) => Math.round(v[1] * 100)).join(' ') : ''));
  }
  console.log(rows.join('\n')); console.log(pigs, 'pigs,', heads, 'heads and', trunks, 'trunks mostly behind another pig, in', rows.length, 'of', doc.rooms.length, 'rooms'); await U.close(); process.exit(0);
})();
