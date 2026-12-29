// The paths part of the page (flow.net.js, flow.paths.js) with the real engine and no browser, on a layout: what a hand does on the farm, for tests about paths. SC: how many pixels a metre is
import fs from 'node:fs'; import * as E from '../layout.engine.js';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
export const PROTO = new Function('Component', 'OVH', 'document', 'window', read('flow.net.js') + '\n' + read('flow.paths.js') + '\nreturn Component;')(class {}, {}, { activeElement: null }, { addEventListener() {}, removeEventListener() {} }).prototype;
export { E };
export const farm = () => JSON.parse(read('tests/sample_farm.json'));
export function page(doc, o) {
  const P = Object.create(PROTO), SC = (o && o.sc) || 11; let D = JSON.parse(JSON.stringify(doc)), dv = null, past = [], next = [];
  const der = () => (dv && dv.j === D ? dv.v : (dv = { j: D, v: E.derive(D) }).v);
  Object.assign(P, { E, FLOWMODE: true, sample: true, PATH_W: 1.2, dv: 0, rooms: [], M: () => D, bump() { dv = null; this.dv++; }, tmap: () => { const m = {}; D.types.forEach((t) => { m[t.id] = t; }); return m; },
    op(l) { const r = E.applyOps(D, [].concat(l)); if (r.problems.length) throw new Error(r.problems.join('; ')); D = r.doc; dv = null; this.dv++; return r; }, say() {}, flMsg() {}, sync() {}, checkpoint() {}, showToast() {}, dropToast() {}, Dv: () => der(), ui: () => ({ vm: 'edit', view: 'farm' }),
    rectOf: (k, id) => { const z = der()[k === 'sec' ? 'section' : 'zone'][id]; return z && { x0: z.hull.x0 / 100, x1: z.hull.x1 / 100, z0: z.hull.z0 / 100, z1: z.hull.z1 / 100, empty: z.empty }; }, fp: (r) => { const f = der().room[r.id].fp; return { x0: f.x0 / 100, x1: f.x1 / 100, z0: f.z0 / 100, z1: f.z1 / 100 }; }, roomById: (id) => D.rooms.find((r) => r.id === id),
    pathScr: (x, z) => ({ x: x * SC, y: z * SC }), pathPxM: () => SC, pathGround: (e) => ({ x: e.clientX / SC, z: e.clientY / SC }), pathAct(a) { if (a === 'finish') this.pathFinish(); else if (a === 'cancel') this.pathDraw = null; } });
  const H = { P, E, get doc() { return D; }, json: () => JSON.stringify(D), id: (n) => D.rooms.find((r) => r.name === n).id, spot: (n, k) => { const s = P.pathDoorSpots().filter((d) => d.rid === H.id(n))[k || 0]; return [s.sx, s.sz]; },
    step: (fn) => { past.push(D); next = []; return fn(); }, undo: () => { next.push(D); D = past.pop(); dv = null; P.dv++; }, redo: () => { past.push(D); D = next.pop(); dv = null; P.dv++; },
    // Add path: clicks at these places, in metres; gives the path or null when it was refused
    draw: (pts) => H.step(() => { const n = P.pathDoc().filter((p) => !p.auto).length; P.pathDraw = { pts: [] }; pts.forEach((q) => { if (P.pathDraw) P.pathClick({ clientX: q[0] * SC, clientY: q[1] * SC }); }); if (P.pathDraw) P.pathFinish(); P.pathDraw = null; const l = P.pathDoc().filter((p) => !p.auto); return l.length > n ? l[l.length - 1] : null; }),
    // a path pulled at one of its places by dx, dz metres; or one of its points
    pull: (id, dx, dz) => H.step(() => { const p = P.pathDoc().find((q) => q.id === id), P0 = P.pathPts(p), F = P.flPartsAll(), m = P.pathShift(id, P0, { x: dx, z: dz }, F), Q = { kind: 'move', id, pts0: P0, moved: true, raw: m.pts, pts: m.pts, free: m.free }; if (!P0.slice(1).some((q, i) => cut(P0[i], q, F))) Q.pts = P.pathOff(id, Q.raw, P.pathWm(p), F) || Q.raw; P.pathDrag = Q; P.pathDrop(); }),
    point: (id, i, x, z) => H.step(() => { const p = P.pathDoc().find((q) => q.id === id), P0 = P.pathPts(p), pts = P0.slice(), end = !i || i === pts.length - 1, s = P.pathSnap({ x, z }, pts[i - 1] || pts[i + 1], { skip: id, room: end }), Q = { kind: 'point', id, i, pts0: P0, moved: true }; pts[i] = { x: s.x, z: s.z }; Q.raw = pts; Q.pts = P.pathRoundLegs(pts, i, Q); P.pathDrag = Q; P.pathDrop(); }),
    // rooms: ops as the page sends them, with the paths after them (dropRooms, flOps)
    rooms: (ops) => H.step(() => { const old = P.pathOld(), r = P.op(ops); P.pathsMoved(old); P.pathFollow(); return r; }), suggest: () => H.step(() => P.pathSuggest()), del: (id) => H.step(() => { P.pathSel = id; P.pathDelete(); }) };
  return H;
}
const cut = (a, b, F) => F.some((f) => { for (let k = 0; k <= 60; k++) { const x = a.x + (b.x - a.x) * k / 60, z = a.z + (b.z - a.z) * k / 60; if (x > f.x0 + 0.06 && x < f.x1 - 0.06 && z > f.z0 + 0.06 && z < f.z1 - 0.06) return true; } return false; });
export const inside = (H, p) => { const P = H.P.pathPts(p), F = H.P.flPartsAll(); return P.slice(1).some((q, i) => cut(P[i], q, F)); };
