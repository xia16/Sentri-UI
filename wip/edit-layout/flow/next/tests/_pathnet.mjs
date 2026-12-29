// Reads the paths of a layout as a net to walk on, from the document alone, by the rules in layout.schema.md ("Paths as a net"). Test code: nothing of it is in the page.
//   const N = pathNet(doc, E, { road })   road: { x0, x1, z, dx0, dx1 } in metres, the road of the sample farm, which is scenery and not in the document
//   N.doors [{ id, room, name, k, x, z, to, on: [paths] }], N.loose [ends of paths that lead to nothing], N.near [ends that miss a door or a path by a little], N.way(a, b) -> { m, via } or null, N.pieces
export function pathNet(doc, E, o) {
  o = o || {}; const nodes = [], G = [], add = (n) => { nodes.push(n); G.push([]); return nodes.length - 1; }, link = (a, b, m, p) => { if (a === b) return; G[a].push({ to: b, m, p }); G[b].push({ to: a, m, p }); };
  const P = (doc.paths || []).map((p) => { const at = [0]; p.pts.slice(1).forEach((q, i) => at.push(at[i] + Math.hypot(q[0] - p.pts[i][0], q[1] - p.pts[i][1]))); return { id: p.id, auto: !!p.auto, w: p.w || 120, pts: p.pts, at, stops: [] }; });
  // the nearest place on the middle line of a path: { d: how far, s: how far along, x, z }
  const foot = (p, x, z) => { let b = null; p.pts.slice(1).forEach((q, i) => { const a = p.pts[i], dx = q[0] - a[0], dz = q[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), X = a[0] + dx * t, Z = a[1] + dz * t, d = Math.hypot(X - x, Z - z); if (!b || d < b.d) b = { d, s: p.at[i] + Math.sqrt(l2) * t, x: X, z: Z }; }); return b; };
  const name = (id) => (doc.rooms.find((r) => r.id === id) || {}).name;
  // 1. doors: a door is on every path whose middle line comes within half that path's width and 70 cm of it, or half the door's own width and 20 cm
  const sites = E.doorSites(doc), doors = sites.map((s) => ({ id: s.room + ':' + s.k, room: s.room, name: name(s.room), k: s.k, main: s.main, x: s.x, z: s.z, nx: s.nx, nz: s.nz, to: s.to || null, on: [], node: add({ door: s.room + ':' + s.k }) }));
  doors.forEach((d, i) => P.forEach((p) => { const f = foot(p, d.x, d.z); if (f.d > Math.max(p.w / 2 + 70, (sites[i].w || 0) / 2 + 20)) return; const n = add({ x: f.x, z: f.z }); p.stops.push({ s: f.s, n }); link(d.node, n, f.d / 100, p.id); d.on.push(p.id); }));
  // 2. a doorway between two rooms, and the doors of one room (one walks through it) when asked for
  doors.forEach((d) => { if (d.to && d.to.kind === 'room') { const q = doors.find((t) => t.room === d.to.id && (doc.rooms.find((r) => r.id === t.room).doors[t.k] || {}).id === d.to.door); if (q) link(d.node, q.node, Math.hypot(d.x - q.x, d.z - q.z) / 100, ''); } });
  // 3. the end of a path on another path (no further from its middle line than half its width) joins it there; two middle lines that cross join where they cross
  const ends = []; P.forEach((p) => [0, p.pts.length - 1].forEach((i, k) => { const x = p.pts[i][0], z = p.pts[i][1], n = add({ x, z }), e = { p: p.id, auto: p.auto, end: k, x, z, on: [], door: '' }; p.stops.push({ s: p.at[i], n }); ends.push(e);
    P.forEach((q) => { if (q === p) return; const f = foot(q, x, z); if (f.d <= q.w / 2 + 1) { const m = add({ x: f.x, z: f.z }); q.stops.push({ s: f.s, n: m }); link(n, m, f.d / 100, q.id); e.on.push({ p: q.id, d: f.d }); } else if (!e.miss || f.d < e.miss.d) e.miss = { p: q.id, d: f.d }; });
    doors.forEach((d) => { const v = Math.hypot(d.x - x, d.z - z); if (v <= 100 && (!e.door || v < e.doorD)) { e.door = d.id; e.doorD = v; } }); if (o.road && ((x >= o.road.x0 * 100 - 50 && x <= o.road.x1 * 100 + 50 && z >= o.road.z * 100 - 50 && z <= o.road.z * 100 + 550) || (o.road.dx0 != null && x >= o.road.dx0 * 100 - 50 && x <= o.road.dx1 * 100 + 50 && z >= o.road.z * 100 - 50))) e.road = n; e.n = n; }));
  P.forEach((p, i) => P.slice(i + 1).forEach((q) => { p.pts.slice(1).forEach((b, k) => q.pts.slice(1).forEach((d, l) => { const a = p.pts[k], c = q.pts[l], ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], X = ux * vz - uz * vx; if (Math.abs(X) < 1e-6) return; const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / X, u = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / X; if (t < 0 || t > 1 || u < 0 || u > 1) return; const n = add({ x: a[0] + ux * t, z: a[1] + uz * t }), m = add({}); p.stops.push({ s: p.at[k] + Math.hypot(ux, uz) * t, n }); q.stops.push({ s: q.at[l] + Math.hypot(vx, vz) * u, n: m }); link(n, m, 0, q.id); })); }));
  // (the road of the sample farm: every path that ends on it)
  { const R = ends.filter((e) => e.road != null); R.forEach((e, i) => R.slice(i + 1).forEach((f) => link(e.road, f.road, Math.hypot(e.x - f.x, e.z - f.z) / 100, 'road'))); }
  // along each path from stop to stop
  P.forEach((p) => { p.stops.sort((a, b) => a.s - b.s); p.stops.slice(1).forEach((q, i) => link(p.stops[i].n, q.n, (q.s - p.stops[i].s) / 100, p.id)); });
  const from = (a) => { const best = new Map([[a, { m: 0, via: [] }]]), open = [a], done = new Set(); while (open.length) { open.sort((x, y) => best.get(x).m - best.get(y).m); const n = open.shift(); if (done.has(n)) continue; done.add(n); G[n].forEach((l) => { const m = best.get(n).m + l.m, w = best.get(l.to); if (!w || m < w.m - 1e-9) { const v = best.get(n).via; best.set(l.to, { m, via: l.p && v[v.length - 1] !== l.p ? v.concat(l.p) : v }); open.push(l.to); } }); } return best; };
  const D = (id) => doors.find((d) => d.id === id || d.name === id);
  const loose = ends.filter((e) => !e.door && !e.on.length && e.road == null);
  // an end that stops short of another path by less than 1.5 m and is not joined to it a few steps away either
  const near = ends.filter((e) => !e.door && !e.on.length && e.miss && e.miss.d < P.find((q) => q.id === e.miss.p).w / 2 + 150 && (() => { const r = from(e.n); return !P.find((q) => q.id === e.miss.p).stops.some((t) => r.has(t.n) && r.get(t.n).m < 8); })());
  return { doors, paths: P, ends, loose, near, way: (a, b) => { const r = from(D(a).node).get(D(b).node); return r ? { m: Math.round(r.m * 100) / 100, via: r.via } : null; }, from: (a) => { const r = from(D(a).node); return doors.filter((d) => r.has(d.node)).map((d) => d.id); }, len: (id) => { const p = P.find((q) => q.id === id); return p.at[p.at.length - 1] / 100; } };
}
// what is wrong with it for somebody who has to walk: doors that no way reaches (skip: the ones that open on a gap too narrow for any), ends that hang by themselves, ends that all but touch
export function netSay(N, skip) {
  const D = N.doors.filter((d) => !(d.to && d.to.kind === 'room') && !(skip || []).includes(d.name)), got = D.length ? new Set(N.from(D[0].id)) : new Set();
  return { apart: D.filter((d) => !got.has(d.id)).map((d) => d.name + (d.k ? ' ' + d.k : '')), loose: N.loose.map((e) => e.p + (e.auto ? 'a' : '') + '/' + e.end + ' ' + [e.x, e.z]), near: N.near.map((e) => e.p + '/' + e.end + ' misses ' + e.miss.p + ' by ' + Math.round(e.miss.d) + ' cm') };
}
