// ======================= the ways between rooms, worked out (pure: no page, no 3D; tests/net.test.mjs) =======================
// farmNet({ rooms: [{ id, x0, z0, x1, z1 }], doors: [{ id, x, z, nx, nz }], roads: [{ x0, x1, z }] | [], keepOut: [rects] }) in metres
//   -> [{ pts: [{ x, z }], w }] with w in metres.
// One tree of straight ways joins every door and goes out to the road once. Where two rows of rooms face each other over a gap
// the gap is a corridor: its way runs down the middle, end to end, as wide as the gap, and doors open straight onto it. A gap
// up to 3.2 m is one as soon as two rooms open on it; a wider one (to 6 m) only when it is a hall, with rooms along both sides
// and three of them opening on it: two barns 4 m apart are joined by a passage, the ground between them is not paved.
// Everywhere else a way is 1.2 m wide and keeps 0.9 m off the walls. Rooms standing in a row share one way along their fronts.
// Ways that meet share their line: one long way with short ones joining it, not one per door.
// A room may have several doors: it is reached by one of them, and you walk through it to the others (the way out of an office at
// the head of a hall is the office's other door, not a way round the building). Its other doors get a way only when one is close by.
// Rooms joined by a doorway (links: [[room, room]]) count as one. out: true on a door: it leads outside, no way is laid to it.
// have: [{ pts, w }] are the ways that are there already, drawn by hand: they are used first, and not laid again.
// A door may say where along its wall it can go (free: [from, to] on that wall's own axis): it is put where the way meets the
// wall, unless its room stands in a row or on a corridor. The list that comes back carries them as moved: [{ id, x, z }].
const farmNet = (() => {
  const W = 1.2, OFF = 0.9, ROW = 0.62, BARN = 25, PASF = 0.3, ROWF = 0.35, TURN = 3, R2 = (v) => Math.round(v * 100) / 100;
  // the corridors: the clear strip between rooms that face each other, rooms of one row taken together
  function corridors(rooms, max) {
    const out = [];
    [['x', 'z'], ['z', 'x']].forEach(([s, c]) => {
      const S0 = s + '0', S1 = s + '1', C0 = c + '0', C1 = c + '1', list = [];
      rooms.forEach((a) => rooms.forEach((b) => {
        const g = b[C0] - a[C1]; if (a === b || g < (max ? 0.5 : 0.6) || g > (max || 6)) return;
        const o0 = Math.max(a[S0], b[S0]), o1 = Math.min(a[S1], b[S1]); if (o1 - o0 < 1) return;
        if (rooms.some((r) => r !== a && r !== b && r[S0] < o1 - 0.05 && r[S1] > o0 + 0.05 && r[C0] < b[C0] - 0.05 && r[C1] > a[C1] + 0.05)) return;
        list.push({ ax: s, lo: a[C1], hi: b[C0], s0: o0, s1: o1 });
      }));
      list.sort((p, q) => p.s0 - q.s0);
      list.forEach((p) => {
        const q = out.find((t) => t.ax === s && Math.min(t.hi, p.hi) - Math.max(t.lo, p.lo) >= 0.6 && p.s0 - t.s1 <= 4 && t.s0 - p.s1 <= 4 && Math.abs((t.hi - t.lo) - (p.hi - p.lo)) < 1.5);
        if (q) { q.lo = Math.max(q.lo, p.lo); q.hi = Math.min(q.hi, p.hi); q.s0 = Math.min(q.s0, p.s0); q.s1 = Math.max(q.s1, p.s1); } else out.push(Object.assign({}, p));
      });
      // (b0 to b1: as far as rooms stand on both sides)
      out.filter((t) => t.ax === s).forEach((t) => { t.b0 = t.s0; t.b1 = t.s1; });
      // it runs on past the rooms of either row that stand on its line
      // (up to a room that stands in the gap itself: there it ends)
      const open = (t, a, b) => !rooms.some((r) => r[S0] < b - 0.05 && r[S1] > a + 0.05 && r[C0] < t.hi - 0.3 && r[C1] > t.lo + 0.3);
      out.filter((t) => t.ax === s).forEach((t) => { for (let more = true; more;) { more = false; rooms.forEach((r) => { if (Math.abs(r[C1] - t.lo) > 0.6 && Math.abs(r[C0] - t.hi) > 0.6) return; if (r[S1] > t.s1 + 0.05 ? !open(t, t.s1, r[S1]) : r[S0] < t.s0 - 0.05 ? !open(t, r[S0], t.s0) : true) return; if (r[S0] <= t.s1 + 2 && r[S1] > t.s1 + 0.05 && r[S0] >= t.s0 - 0.1) { t.s1 = r[S1]; more = true; } if (r[S1] >= t.s0 - 2 && r[S0] < t.s0 - 0.05 && r[S1] <= t.s1 + 0.1) { t.s0 = r[S0]; more = true; } }); } });
    });
    // two of them that lie on each other (a gap between two rows, seen both ways, or a yard): the longer one is the corridor
    const G = out.map((t) => Object.assign(t, { mid: (t.lo + t.hi) / 2, w: t.hi - t.lo })).filter((t) => t.s1 - t.s0 > t.w * 1.2 || t.w <= 3 || max > 6);
    // two that follow on from each other, where one row stands a step further out: the second begins where the first, the longer one, ends
    G.slice().sort((a, b) => b.s1 - b.s0 - a.s1 + a.s0).forEach((a, i, S) => S.slice(i + 1).forEach((b) => { if (a.ax !== b.ax || Math.abs(a.mid - b.mid) > 0.8 || b.s0 >= a.s1 - 0.05 || b.s1 <= a.s0 + 0.05) return; if (b.s1 > a.s1 + 1.5 && b.s0 >= a.s0 - 0.1) b.s0 = a.s1; else if (b.s0 < a.s0 - 1.5 && b.s1 <= a.s1 + 0.1) b.s1 = a.s0; }));
    return G;
  }
  function simplify(pts) {
    const q = []; pts.forEach((p) => { const l = q[q.length - 1]; if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 0.02) q.push({ x: R2(p.x), z: R2(p.z) }); });
    for (let i = q.length - 2; i > 0; i--) { const a = q[i - 1], b = q[i], c = q[i + 1]; if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) < 1e-4) q.splice(i, 1); }
    return q;
  }
  // a way cut where it enters and leaves a passage: the part inside is as wide as the passage (one that goes in for a step or two only stays as it is, unless the passage is too narrow for it: to a door 1.4 m into a gap of 80 cm it lay 1.2 m wide, on both walls)
  function inPassage(p, pas) {
    const out = []; let cur = [p.pts[0]]; const flush = () => { const q = simplify(cur); if (q.length > 1) out.push({ pts: q, w: W }); };
    for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1], ax = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', cc = ax === 'x' ? 'z' : 'x', up = b[ax] > a[ax], lo = Math.min(a[ax], b[ax]), hi = Math.max(a[ax], b[ax]);
      pas.filter((t) => t.ax === ax && Math.abs(t.mid - a[cc]) < 0.03 && Math.min(t.s1, hi) - Math.max(t.s0, lo) > (t.w < W - 0.04 ? 0.1 : Math.min(1.5, (t.s1 - t.s0) * 0.5))).sort((s, t) => (up ? s.s0 - t.s0 : t.s0 - s.s0)).forEach((t) => {
        const u0 = Math.max(t.s0, lo), u1 = Math.min(t.s1, hi), p0 = {}, p1 = {}; p0[cc] = p1[cc] = a[cc]; p0[ax] = up ? u0 : u1; p1[ax] = up ? u1 : u0;
        const c0 = Math.max(t.b0, t.s0), c1 = Math.min(t.b1, t.s1), all = u1 - u0 > (t.s1 - t.s0) * 0.4 && Math.min(u1, c1) - Math.max(u0, c0) > (c1 - c0) * 0.4, e0 = Object.assign({}, p0), e1 = Object.assign({}, p1); if (all) { e0[ax] = up ? Math.min(u0, c0) : Math.max(u1, c1); e1[ax] = up ? Math.max(u1, c1) : Math.min(u0, c0); } // (walked for a good part of where rooms stand on both sides, it is a hall from end to end)
        cur.push(p0); flush(); out.push({ pts: [e0, e1].map((q) => ({ x: R2(q.x), z: R2(q.z) })), w: Math.floor(t.w * 100 + 0.05) / 100, passage: true }); cur = [p1];
      });
      cur.push(b);
    }
    flush(); return out;
  }
  // where a way runs on past the end of a narrow passage with a room still at its side, it stays as narrow until that room ends: it would lie on the wall
  function squeeze(ways, rooms) {
    const out = [];
    ways.forEach((p) => { if (p.passage || p.corridor) { out.push(p); return; } let cur = [p.pts[0]]; const flush = () => { const q = simplify(cur); if (q.length > 1) out.push(Object.assign({}, p, { pts: q })); };
      p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], k = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', c = k === 'x' ? 'z' : 'x', up = b[k] > a[k], lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]);
        const at = (v) => { const d = Math.min(...rooms.filter((r) => v > r[k + '0'] && v < r[k + '1']).map((r) => Math.max(r[c + '0'] - a[c], a[c] - r[c + '1']))); return d < p.w / 2 - 0.05 && d >= 0.28 ? Math.floor(d * 200 + 0.05) / 100 : 0; };
        const end = (q) => ways.some((t) => t.passage && t.pts.length === 2 && Math.abs(t.pts[0][c] - t.pts[1][c]) < 0.03 && t.pts.some((e) => Math.hypot(e.x - q.x, e.z - q.z) < 0.03)), pt = (v) => Object.assign({}, a, { [k]: R2(v) });
        if (Math.abs(a[c] - b[c]) < 0.03) { const S = [lo, hi].concat(...rooms.map((r) => [r[k + '0'], r[k + '1']])).filter((v) => v >= lo && v <= hi).sort((x, y) => (up ? x - y : y - x)), L = S.slice(1).map((e, j) => { const s = S[j], w = Math.abs(e - s) > 0.1 ? at((s + e) / 2) : 0; return { s: pt(s), e: pt(e), w: w, on: w > 0 && (end(pt(s)) || end(pt(e))) }; });
          for (let n = 1; n < L.length; n++) if (L[n].w && L[n - 1].on) L[n].on = true; for (let n = L.length - 2; n >= 0; n--) if (L[n].w && L[n + 1].on) L[n].on = true;
          L.forEach((q) => { if (!q.on) return; cur.push(q.s); flush(); out.push({ pts: [q.s, q.e], w: q.w, passage: true }); cur = [Object.assign({}, q.e)]; }); }
        cur.push(b); });
      flush(); });
    // (on from the passage it belongs to, it is one piece with it)
    for (let i = out.length - 1; i >= 0; i--) { const p = out[i]; if (!p.passage || p.pts.length !== 2) continue; const [a, b] = p.pts, k = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', c = k === 'x' ? 'z' : 'x'; const t = out.find((q) => q !== p && q.passage && q.pts.length === 2 && Math.abs(q.w - p.w) < 0.02 && Math.abs(q.pts[0][c] - a[c]) < 0.03 && Math.abs(q.pts[1][c] - a[c]) < 0.03 && Math.min(...[0, 1].map((n) => Math.min(Math.abs(q.pts[n][k] - a[k]), Math.abs(q.pts[n][k] - b[k])))) < 0.03); if (!t) continue; const v = [a[k], b[k], t.pts[0][k], t.pts[1][k]], f = t.pts[1][k] > t.pts[0][k]; t.pts[0][k] = f ? Math.min(...v) : Math.max(...v); t.pts[1][k] = f ? Math.max(...v) : Math.min(...v); out.splice(i, 1); }
    return out;
  }
  // a way that steps aside by less than a metre on its way from one thing to the next runs straight: a door still opens on it, and
  // where it meets another way it slides along that one. The ways that join the part that moves follow it
  const near = (q, p) => { let d = 1e9; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)); } return d; };
  function unkink(ways, solid, doors) {
    const clear = (a, b) => !solid.some((r) => Math.min(a.x, b.x) < r.x1 + 0.28 && Math.max(a.x, b.x) > r.x0 - 0.28 && Math.min(a.z, b.z) < r.z1 + 0.28 && Math.max(a.z, b.z) > r.z0 - 0.28 && !(doors || []).some((d) => (Math.hypot(d.x - a.x, d.z - a.z) < 1 || Math.hypot(d.x - b.x, d.z - b.z) < 1) && r.id === d.room));
    ways.forEach((p) => { if (p.corridor || p.passage) return;
      for (let i = p.pts.length - 3; i >= 1; i--) {
        const P = p.pts, b = P[i], c = P[i + 1], a = P[i - 1], d = P[i + 2]; if (!a || !d) continue;
        const k = Math.abs(c.x - b.x) > Math.abs(c.z - b.z) ? 'x' : 'z', s = k === 'x' ? 'z' : 'x', by = c[k] - b[k];
        if (Math.abs(by) >= 1 || Math.abs(b[s] - c[s]) > 0.02 || Math.abs(a[k] - b[k]) > 0.02 || Math.abs(c[k] - d[k]) > 0.02 || (b[s] - a[s]) * (d[s] - c[s]) < 0) continue;
        // may this leg (from the step out to e) go over by v?
        const may = (e, last, step1, v) => {
          const e1 = Object.assign({}, e), s1 = Object.assign({}, step1); e1[k] += v; s1[k] += v; if (!clear(e1, s1)) return false;
          if (!last) return true;
          const dr = (doors || []).find((q) => Math.hypot(q.x - e.x, q.z - e.z) < 0.06); if (dr) return Math.abs(v) <= (dr.w || 1.6) / 2 + p.w / 2 - 0.5 && Math.abs(k === 'x' ? dr.nx : dr.nz) < 0.5;
          const on = ways.filter((q) => q !== p && near(e, q) <= q.w / 2 + 0.05); return !on.length || on.some((q) => near(e1, q) <= q.w / 2 + 0.05);
        };
        const la = i - 1 === 0, ld = i + 2 === P.length - 1, l1 = Math.abs(b[s] - a[s]), l2 = Math.abs(d[s] - c[s]);
        const opts = [[a, b, la, by, l1], [d, c, ld, -by, l2]].filter((q) => may(q[0], q[2], q[1], q[3])).sort((m, n) => m[4] - n[4]); if (!opts.length) continue;
        const [e, st, , v] = opts[0], old = { a: Object.assign({}, e), b: Object.assign({}, st) }; e[k] = R2(e[k] + v); st[k] = R2(st[k] + v);
        ways.forEach((q) => { if (q === p) return; [[0, 1], [q.pts.length - 1, q.pts.length - 2]].forEach(([m, n]) => { const t = q.pts[m], u = q.pts[n]; if (Math.abs(t[k] - old.a[k]) < 0.03 && t[s] > Math.min(old.a[s], old.b[s]) - 0.03 && t[s] < Math.max(old.a[s], old.b[s]) + 0.03 && Math.abs(t[s] - u[s]) < 0.03 && !q.corridor) t[k] = R2(t[k] + v); }); });
        p.pts = simplify(P); i = Math.min(i, p.pts.length - 2);
      }
    });
  }
  // ways that go on from each other end to end with a step of less than a metre between them lie on one line, clear of every wall along them. Only when no door loses its way by it, no end hangs
  // free, and no two ways come to lie beside one another. have: the ways that are there already, they stay
  function level(ways, solid, doors, have) {
    const legs = (l) => [].concat(...l.map((p) => p.pts.slice(1).map((b, i) => { const a = p.pts[i], k = Math.abs(a.z - b.z) < 0.02 ? 'x' : Math.abs(a.x - b.x) < 0.02 ? 'z' : '', c = k === 'x' ? 'z' : 'x'; return { p: p, i: i, k: k, c: c, at: a[c], w: p.w || W, s0: Math.min(a[k], b[k]), s1: Math.max(a[k], b[k]) }; }).filter((l) => l.k))), all = () => ways.concat(have);
    // what is wrong with the ways as they lie: doors no way runs past (each needs steps of its own), ends that hang free, ways beside one another
    const faults = () => {
      const A = all(), L = legs(A), free = ways.reduce((n, p) => n + [p.pts[0], p.pts[p.pts.length - 1]].filter((e) => !doors.some((d) => Math.hypot(d.x - e.x, d.z - e.z) < 0.4) && !A.some((q) => q !== p && near(e, q) < 0.05)).length, 0);
      return [doors.filter((d) => !L.some((l) => l.s1 - l.s0 >= 2 && Math.abs(d[l.c] - l.at) <= l.w / 2 + 0.1 && d[l.k] > l.s0 - 0.5 && d[l.k] < l.s1 + 0.5)).length, free, L.reduce((n, a, i) => n + L.slice(i + 1).filter((b) => a.k === b.k && a.p !== b.p && Math.abs(a.at - b.at) < (a.w + b.w) / 2 - 0.05 && Math.min(a.s1, b.s1) - Math.max(a.s0, b.s0) > 0.3).length, 0)];
    };
    const L = legs(ways.filter((p) => !p.corridor && !p.passage)).filter((l) => l.s1 - l.s0 >= 2), up = L.map((_, i) => i), g = (i) => { while (up[i] !== i) i = up[i]; return i; }, by = {};
    L.forEach((a, i) => L.forEach((b, j) => { if (j > i && a.k === b.k && Math.abs(a.at - b.at) < 1 && Math.abs(Math.max(a.s0, b.s0) - Math.min(a.s1, b.s1)) < 0.1) up[g(j)] = g(i); })); L.forEach((l, i) => { (by[g(i)] = by[g(i)] || []).push(l); });
    Object.keys(by).forEach((n) => {
      const G = by[n], k = G[0].k, c = G[0].c, ats = G.map((l) => l.at); if (Math.max(...ats) - Math.min(...ats) < 0.02) return;
      const cost = (v) => G.reduce((m, l) => m + Math.abs(l.at - v) * (l.s1 - l.s0), 0), was = JSON.stringify(ways.map((p) => p.pts)), f0 = faults(), back = () => JSON.parse(was).forEach((pts, i) => { ways[i].pts = pts; });
      ats.concat(...solid.map((q) => [R2(q[c + '1'] + 0.3), R2(q[c + '0'] - 0.3)].filter((t) => ats.some((e) => Math.abs(e - t) < 1)))).filter((v, i, A) => A.indexOf(v) === i && G.every((l) => !solid.some((q) => l.s0 < q[k + '1'] + 0.28 && l.s1 > q[k + '0'] - 0.28 && v < q[c + '1'] + 0.28 && v > q[c + '0'] - 0.28))).sort((p, q) => cost(p) - cost(q)).slice(0, 4).some((v) => {
        G.forEach((l) => { const o = l.at; ways.forEach((q) => { const P = q.pts; if (q === l.p) { P[l.i][c] = P[l.i + 1][c] = v; return; } [[0, 1], [P.length - 1, P.length - 2]].forEach(([m, n]) => { const t = P[m], u = P[n]; if (Math.abs(t[c] - o) < 0.03 && t[k] > l.s0 - 0.03 && t[k] < l.s1 + 0.03 && Math.abs(t[k] - u[k]) < 0.03) t[c] = v; }); }); });
        if (faults().every((x, i) => x <= f0[i])) return true; back(); return false;
      });
    });
    ways.forEach((p) => { p.pts = simplify(p.pts); });
  }
  function run(o) {
    // a gap is walked as a corridor when the doors of two rooms at least open on it;
    // a yard between two wings is only crossed
    const rooms = o.rooms || [], doors = (o.doors || []).map((d) => Object.assign({}, d, { out0: d.out === true })), opens = (t) => new Set((o.doors || []).filter((d) => { const s = t.ax, c = s === 'x' ? 'z' : 'x', n = s === 'x' ? d.nz : d.nx; return Math.abs(n) > 0.5 && d[s] > t.s0 && d[s] < t.s1 && Math.abs(d[c] - t.mid) <= t.w / 2 + 0.45 && (t.mid - d[c]) * n > 0; }).map((d) => d.room)).size;
    // how much of each side of a gap has rooms along it: the lesser of the two, 0 to 1
    const lined = (t) => { const s = t.ax, c = s === 'x' ? 'z' : 'x', on = (e, v) => rooms.reduce((n, r) => (Math.abs(r[c + e] - v) > 0.6 ? n : n + Math.max(0, Math.min(t.s1, r[s + '1']) - Math.max(t.s0, r[s + '0']))), 0); return Math.min(on('1', t.lo), on('0', t.hi)) / (t.s1 - t.s0); };
    const HALL = 3.2, roads = o.roads || [], keep = o.keepOut || [], gaps = corridors(rooms), cor = gaps.filter((t) => { const n = opens(t); return n >= 2 && (t.w <= HALL || (n >= 3 && lined(t) >= 0.6)); }),
      // a narrow gap no door opens on is a passage: a way through it fills it from wall to wall
      pas = gaps.filter((t) => cor.indexOf(t) < 0 && t.w <= 3), solid = rooms.concat(keep);
    if (!doors.length) return [];
    const up = {}, grp = (id) => { while (up[id] != null) id = up[id]; return id; }; (o.links || []).forEach(([a, b]) => { const p = grp(a), q = grp(b); if (p !== q) up[p] = q; });
    // the legs of the ways that are there; a gap one of them runs down is no corridor to lay any more
    const have = []; (o.have || []).forEach((p) => { for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], ax = Math.abs(b.z - a.z) < 0.03 ? 'x' : Math.abs(b.x - a.x) < 0.03 ? 'z' : ''; if (Math.hypot(b.x - a.x, b.z - a.z) > 0.02) have.push({ a: a, b: b, w: p.w || W, ax: ax, c: ax === 'x' ? a.z : a.x, s0: ax ? Math.min(a[ax], b[ax]) : 0, s1: ax ? Math.max(a[ax], b[ax]) : 0 }); } });
    // a slanting one is only met where one of its legs ends: it is cut where a door looks straight at it, and where another way crosses it
    for (let i = have.length - 1; i >= 0; i--) {
      const h = have[i]; if (h.ax) continue; const dx = h.b.x - h.a.x, dz = h.b.z - h.a.z, L = Math.hypot(dx, dz), ts = [];
      doors.forEach((d) => { const v = Math.abs(d.nx) > 0.5, t = v ? (d.z - h.a.z) / (dz || 1e-9) : (d.x - h.a.x) / (dx || 1e-9), x = v ? h.a.x + dx * t : d.x, z = v ? d.z : h.a.z + dz * t, far = (x - d.x) * d.nx + (z - d.z) * d.nz; if (t * L < 0.5 || (1 - t) * L < 0.5 || far < 0.3 || far > 30) return; if (solid.some((r) => Math.min(x, d.x) < r.x1 - 0.05 && Math.max(x, d.x) > r.x0 + 0.05 && Math.min(z, d.z) < r.z1 - 0.05 && Math.max(z, d.z) > r.z0 + 0.05)) return; ts.push(t); });
      have.forEach((q) => { if (q === h) return; const ex = q.b.x - q.a.x, ez = q.b.z - q.a.z, X0 = dx * ez - dz * ex; if (Math.abs(X0) < 1e-6) return; const t = ((q.a.x - h.a.x) * ez - (q.a.z - h.a.z) * ex) / X0, u = ((q.a.x - h.a.x) * dz - (q.a.z - h.a.z) * dx) / X0; if (t * L > 0.5 && (1 - t) * L > 0.5 && u > -0.01 && u < 1.01) ts.push(t); });
      const cut = [0].concat(ts.sort((p, q) => p - q).filter((t, k, A) => !k || (t - A[k - 1]) * L > 0.1), 1).map((t) => ({ x: h.a.x + dx * t, z: h.a.z + dz * t })); if (cut.length > 2) have.splice(i, 1, ...cut.slice(1).map((b, k) => Object.assign({}, h, { a: cut[k], b })));
    }
    const done0 = (t) => have.reduce((n, h) => (h.ax === t.ax && h.c > t.lo - 0.1 && h.c < t.hi + 0.1 ? n + Math.max(0, Math.min(h.s1, t.s1) - Math.max(h.s0, t.s0)) : n), 0) > (t.s1 - t.s0) * 0.5;
    if (have.length) [cor, pas].forEach((l) => { for (let i = l.length - 1; i >= 0; i--) if (done0(l[i])) l.splice(i, 1); });
    // rooms in a row: doors in one line, looking the same way, each room beside the next one. rows: the line in front of them
    const rows = []; ['x', 'z'].forEach((s) => { const c = s === 'x' ? 'z' : 'x', n = 'n' + c; [1, -1].forEach((sg) => {
      const a = doors.filter((d) => d[n] * sg > 0.5).map((d) => ({ d: d, r: rooms.find((r) => r.id === d.room) })).filter((q) => q.r).sort((p, q) => p.r[s + '0'] - q.r[s + '0']); let run1 = [];
      const wall = (r) => (sg > 0 ? r[c + '1'] : r[c + '0']), bridge = (l, r) => { let e = l[s + '1']; for (let more = true; more;) { more = false; rooms.forEach((q) => { if (Math.abs(wall(q) - wall(l)) <= 0.35 && q[s + '0'] - e < 1 && q[s + '1'] > e + 0.05 && q[s + '0'] < r[s + '0']) { e = q[s + '1']; more = true; } }); } return e; }, put = () => { if (run1.length > 1) rows.push({ ax: s, sg: sg, n: run1.length, wall: (sg > 0 ? Math.max : Math.min).apply(null, run1.map((q) => wall(q.r))), at: (sg > 0 ? Math.max : Math.min).apply(null, run1.map((q) => wall(q.r))) + sg * (run1.length > 2 ? ROW : OFF), s0: run1[0].r[s + '0'], s1: run1[run1.length - 1].r[s + '1'], doors: run1.map((q) => q.d) }); run1 = []; };
      const left = a.slice(); while (left.length) { run1 = [left.shift()]; for (let k = 0; k < left.length;) { const l = run1[run1.length - 1].r, r = left[k].r; if (Math.abs(wall(r) - wall(l)) <= 0.35 && (r[s + '0'] - l[s + '1'] <= 4 || r[s + '0'] - bridge(l, r) < 1) && r[s + '0'] - l[s + '1'] > -0.5) { run1.push(left[k]); left.splice(k, 1); } else k++; } put(); }
    }); });
    // two rows that look at each other over a corridor's width without standing opposite each other (the farrowing rooms on one
    // side, the nursery further along on the other): one straight corridor along both, when nothing stands in it
    rows.forEach((p) => rows.forEach((q) => {
      const s = p.ax, c = s === 'x' ? 'z' : 'x', w = q.wall - p.wall; if (q.ax !== s || p.sg !== 1 || q.sg !== -1 || w < 1 || w > HALL || Math.max(q.s0 - p.s1, p.s0 - q.s1) > 12) return;
      const t = { ax: s, lo: p.wall, hi: q.wall, s0: Math.min(p.s0, q.s0), s1: Math.max(p.s1, q.s1), mid: (p.wall + q.wall) / 2, w: w }; if (have.length && done0(t)) return;
      if (solid.some((r) => r[s + '0'] < t.s1 - 0.05 && r[s + '1'] > t.s0 + 0.05 && r[c + '0'] < t.hi - 0.05 && r[c + '1'] > t.lo + 0.05)) return;
      const old = cor.filter((g) => g.ax === s && Math.abs(g.mid - t.mid) < 0.6 && g.s0 < t.s1 && g.s1 > t.s0); if (old.some((g) => g.s0 <= t.s0 + 0.5 && g.s1 >= t.s1 - 0.5)) return;
      old.forEach((g) => { t.s0 = Math.min(t.s0, g.s0); t.s1 = Math.max(t.s1, g.s1); cor.splice(cor.indexOf(g), 1); }); cor.push(t);
    }));
    const inRow = new Set(); rows.forEach((t) => t.doors.forEach((d) => inRow.add(d)));
    // every door in the wall a row makes; two rooms with three doors between them have a corridor along them as well
    rows.forEach((t) => { const c = t.ax === 'x' ? 'z' : 'x', of = new Set(t.doors.map((d) => d.room)); t.all = doors.filter((d) => of.has(d.room) && d['n' + c] * t.sg > 0.5 && Math.abs(d[c] - t.wall) < 0.6).sort((p, q) => p[t.ax] - q[t.ax]); });
    const fronts = rows.filter((t, i) => (t.n >= 3 || t.all.filter((d) => !d.out0).length >= 3) && !rows.slice(0, i).some((q) => q.ax === t.ax && q.sg === t.sg && Math.abs(q.wall - t.wall) < 0.4 && q.s0 <= t.s0 + 0.05 && q.s1 >= t.s1 - 0.05));
    // a room that stands across the end of a row and opens on it (the sow barn at the head of the farrowing corridor): the way along the
    // row lies on the line of that door
    fronts.forEach((t) => { const k = t.ax, c = k === 'x' ? 'z' : 'x', nk = 'n' + k; if (t.n < 3) t.at = t.wall + t.sg * ROW; t.ends = [[t.s0, 1], [t.s1, -1]].map(([e, n]) => doors.filter((d) => !d.out0 && d[nk] * n > 0.5 && (e - d[k]) * n > -0.3 && (e - d[k]) * n < 4 && (d[c] - t.wall) * t.sg > 0.45 && (d[c] - t.wall) * t.sg < 2).sort((p, q) => Math.abs(p[k] - e) - Math.abs(q[k] - e))[0]).filter(Boolean); if (t.ends.length) t.at = t.ends.slice().sort((p, q) => Math.abs(p[c] - t.at) - Math.abs(q[c] - t.at))[0][c]; });
    // the lines a way may follow
    const uniq = (a) => { a.sort((p, q) => p - q); const b = []; a.forEach((v) => { if (!b.length || v - b[b.length - 1] > 0.02) b.push(v); }); return b; };
    const xs = [], zs = [];
    solid.forEach((r) => { xs.push(r.x0 - OFF, r.x1 + OFF); zs.push(r.z0 - OFF, r.z1 + OFF); });
    // (a way that is there along the face of a row is the way of that row: nothing is laid beside it)
    fronts.forEach((t) => { const off = (h) => (h.c - t.wall) * t.sg, h = have.filter((q) => q.ax === t.ax && off(q) > 0.2 && off(q) < 2.5 && Math.min(q.s1, t.s1) - Math.max(q.s0, t.s0) > (t.s1 - t.s0) * 0.5).sort((p, q) => off(p) - off(q))[0]; if (h) { t.at = h.c; t.laid = true; } });
    cor.concat(pas).forEach((t) => (t.ax === 'x' ? zs : xs).push(t.mid)); fronts.forEach((t) => (t.ax === 'x' ? zs : xs).push(t.at));
    doors.forEach((d) => (Math.abs(d.nx) > 0.5 ? zs : xs).push(Math.abs(d.nx) > 0.5 ? d.z : d.x));
    roads.forEach((r) => { zs.push(r.z); xs.push(r.x0, r.x1); }); have.forEach((h) => { xs.push(h.a.x, h.b.x); zs.push(h.a.z, h.b.z); });
    const X = uniq(xs), Z = uniq(zs), nx = X.length, nz = Z.length, id = (i, j) => i * nz + j, at = (n) => ({ x: X[(n / nz) | 0], z: Z[n % nz] });
    const E = 0.28, hit = (x0, z0, x1, z1) => solid.some((r) => x0 < r.x1 + E && x1 > r.x0 - E && z0 < r.z1 + E && z1 > r.z0 - E);
    const all0 = cor.concat(pas), inCor = (x, z) => all0.find((t) => (t.ax === 'x' ? x > t.s0 && x < t.s1 && z > t.lo && z < t.hi : z > t.s0 && z < t.s1 && x > t.lo && x < t.hi));
    // a way leaves a row of rooms at its end rather than between its doors (the lanes between barns run at the barn ends)
    const leave = (d, x0, z0, x1, z1) => { let c = 0; fronts.forEach((q) => { if ((q.ax === 'x') !== !!d) return; const m = d ? x0 : z0, a = d ? z0 : x0, b = d ? z1 : x1; if ((Math.abs(a - q.at) > 0.03 && Math.abs(b - q.at) > 0.03) || (q.sg > 0 ? b <= q.at + 0.03 : a >= q.at - 0.03)) return; const e = Math.min(m - q.s0, q.s1 - m); if (e > 0) c = Math.max(c, Math.min(3, e * 0.1)); }); return c; };
    // what a step costs: its length; much more beside the middle of a corridor, more within reach of a wall
    const memo = new Map(), onHave = (ax, c, m) => have.find((h) => h.ax === ax && Math.abs(h.c - c) < 0.03 && m > h.s0 - 0.01 && m < h.s1 + 0.01);
    // (prev: the suggested ways as they were before the change. A way goes again where it went unless another is clearly better: a room
    // made a metre wider does not send the way to the road round the other side of the farm)
    const prev = []; (o.prev || []).forEach((p) => p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], ax = Math.abs(a.z - b.z) < 0.03 ? 'x' : Math.abs(a.x - b.x) < 0.03 ? 'z' : ''; if (ax) prev.push({ ax: ax, c: ax === 'x' ? a.z : a.x, s0: Math.min(a[ax], b[ax]), s1: Math.max(a[ax], b[ax]) }); }));
    const onPrev = (ax, c, m) => prev.some((h) => h.ax === ax && Math.abs(h.c - c) < 1.5 && m > h.s0 - 1 && m < h.s1 + 1);
    const step = (i, j, d) => { // d 0: to i + 1, 1: to j + 1
      const k = id(i, j) * 2 + d; let c = memo.get(k); if (c !== undefined) return c;
      const x0 = X[i], z0 = Z[j], x1 = d ? x0 : X[i + 1], z1 = d ? Z[j + 1] : z0;
      if (have.length && onHave(d ? 'z' : 'x', d ? x0 : z0, d ? (z0 + z1) / 2 : (x0 + x1) / 2)) c = (x1 - x0 + z1 - z0) * 0.02;
      else if (hit(x0, z0, x1, z1)) c = -1;
      else if (!d && roads.some((r) => Math.abs(z0 - r.z) < 0.05 && x1 > r.x0 && x0 < r.x1)) c = (x1 - x0) * 8; // nothing is laid along the yard road
      else { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, t = inCor(mx, mz); let f = 1; if (t && (t.ax === 'x') === !d && Math.abs((d ? mx : mz) - t.mid) > 0.03) f = 5; else if (t && (t.ax === 'x') === !d) f = pas.indexOf(t) >= 0 ? PASF : 0.8; else if (fronts.some((q) => (q.ax === 'x') === !d && Math.abs((d ? mx : mz) - q.at) < 0.03 && (d ? mz : mx) > q.s0 && (d ? mz : mx) < q.s1)) f = ROWF; else if (fronts.some((q) => (q.ax === 'x') === !d && Math.abs((d ? mx : mz) - q.at) < 0.5 && (d ? mz : mx) > q.s0 && (d ? mz : mx) < q.s1)) f = 3; c = ((x1 - x0 + z1 - z0) * f + leave(d, x0, z0, x1, z1)) * (prev.length && onPrev(d ? 'z' : 'x', d ? x0 : z0, d ? mz : mx) ? 0.75 : 1); }
      memo.set(k, c); return c;
    };
    const near = (A, v) => { let b = 0; A.forEach((q, i) => { if (Math.abs(q - v) < Math.abs(A[b] - v)) b = i; }); return b; };
    // (a slanting way that is there is walked from one end to the other)
    const jump = new Map(); have.forEach((h) => { if (h.ax) return; const p = id(near(X, h.a.x), near(Z, h.a.z)), q = id(near(X, h.b.x), near(Z, h.b.z)), c = Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) * 0.02; [[p, q], [q, p]].forEach(([m, n]) => { if (!jump.has(m)) jump.set(m, []); jump.get(m).push([n, c]); }); });
    // from many places at once to the nearest place that wants to be reached; state: the node and the way it was entered (0 along x, 1 along z, 2 either)
    const reach = (from, want, max) => {
      const N = nx * nz * 3, dist = new Map(), prev = new Map(), H = [];
      const push = (c, s) => { H.push([c, s]); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p; } };
      const pop = () => { const a = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i; const p = 2 * i + 1, q = p + 1; if (p < H.length && H[p][0] < H[m][0]) m = p; if (q < H.length && H[q][0] < H[m][0]) m = q; if (m === i) break; const t = H[m]; H[m] = H[i]; H[i] = t; i = m; } } return a; };
      from.forEach((f) => { const s = f.n * 3 + (f.d == null ? 2 : f.d), c = f.c || 0; if (!dist.has(s) || dist.get(s) > c) { dist.set(s, c); prev.set(s, -1); push(c, s); } });
      while (H.length) {
        const [c, s] = pop(); if (c > dist.get(s)) continue; if (max && c > max) return null;
        const n = (s / 3) | 0, d = s % 3, w = want(n, d); if (w) { const ns = []; for (let q = s; q !== -1; q = prev.get(q)) ns.push((q / 3) | 0); return { nodes: ns.reverse(), hit: w, cost: c }; }
        const i = (n / nz) | 0, j = n % nz, go = (i2, j2, cc, d2) => { if (cc < 0) return; const s2 = id(i2, j2) * 3 + d2, c2 = c + cc + (d !== 2 && d !== d2 ? TURN : 0); if (!dist.has(s2) || c2 < dist.get(s2) - 1e-9) { dist.set(s2, c2); prev.set(s2, s); push(c2, s2); } };
        (jump.get(n) || []).forEach(([m, cc]) => { const s2 = m * 3 + 2, c2 = c + cc; if (!dist.has(s2) || c2 < dist.get(s2) - 1e-9) { dist.set(s2, c2); prev.set(s2, s); push(c2, s2); } });
        if (i < nx - 1) go(i + 1, j, step(i, j, 0), 0); if (i > 0) go(i - 1, j, step(i - 1, j, 0), 0);
        if (j < nz - 1) go(i, j + 1, step(i, j, 1), 1); if (j > 0) go(i, j - 1, step(i, j - 1, 1), 1);
      }
      return null;
    };
    // a door opens straight out: the places on its line it can start from, the nearest first
    const haveAt = (n) => { const p = at(n); return onHave('x', p.z, p.x) || onHave('z', p.x, p.z) || have.find((h) => !h.ax && (Math.hypot(h.a.x - p.x, h.a.z - p.z) < 0.03 || Math.hypot(h.b.x - p.x, h.b.z - p.z) < 0.03)); };
    doors.forEach((d) => {
      const side = Math.abs(d.nx) > 0.5, A = side ? X : Z, v = side ? d.x : d.z, sg = side ? Math.sign(d.nx) : Math.sign(d.nz), fix = near(side ? Z : X, side ? d.z : d.x); d.out = [];
      const own = rooms.find((r) => r.id === d.room), others = solid.filter((r) => r !== own);
      let stop = 12; others.forEach((r) => { const p = side ? d.z : d.x, a0 = side ? r.z0 : r.x0, a1 = side ? r.z1 : r.x1, f = side ? (sg > 0 ? r.x0 - v : v - r.x1) : (sg > 0 ? r.z0 - v : v - r.z1); if (p > a0 - 0.3 && p < a1 + 0.3 && f > -0.3) stop = Math.min(stop, f); });
      // (further out than 3 m it is a way like any other, at its cost)
      A.forEach((q, i) => { const f = (q - v) * sg, n = side ? id(i, fix) : id(fix, i); if (f > -0.6 && f < 3 && have.length && haveAt(n)) { d.out.push({ n: n, d: side ? 0 : 1, c: Math.max(0, f) }); return; } if (f < 0.3 || f > Math.min(stop - 0.3, 3)) return; d.out.push({ n: n, d: side ? 0 : 1, c: f }); });
      if (!d.out.length) A.forEach((q, i) => { const f = (q - v) * sg; if (f < 0.3 || f > stop - 0.3 || (d.out.length && d.out[0].c <= f)) return; d.out = [{ n: side ? id(i, fix) : id(fix, i), d: side ? 0 : 1, c: f }]; });
      d.out.sort((p, q) => p.c - q.c);
      // a door that may go anywhere along its wall: every line that comes to the wall is a place for it
      if (d.free && !inRow.has(d) && !cor.some((t) => (t.ax === 'x') !== side && Math.abs(v - (sg > 0 ? t.lo : t.hi)) < 0.7 && (side ? d.z : d.x) > t.s0 && (side ? d.z : d.x) < t.s1)) {
        const B = side ? Z : X, home = side ? d.z : d.x; d.any = [];
        B.forEach((p, k) => { if (p < d.free[0] || p > d.free[1]) return; let lim = 12; others.forEach((r) => { const a0 = side ? r.z0 : r.x0, a1 = side ? r.z1 : r.x1, f = side ? (sg > 0 ? r.x0 - v : v - r.x1) : (sg > 0 ? r.z0 - v : v - r.z1); if (p > a0 - 0.75 && p < a1 + 0.75 && f > -0.3) lim = Math.min(lim, f); }); if (lim < 0.9) return;
          A.forEach((q, i) => { const f = (q - v) * sg; if (f < 0.3 || f > Math.min(lim - 0.3, 3)) return; d.any.push({ n: side ? id(i, k) : id(k, i), d: side ? 0 : 1, c: f + Math.abs(p - home) * 0.05, p: p }); }); });
        if (d.any.length) d.out = d.any.slice().sort((p, q) => p.c - q.c); else d.any = null;
      }
    });
    // where a free door ends up: on the line of the place the way came to
    const moved = [], settle = (d, n) => { if (!d.any) return; const p = d.any.find((q) => q.n === n).p, side = Math.abs(d.nx) > 0.5; d.out = d.any.filter((q) => q.p === p).sort((a, b) => a.c - b.c); d.any = null; if (Math.abs((side ? d.z : d.x) - p) > 0.05) { if (side) d.z = p; else d.x = p; moved.push({ id: d.id, x: d.x, z: d.z }); } };
    const NEAR = 4.5, HALLWAY = 12, ROUND = 12, useful = doors.filter((d) => d.out.length); if (!useful.length) return [];
    const edges = new Map(), inTree = new Set(), key = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
    const isHave = (a, b) => { const p = at(a), q = at(b); return have.length > 0 && ((jump.get(a) || []).some((e) => e[0] === b) || !!onHave(Math.abs(p.z - q.z) < 0.001 ? 'x' : 'z', Math.abs(p.z - q.z) < 0.001 ? p.z : p.x, Math.abs(p.z - q.z) < 0.001 ? (p.x + q.x) / 2 : (p.z + q.z) / 2)); };
    const lay = (nodes) => { for (let i = 1; i < nodes.length; i++) if (!isHave(nodes[i - 1], nodes[i])) edges.set(key(nodes[i - 1], nodes[i]), [nodes[i - 1], nodes[i]]); nodes.forEach((n) => { inTree.add(n); if (have.length && pieceAt.has(n)) take(pieceAt.get(n)); }); };
    const stubs = [], done = new Set();
    // (a door that joins further out passes the places before it, so that a way going the other way there meets it)
    const onMid = (n) => { const p = at(n); return cor.some((t) => (t.ax === 'x' ? Math.abs(p.z - t.mid) < 0.03 && p.x > t.s0 && p.x < t.s1 : Math.abs(p.x - t.mid) < 0.03 && p.z > t.s0 && p.z < t.s1)); };
    // with ways that are there: a door goes no further than the first corridor or way in front of it, and never straight over that to the
    // one behind; and the first of three doors or more that comes to a corridor brings the corridor with it, from the first door on it to the last
    if (have.length) doors.forEach((d) => { if (d.any) return; const i = d.out.findIndex((q) => onMid(q.n) || haveAt(q.n)); if (i >= 0) d.out = d.out.slice(0, i + 1); });
    const whole = new Set(), along = (n) => {
      const p = at(n), t = have.length && cor.find((q) => (q.ax === 'x' ? Math.abs(p.z - q.mid) < 0.03 && p.x > q.s0 && p.x < q.s1 : Math.abs(p.x - q.mid) < 0.03 && p.z > q.s0 && p.z < q.s1)); if (!t || whole.has(t)) return; whole.add(t);
      const k = t.ax, L = k === 'x' ? X : Z, j = near(k === 'x' ? Z : X, t.mid), node = (i) => (k === 'x' ? id(i, j) : id(j, i)), on = []; doors.forEach((d) => { if (!d.any && !d.out0) d.out.forEach((q) => { const e = at(q.n); if (Math.abs(e[k === 'x' ? 'z' : 'x'] - t.mid) < 0.03 && e[k] > t.s0 && e[k] < t.s1) on.push(e[k]); }); }); if (on.length < 3) return; // (two doors make no row)
      const a = Math.min.apply(null, on), b = Math.max.apply(null, on), i0 = near(L, p[k]);
      [1, -1].forEach((dir) => { const N = [node(i0)]; let good = 1; for (let i = i0; dir > 0 ? L[i + 1] <= b + 0.03 : L[i - 1] >= a - 0.03; i += dir) { const q = dir > 0 ? i : i - 1; if (step(k === 'x' ? q : j, k === 'x' ? j : q, k === 'x' ? 0 : 1) < 0) break; N.push(node(i + dir)); if (on.some((e) => Math.abs(e - L[i + dir]) < 0.03)) good = N.length; } if (good > 1) lay(N.slice(0, good)); });
    };
    // the first door of a row that is reached brings the way along the whole row with it, from its first door to its last
    const trunk = (d, n) => { const t = fronts.find((q) => !q.laid && q.all.indexOf(d) >= 0); if (!t) return; const p = at(n), k = t.ax, c = k === 'x' ? 'z' : 'x', L = k === 'x' ? X : Z, j = near(k === 'x' ? Z : X, t.at), node = (i) => (k === 'x' ? id(i, j) : id(j, i)); const me = d.out.find((q) => Math.abs(at(q.n)[c] - t.at) < 0.03); if (!me || cor.some((q) => q.ax === k && t.at > q.lo && t.at < q.hi && Math.min(q.s1, t.s1) - Math.max(q.s0, t.s0) > (t.s1 - t.s0) * 0.5)) return;
      t.laid = true; if (me.n !== n) { const i = d.out.findIndex((q) => q.n === n), m = d.out.indexOf(me); lay(d.out.slice(Math.min(i, m), Math.max(i, m) + 1).map((q) => q.n)); }
      const own = t.all.filter((e) => !e.out0 && !e.any), a = Math.min.apply(null, own.map((e) => e[k]).concat(p[k])), b = Math.max.apply(null, own.map((e) => e[k]).concat(p[k])), i0 = near(L, p[k]);
      [1, -1].forEach((dir) => { const N = [node(i0)]; let good = 1; for (let i = i0; dir > 0 ? L[i + 1] <= b + 0.03 : L[i - 1] >= a - 0.03; i += dir) { const q = dir > 0 ? i : i - 1; if (step(k === 'x' ? q : j, k === 'x' ? j : q, k === 'x' ? 0 : 1) < 0) break; N.push(node(i + dir)); if (own.some((e) => Math.abs(e[k] - L[i + dir]) < 0.03)) good = N.length; } if (good > 1) lay(N.slice(0, good)); }); // (as far as the last door it can come to)
      };
    const join = (d, n) => { settle(d, n); const k = d.out.findIndex((q) => q.n === n); const h0 = have.length ? d.out.findIndex((q, i) => i < k && haveAt(q.n)) : -1; /* (a way that is there lies between the door and that place: the door is on that one, which is joined once) */ if (k > 0 && (h0 >= 0 || !onMid(n))) { lay(d.out.slice(Math.max(0, h0), k + 1).map((q) => q.n)); n = d.out[Math.max(0, h0)].n; } stubs.push({ d: d, n: n }); done.add(d); got.add(grp(d.room)); inTree.add(n); if (have.length && pieceAt.has(n)) take(pieceAt.get(n)); trunk(d, n); along(n); };
    // a room is reached once; a door that leads outside only when its room has no other
    const got = new Set(), kin = {}; useful.forEach((d) => { const g = grp(d.room); (kin[g] = kin[g] || []).push(d); });
    // the ways that are there: the ones that touch are one piece. The piece on the road, or else the longest one, is where the net
    // starts; the doors on a piece are reached once the piece is
    const bits = have.map((h) => (h.ax === 'x' ? { x0: h.s0, x1: h.s1, z0: h.c - h.w / 2, z1: h.c + h.w / 2 } : h.ax ? { x0: h.c - h.w / 2, x1: h.c + h.w / 2, z0: h.s0, z1: h.s1 } : { x0: Math.min(h.a.x, h.b.x), x1: Math.max(h.a.x, h.b.x), z0: Math.min(h.a.z, h.b.z), z1: Math.max(h.a.z, h.b.z) })), bit = have.map((h, i) => i), pc = (i) => { while (bit[i] !== i) i = bit[i]; return i; };
    bits.forEach((a, i) => bits.forEach((b, j) => { if (j > i && Math.max(a.x0 - b.x1, b.x0 - a.x1) < 0.12 && Math.max(a.z0 - b.z1, b.z0 - a.z1) < 0.12 && pc(i) !== pc(j)) bit[pc(j)] = pc(i); }));
    const onLeg = (d, h) => { const dx = h.b.x - h.a.x, dz = h.b.z - h.a.z, t = Math.max(0, Math.min(1, ((d.x - h.a.x) * dx + (d.z - h.a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(h.a.x + dx * t - d.x, h.a.z + dz * t - d.z) <= h.w / 2 + 0.47; };
    const legNodes = (h) => { if (!h.ax) return [id(near(X, h.a.x), near(Z, h.a.z)), id(near(X, h.b.x), near(Z, h.b.z))]; const o = []; (h.ax === 'x' ? X : Z).forEach((v, i) => { if (v > h.s0 - 0.01 && v < h.s1 + 0.01) o.push(h.ax === 'x' ? id(i, near(Z, h.c)) : id(near(X, h.c), i)); }); return o; };
    const taken = new Set(), take = (p) => { if (taken.has(p)) return; taken.add(p); have.forEach((h, i) => { if (pc(i) !== p) return; legNodes(h).forEach((n) => inTree.add(n)); useful.forEach((d) => { if (!done.has(d) && onLeg(d, h)) { done.add(d); got.add(grp(d.room)); } }); }); };
    const pieceAt = new Map(); have.forEach((h, i) => legNodes(h).forEach((n) => { if (!pieceAt.has(n)) pieceAt.set(n, pc(i)); }));
    // rooms that stand wall to wall are one building
    const hs = {}, house = (id) => { while (hs[id] != null) id = hs[id]; return id; }; rooms.forEach((a, i) => rooms.slice(i + 1).forEach((b) => { if (Math.max(b.x0 - a.x1, a.x0 - b.x1) < 0.6 && Math.max(b.z0 - a.z1, a.z0 - b.z1) < 0.6 && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.5) { const p = house(a.id), q = house(b.id); if (p !== q) hs[p] = q; } }));
    const given = new Set(), roundabout = (r) => {
      const me = rooms.find((q) => q.id === r.hit.room), P = r.nodes.map(at); let l = 0, best = 1e9, bp = null; if (!me || fronts.some((t) => t.doors.indexOf(r.hit) >= 0)) return false; // (three rooms in a row have a way along them, wherever it is)
      for (let i = 1; i < P.length; i++) if (!isHave(r.nodes[i - 1], r.nodes[i])) l += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); const thru = !inTree.has(r.nodes[0]); if (l < (thru ? 4 : ROUND) || !(edges.size || taken.size)) return false; // (thru: out by another room's far door and in again)
      // only for a room that is part of a building the ways reach already: one that stands by itself gets its way, however long
      if (!rooms.some((q) => q !== me && got.has(grp(q.id)) && house(q.id) === house(me.id))) return false;
      if (thru) return true;
      const e = P[P.length - 1]; [...edges.values()].map(([a, b]) => [at(a), at(b)]).concat(have.map((h) => [h.a, h.b])).forEach(([p, q]) => { const dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.z - p.z) * dz) / (dx * dx + dz * dz || 1))), k = { x: p.x + dx * t, z: p.z + dz * t }, m = Math.hypot(k.x - e.x, k.z - e.z); if (m < best) { best = m; bp = k; } });
      let n = 0; for (let t = 0.05; t < 1; t += 0.05) { const x = e.x + (bp.x - e.x) * t, z = e.z + (bp.z - e.z) * t; if (x > me.x0 && x < me.x1 && z > me.z0 && z < me.z1) n++; } return n >= 4 || l > best * 2 + 5;
    };
    const want1 = (d) => !given.has(grp(d.room)) && !done.has(d) && !got.has(grp(d.room)) && !(d.out0 && kin[grp(d.room)].some((e) => !e.out0));
    const doorAt = (n) => { const l = useful.filter((d) => want1(d) && d.out.some((q) => q.n === n)); return l.find((d) => d.main) || l[0]; };
    // where the next way may start: anywhere on the ways, or at another door of a room that is reached (walked through, which counts as THRU metres; not to a door in the same wall)
    const THRU = 4, starts1 = () => { const a = [...inTree].map((n) => ({ n: n })); useful.forEach((d) => { if (!done.has(d) && !d.out0 && !d.any && got.has(grp(d.room)) && !kin[grp(d.room)].some((e) => done.has(e) && e.room === d.room && e.nx * d.nx + e.nz * d.nz > 0.5)) d.out.forEach((q) => a.push({ n: q.n, d: q.d, c: q.c + THRU })); }); return a; };
    // the way out: the door that is nearest to the road, by foot
    const onRoad = new Set(); roads.forEach((r) => X.forEach((x, i) => { if (x >= r.x0 - 0.01 && x <= r.x1 + 0.01) onRoad.add(id(i, near(Z, r.z))); }));
    let first = null;
    if (have.length) {
      const L = {}; have.forEach((h, i) => { const p = pc(i); L[p] = (L[p] || 0) + Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) + (roads.some((r) => Math.min(Math.abs(h.a.z - r.z), Math.abs(h.b.z - r.z)) < 1) ? 1e6 : 0); });
      const p = +Object.keys(L).sort((a, b) => L[b] - L[a])[0]; if (useful.some((d) => have.some((h, i) => pc(i) === p && onLeg(d, h)))) take(p);
    }
    if (onRoad.size && ![...inTree].some((n) => onRoad.has(n))) { const starts = [...inTree].map((n) => ({ n: n })); useful.forEach((d) => d.out.forEach((q) => starts.push(q))); first = reach(starts, (n) => onRoad.has(n)); if (first) { const n0 = first.nodes[0], had = inTree.has(n0), d = !had && useful.find((e) => e.out.some((q) => q.n === n0)); lay(first.nodes); if (d) join(d, n0); } }
    let guard = useful.length + 4;
    while (useful.some(want1) && guard-- > 0) {
      if (!inTree.size) { const w1 = useful.filter(want1), d = w1.find((e) => !e.any && e.out.some((q) => onMid(q.n))) || w1.find((e) => !e.any) || w1[0], on = d.out.find((q) => onMid(q.n)); join(d, (on || d.out[0]).n); continue; }
      const r = reach(starts1(), (n) => doorAt(n));
      if (!r) { const d = useful.find(want1); const q = reach(d.out, (n) => onRoad.has(n)); if (q) { lay(q.nodes); join(d, q.nodes[0]); } else join(d, d.out[0].n); continue; }
      // (all the way round a building to a door that only leads outside is no way anybody has: that room keeps its own way in)
      if (roundabout(r)) { given.add(grp(r.hit.room)); continue; }
      const n0 = r.nodes[0]; if (!inTree.has(n0)) { const d = useful.find((e) => !done.has(e) && got.has(grp(e.room)) && e.out.some((q) => q.n === n0)); if (d) join(d, n0); }
      lay(r.nodes); join(r.hit, r.nodes[r.nodes.length - 1]);
    }
    // the other doors of the rooms: the ones that open on a way, or a few steps from one (further along a corridor)
    useful.forEach((d) => { if (done.has(d) || d.out0 || d.any) return; const r = reach(d.out, (n) => inTree.has(n), d.out.some((q) => onMid(q.n)) ? HALLWAY : NEAR); if (r) { lay(r.nodes); join(d, r.nodes[0]); } });
    // a corridor that came in through a room (in by one door, out by the other) and that lies a few steps from the rest is joined to it as well
    if (!have.length) { const up = new Map(), root = (n) => { while (up.has(n)) n = up.get(n); return n; }; edges.forEach(([a, b]) => { a = root(a); b = root(b); if (a !== b) up.set(a, b); });
      stubs.slice().forEach((s) => { if (!onMid(s.n)) return; const me = root(s.n), r = reach([{ n: s.n }], (n) => inTree.has(n) && root(n) !== me, HALLWAY); if (!r) return; lay(r.nodes); r.nodes.forEach((n) => { const p = root(n), q = root(s.n); if (p !== q) up.set(p, q); }); }); }
    // (a door that nothing else could be joined to, no other door, no road and no way that is there: the steps out of it would end in the grass, so it gets none)
    { const up = new Map(), root = (n) => { while (up.has(n)) n = up.get(n); return n; }, of = new Map(); edges.forEach(([a, b]) => { a = root(a); b = root(b); if (a !== b) up.set(a, b); }); stubs.forEach((s) => { const r = root(s.n); of.set(r, (of.get(r) || 0) + 1); });
      const ends = new Set(); [...inTree].forEach((n) => { if (onRoad.has(n) || (have.length && haveAt(n))) ends.add(root(n)); }); for (let i = stubs.length - 1; i >= 0; i--) { const r = root(stubs[i].n); if (of.get(r) > 1 || ends.has(r)) continue; stubs.splice(i, 1); edges.forEach((e, k) => { if (root(e[0]) === r) edges.delete(k); }); } }
    // the tree as ways: straight on through a crossing, round a bend where nothing else joins
    const P = new Map(), nb = new Map(), link = (a, b) => { if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a).add(b); nb.get(b).add(a); };
    edges.forEach(([a, b]) => { P.set('n' + a, at(a)); P.set('n' + b, at(b)); link('n' + a, 'n' + b); });
    stubs.forEach((s, i) => { const t = s.d, p = at(s.n), h = have.length && haveAt(s.n); if (h && Math.hypot(t.x - p.x, t.z - p.z) <= h.w / 2 + 0.45) return; const c = cor.find((q) => (q.ax === 'x' ? Math.abs(p.z - q.mid) < 0.03 && p.x > q.s0 && p.x < q.s1 : Math.abs(p.x - q.mid) < 0.03 && p.z > q.s0 && p.z < q.s1)); if (c && Math.abs(c.ax === 'x' ? t.z - c.mid : t.x - c.mid) <= c.w / 2 + 0.2 && (nb.has('n' + s.n) || [...edges.values()].some((e) => e.every((n) => { const q = at(n); return c.ax === 'x' ? Math.abs(q.z - c.mid) < 0.03 && q.x > c.s0 - 0.01 && q.x < c.s1 + 0.01 : Math.abs(q.x - c.mid) < 0.03 && q.z > c.s0 - 0.01 && q.z < c.s1 + 0.01; })))) { t.on = c; return; } P.set('d' + i, { x: t.x, z: t.z }); P.set('n' + s.n, p); link('d' + i, 'n' + s.n); });
    // (a door on a corridor needs no way of its own: the corridor is as wide as the gap)
    const ek = (a, b) => (a < b ? a + '|' + b : b + '|' + a), used = new Set(), dir = (a, b) => { const p = P.get(a), q = P.get(b), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return [(q.x - p.x) / l, (q.z - p.z) / l]; };
    const next = (a, b) => { const u = dir(a, b), opts = [...nb.get(b)].filter((c) => c !== a && !used.has(ek(b, c))), st = opts.find((c) => { const v = dir(b, c); return u[0] * v[0] + u[1] * v[1] > 0.99; }); return st || (nb.get(b).size === 2 ? opts[0] : null) || null; };
    const chains = [], walk = (a, b) => { const c = [a, b]; used.add(ek(a, b)); for (let n = next(a, b); n; n = next(c[c.length - 2], c[c.length - 1])) { used.add(ek(c[c.length - 1], n)); c.push(n); } return c; };
    const all = []; nb.forEach((s, a) => s.forEach((b) => { if (a < b) all.push([a, b]); }));
    // the longest straight ones first, so that a trunk is one way
    const deg = (n) => nb.get(n).size, ends = [...nb.keys()].filter((n) => deg(n) === 1).sort((a, b) => (a[0] === 'd' ? 1 : 0) - (b[0] === 'd' ? 1 : 0));
    ends.forEach((a) => { const b = [...nb.get(a)][0]; if (!used.has(ek(a, b))) chains.push(walk(a, b)); });
    all.forEach(([a, b]) => { if (used.has(ek(a, b))) return; const f = walk(a, b), g = []; let p = b, q = a; for (let n = next(p, q); n; n = next(p, q)) { used.add(ek(q, n)); g.push(n); p = q; q = n; } chains.push(g.reverse().concat(f)); });
    // the part of a way that lies in a corridor is the corridor: end to end, as wide as the gap
    const out = [], laid = new Set();
    chains.forEach((c) => {
      let cur = []; const pts = simplify(c.map((n) => P.get(n))), flush = () => { const q = simplify(cur); if (q.length > 1) out.push({ pts: q, w: W }); cur = []; };
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], ax = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z', cc = ax === 'x' ? 'z' : 'x', s = a[ax], e = b[ax], up = e > s, t = cor.filter((q) => q.ax === ax && Math.abs(q.mid - a[cc]) < 0.03 && Math.min(q.s1, Math.max(s, e)) - Math.max(q.s0, Math.min(s, e)) > 0.3).sort((p, q) => (up ? p.s0 - q.s0 : q.s0 - p.s0));
        if (!cur.length) cur.push(a);
        t.forEach((q) => {
          const p0 = {}, p1 = {}; p0[cc] = q.mid; p1[cc] = q.mid; p0[ax] = up ? q.s0 : q.s1; p1[ax] = up ? q.s1 : q.s0;
          const before = up ? s < q.s0 - 0.05 : s > q.s1 + 0.05, after = up ? e > q.s1 + 0.05 : e < q.s0 - 0.05;
          if (before) { cur.push(p0); flush(); } else { if (cur.length > 1) flush(); cur = []; }
          if (!laid.has(q)) { laid.add(q); out.push({ pts: [{ x: R2(ax === 'x' ? q.s0 : q.mid), z: R2(ax === 'x' ? q.mid : q.s0) }, { x: R2(ax === 'x' ? q.s1 : q.mid), z: R2(ax === 'x' ? q.mid : q.s1) }], w: Math.min(6, Math.floor(q.w * 100 + 0.05) / 100), corridor: true }); }
          cur = after ? [p1] : [];
          if (!after) { cur = []; const bb = Object.assign({}, b); if (i < pts.length - 2) cur = [bb]; }
        });
        if (cur.length) cur.push(b);
      }
      flush();
    });
    // what lies on a corridor, or on a way that is there, needs no way of its own: only the parts outside it are laid
    const pads = out.filter((p) => p.corridor).map((p) => ({ a: p.pts[0], b: p.pts[1], w: p.w })).concat(have.filter((h) => h.ax)).map((h) => ({ x0: Math.min(h.a.x, h.b.x) - (h.a.x === h.b.x ? h.w / 2 : 0) - 0.06, x1: Math.max(h.a.x, h.b.x) + (h.a.x === h.b.x ? h.w / 2 : 0) + 0.06, z0: Math.min(h.a.z, h.b.z) - (h.a.x === h.b.x ? 0 : h.w / 2) - 0.06, z1: Math.max(h.a.z, h.b.z) + (h.a.x === h.b.x ? 0 : h.w / 2) + 0.06 }));
    if (pads.length) for (let i = out.length - 1; i >= 0; i--) {
      const p = out[i]; if (p.corridor) continue; const inn = (a, b) => pads.some((q) => [a, b].every((t) => t.x >= q.x0 && t.x <= q.x1 && t.z >= q.z0 && t.z <= q.z1)), pts = p.pts.slice();
      while (pts.length > 1 && inn(pts[0], pts[1])) pts.shift(); while (pts.length > 1 && inn(pts[pts.length - 2], pts[pts.length - 1])) pts.pop();
      if (pts.length < 2) out.splice(i, 1); else p.pts = pts;
    }
    // the walkway along a row of three rooms or more is a way of its own: where it turns off to somewhere else, the next way begins
    // (each can then have its own width)
    for (let i = out.length - 1; i >= 0; i--) {
      const p = out[i]; if (p.corridor || p.pts.length < 3) continue;
      const along = (a, b) => { const x = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), k = x ? 'x' : 'z', c = x ? 'z' : 'x', lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]); return fronts.some((t) => t.ax === k && Math.abs(a[c] - t.at) < 0.4 && Math.min(hi, t.s1) - Math.max(lo, t.s0) > (t.s1 - t.s0) * 0.5); };
      const parts = [[p.pts[0]]]; for (let k = 1; k < p.pts.length; k++) { parts[parts.length - 1].push(p.pts[k]); if (k < p.pts.length - 1 && along(p.pts[k - 1], p.pts[k]) !== along(p.pts[k], p.pts[k + 1])) parts.push([p.pts[k]]); }
      if (parts.length > 1) out.splice.apply(out, [i, 1].concat(parts.map((q) => Object.assign({}, p, { pts: q }))));
    }
    const wide = []; out.forEach((p) => { if (p.corridor || !pas.length) { wide.push(p); return; } wide.push.apply(wide, inPassage(p, pas)); });
    wide.forEach((p) => { p.pts = p.pts.map((q) => ({ x: q.x, z: q.z })); }); // (two ways cut from one share no point)
    // the walkway along a row runs from one end of the row to the other, as a barn's corridor does, and not just from its first door to its last
    fronts.forEach((t) => {
      const k = t.ax, c = k === 'x' ? 'z' : 'x', mine = wide.filter((p) => !p.corridor && !p.passage && p.pts.some((a, i) => { const b = p.pts[i + 1]; return b && Math.abs(a[c] - t.at) < 0.03 && Math.abs(b[c] - t.at) < 0.03 && Math.min(Math.max(a[k], b[k]), t.s1) - Math.max(Math.min(a[k], b[k]), t.s0) > 1; }));
      const len = mine.reduce((n, p) => p.pts.slice(1).reduce((m, b, i) => { const a = p.pts[i]; return Math.abs(a[c] - t.at) < 0.03 && Math.abs(b[c] - t.at) < 0.03 ? m + Math.abs(b[k] - a[k]) : m; }, n), 0); if (len < (t.s1 - t.s0) * 0.4) return;
      [[t.s0, -1], [t.s1, 1]].forEach(([e, dir]) => {
        let best = null; mine.forEach((p) => [[p.pts[0], p.pts[1]], [p.pts[p.pts.length - 1], p.pts[p.pts.length - 2]]].forEach(([q, n]) => { if (Math.abs(q[c] - t.at) < 0.03 && Math.abs(n[c] - t.at) < 0.03 && (q[k] - n[k]) * dir > 0 && (!best || (q[k] - best[k]) * dir > 0)) best = q; }));
        if (!best || (e - best[k]) * dir < 0.05 || Math.abs(e - best[k]) > BARN) return;
        // (up to the wall of a room that stands across its end)
        let to = e; solid.forEach((r) => { if (r[c + '0'] < t.at + 0.25 && r[c + '1'] > t.at - 0.25 && r[k + '1'] > Math.min(best[k], e) + 0.05 && r[k + '0'] < Math.max(best[k], e) - 0.05) to = dir > 0 ? Math.min(to, r[k + '0']) : Math.max(to, r[k + '1']); });
        // (and not beside another way that runs there already with less than 30 cm between them, or on it: the walkway begins where that one ends)
        wide.forEach((p) => { if (p.pts.indexOf(best) < 0) p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], l0 = Math.min(a[k], b[k]), l1 = Math.max(a[k], b[k]); if (Math.abs(a[c] - b[c]) > 0.03 || Math.abs(a[c] - t.at) > (p.w + W) / 2 + 0.3 || l1 < Math.min(best[k], to) + 0.05 || l0 > Math.max(best[k], to) - 0.05) return; to = dir > 0 ? Math.max(best[k], Math.min(to, l0)) : Math.min(best[k], Math.max(to, l1)); }); });
        if ((to - best[k]) * dir > 0.05) best[k] = R2(to);
      });
    });
    unkink(wide, solid, doors); level(wide, solid, doors, o.have || []);
    const thin = squeeze(wide, o.rooms); thin.moved = moved; return thin;
  }
  run.corridors = corridors; run.unkink = unkink;
  return run;
})();
// what is left of a path P where it would run through rooms: the parts outside them, each ending half its width before the wall. Parts under a metre go
const pathParts = (P, w, rooms) => {
  const S = [], h = Math.ceil(w * 10), out = []; let l = null;
  P.forEach((b, i) => { const a = P[i - 1] || b, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 20) || 1; for (let k = 1; k <= n; k++) S.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n, c: k === n }); });
  const R = S.map((q) => rooms.some((f) => q.x > f.x0 + 0.05 && q.x < f.x1 - 0.05 && q.z > f.z0 + 0.05 && q.z < f.z1 - 0.05));
  S.forEach((q, i) => { if (R.slice(Math.max(0, i - h), i + h + 1).some(Boolean)) l = null; else { if (!l) out.push(l = []); l.push(q); } });
  return out.filter((o) => o.length > 20).map((o) => o.filter((q, i) => !i || i === o.length - 1 || q.c).map((q) => ({ x: q.x, z: q.z })));
};
// which door is which after a change: a map from room:k, as the doors were (doorSites), to the site as it is now. A door that was taken out of its room has none
const pathDoorsNow = (old, now) => { const by = (l) => { const m = {}; l.forEach((s) => { (m[s.room] = m[s.room] || []).push(s); }); return m; }, A = by(old), B = by(now), out = new Map(); Object.keys(A).forEach((r) => A[r].forEach((s) => { const L = B[r] || [], t = L.length >= A[r].length ? L[s.k] : L.find((q) => (s.id ? q.id === s.id : q.wall === s.wall && Math.abs(q.offset - s.offset) < 5)); if (t) out.set(r + ':' + s.k, t); })); return out; };
// a point that lies on the straight line between its neighbours is no bend: it goes (within 8 cm)
const farmPlain = (pts) => { const P = pts.slice(); for (let i = P.length - 2; i > 0; i--) { const a = P[i - 1], b = P[i], c = P[i + 1], dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz), t = l ? ((b.x - a.x) * dx + (b.z - a.z) * dz) / l : -1; if (t > 0 && t < l && Math.abs((b.x - a.x) * dz - (b.z - a.z) * dx) / l < 0.08) P.splice(i, 1); } return P; };
// a point where a way turns straight back on itself is a dead end: it goes, and the way takes its corner where it leaves that line (within 8 cm).
// min: how long a dead end has to be to count, in metres
const farmBack = (pts, min) => {
  const P = pts.slice();
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1], ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z, lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
    if (Math.min(lu, lv) < (min || 0.02) || ux * vx + uz * vz >= 0 || Math.abs(ux * vz - uz * vx) / Math.max(lu, lv) >= 0.08) continue;
    P.splice(i, Math.hypot(a.x - c.x, a.z - c.z) < 0.02 && P.length > 3 ? 2 : 1); i = Math.max(0, i - 2);
  }
  return farmPlain(P);
};
// a way as it was drawn, put straight. pts: [{ x, z, hold }] in metres (hold: this end is on a door or on another way), w: its
// width, rooms: rects. A leg that is all but straight (under 1 m off, and under one part in eight) is made straight; a step of less
// than 0.6 m between two legs that run the same way goes; a leg along a wall that lies up to 1 m under the room moves off it.
const farmTidy = (pts0, w, rooms) => {
  const P = pts0.map((p) => ({ x: p.x, z: p.z, hold: !!p.hold, door: !!p.door })), give = (p, by) => !p.hold || (p.door && Math.abs(by) <= w / 2), // (an end at a door may step aside by half the way's width: the door still opens on it)
    ax = (a, b) => (Math.abs(a.z - b.z) < 0.005 ? 'x' : Math.abs(a.x - b.x) < 0.005 ? 'z' : '');
  const line = () => { for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z), c = dx > dz ? 'z' : 'x', off = Math.min(dx, dz); if (off < 0.005 || off >= 1 || off > Math.max(dx, dz) / 8) continue;
    // the point that is not held steps into line; one that already lies on a straight leg across this one may slide along it
    const p = P[i - 2], n = P[i + 1], fa = give(a, a[c] - b[c]) && (!p || ax(p, a) !== (c === 'z' ? 'x' : 'z')), fb = give(b, a[c] - b[c]) && (!n || ax(b, n) !== (c === 'z' ? 'x' : 'z')); if (fb) b[c] = a[c]; else if (fa) a[c] = b[c];
  } };
  line();
  for (let i = P.length - 3; i >= 1; i--) { // the short step between two legs of one direction
    const a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2]; if (!d) continue; const s = ax(a, b), k = s === 'x' ? 'z' : 'x'; if (!s || ax(c, d) !== s || ax(b, c) !== k || Math.abs(c[k] - b[k]) >= 0.6) continue;
    if (give(d, d[k] - a[k]) || i + 2 < P.length - 1) { d[k] = a[k]; P.splice(i, 2); } else if (give(a, d[k] - a[k]) || i - 1 > 0) { a[k] = d[k]; P.splice(i, 2); }
  }
  line();
  for (let i = 1; i < P.length; i++) { // off the rooms it runs along
    const a = P[i - 1], b = P[i], s = ax(a, b), k = s === 'x' ? 'z' : 'x'; if (!s) continue;
    const lo = Math.min(a[s], b[s]), hi = Math.max(a[s], b[s]); let up = 0, dn = 0;
    rooms.forEach((r) => { if (Math.min(hi, r[s + '1']) - Math.max(lo, r[s + '0']) < 0.5) return; const c = a[k], u = r[k + '1'] - (c - w / 2), v = (c + w / 2) - r[k + '0']; if (u <= 0.01 || v <= 0.01) return; if (u <= v && u <= w / 2 + 1) up = Math.max(up, u); else if (v < u && v <= w / 2 + 1) dn = Math.max(dn, v); });
    if ((up > 0) === (dn > 0)) continue; const by = up || -dn; if (Math.abs(by) > 1 + w / 2) continue;
    // (an end on a door in a wall across this leg stays: only a leg that can move does. One on a door in the very wall the leg runs along
    // moves with it: the door then opens on the edge of the way)
    const stays = (p) => p.hold && !(p.door && Math.abs(p[k] - (up ? p[k] + by - w / 2 : p[k] + by + w / 2)) < 0.15);
    if ((i - 1 === 0 && stays(a)) || (i === P.length - 1 && stays(b))) continue; a[k] += by; b[k] += by;
  }
  const out = []; P.forEach((p) => { const l = out[out.length - 1]; if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 0.02) out.push({ x: p.x, z: p.z }); }); return out.length > 1 ? farmPlain(out) : pts0.map((p) => ({ x: p.x, z: p.z }));
};
// after a way is drawn or changed by hand the suggested ones stay where they are, and only what is missing then is worked out
// (farmNet, with the ones that stay as ways that are there). farmKeep gives the ones that stay: not one that lies along a drawn way
// (the part that does is cut off), not one whose places a drawn way joins now. An end left hanging is cut back; an end at the
// corner of the room it runs along does not hang: a barn's corridor goes to the end of the barn.
// old: the suggested ways that were there, drawn: the ways by hand, doors: [{ room, x, z }], roads, rooms. In metres; a way is { pts, w }
const farmKeep = (old, drawn, doors, roads, rooms) => {
  const far = (q, p) => { let d = 1e9; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)); } return d; };
  const dots = (p) => { const o = []; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.5)); for (let k = 0; k <= n; k++) o.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n, ux: (b.x - a.x) / (l || 1), uz: (b.z - a.z) / (l || 1), leg: i }); } return o; };
  const nearRoad = (q) => (roads || []).some((r) => Math.abs(q.z - r.z) < 1 && q.x > r.x0 - 1 && q.x < r.x1 + 1);
  // a dot of p that lies on a drawn way running the same way
  const along = (q) => drawn.some((d) => { for (let i = 1; i < d.pts.length; i++) { const a = d.pts[i - 1], b = d.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; if (Math.abs(q.ux * (b.z - a.z) - q.uz * (b.x - a.x)) / l < 0.2 && far(q, { pts: [a, b] }) <= d.w / 2 + 0.3) return true; } return false; });
  const rest = (p) => { // what is left of it beside the drawn ways
    const D = dots(p), on = D.map(along); let c = 0; for (let i = 1; i < D.length; i++) if (on[i] && on[i - 1]) c += Math.hypot(D[i].x - D[i - 1].x, D[i].z - D[i - 1].z); if (c < 2) return [p];
    const out = []; let cur = []; const put = () => { const q = cur.filter((a, i) => !i || i === cur.length - 1 || cur[i - 1].leg !== a.leg).map((a) => ({ x: a.x, z: a.z })), o = q.filter((a, i) => !i || Math.hypot(a.x - q[i - 1].x, a.z - q[i - 1].z) > 0.02); let l = 0; o.forEach((a, i) => { if (i) l += Math.hypot(a.x - o[i - 1].x, a.z - o[i - 1].z); }); if (l > 1) out.push(Object.assign({}, p, { pts: o })); cur = []; };
    D.forEach((q, i) => { if (!on[i]) { if (!cur.length && i) cur.push(D[i - 1]); cur.push(q); } else if (cur.length) { cur.push(q); put(); } }); put(); return out;
  };
  const touch = (p, o) => dots(p).some((q) => far(q, o) <= (p.w + o.w) / 2 + 0.35), at = (p, d) => far(d, p) <= p.w / 2 + 0.7;
  const joins = (p, list) => [...new Set(doors.filter((d) => at(p, d)).map((d) => 'r' + d.room).concat([p.pts[0], p.pts[p.pts.length - 1]].some(nearRoad) ? ['road'] : [], list.filter((o) => o !== p && touch(p, o))))];
  const meets = (d, t) => (t === 'road' ? d.pts.some(nearRoad) : typeof t === 'string' ? doors.some((e) => 'r' + e.room === t && at(d, e)) : touch(d, t));
  const corner = (e, n, w) => { const k = Math.abs(e.x - n.x) > Math.abs(e.z - n.z) ? 'x' : 'z', c = k === 'x' ? 'z' : 'x'; return (rooms || []).some((r) => (Math.abs(e[k] - r[k + '0']) < 0.15 || Math.abs(e[k] - r[k + '1']) < 0.15) && Math.min(Math.abs(e[c] - r[c + '0']), Math.abs(e[c] - r[c + '1'])) <= w / 2 + 0.5); };
  const holds = (e, n, p, list) => corner(e, n, p.w) || nearRoad(e) || doors.some((d) => Math.hypot(d.x - e.x, d.z - e.z) <= p.w / 2 + 0.7) || list.some((o) => o !== p && far(e, o) <= (o.w + p.w) / 2 + 0.35);
  const long = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - p.pts[i].x, b.z - p.pts[i].z), 0);
  let stay = []; old.forEach((p) => { stay.push.apply(stay, rest(p)); });
  // an end that hangs goes back to the last thing the way comes to
  const back = (p, list) => { let P = p.pts; [0, 1].forEach(() => {
    if (P.length > 1 && !holds(P[0], P[1], p, list)) { const D = dots({ pts: P }), i = D.findIndex((q) => list.some((o) => o !== p && far(q, o) <= 0.3) || doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) <= p.w / 2 + 0.7)); P = i < 0 ? [] : [{ x: D[i].x, z: D[i].z }].concat(P.slice(D[i].leg)); if (P.length > 1 && Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) < 0.02) P = P.slice(1); }
    P = P.slice().reverse(); });
    return P === p.pts || (P.length === p.pts.length && P.every((q, i) => q.x === p.pts[i].x && q.z === p.pts[i].z)) ? p : Object.assign({}, p, { pts: P }); };
  // (a scrap left of a way that went goes too)
  for (let k = -1, was = ''; k !== stay.length || was !== JSON.stringify(stay);) {
    k = stay.length; was = JSON.stringify(stay); { const l = drawn.concat(stay); stay = stay.map((p) => back(p, l)).filter((p) => p.pts.length > 1); } const list = drawn.concat(stay);
    stay = stay.filter((p) => { const T = joins(p, list); if (T.length < 2 || (old.indexOf(p) < 0 && long(p) < 1.5 && !doors.some((d) => at(p, d)))) return false; return !drawn.some((d) => { const o = T.filter((t) => t !== d), n = o.filter((t) => meets(d, t)).length; return n >= 2 && n >= o.length / 2; }); });
  }
  return stay;
};
// no way twice: a suggested one that lies inside another way (one drawn by hand, or one as wide or wider) for nine tenths of it goes, when
// the doors it came to open on that other way as well. ps: the suggested ways, drawn: the ones by hand, doors: [{ x, z }]
const farmOnce = (ps, drawn, doors) => {
  const far = (q, p) => { let d = 1e9; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)); } return d; };
  const dots = (p) => { const o = []; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25)); for (let k = 0; k <= n; k++) o.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }); } return o; };
  const long = (p) => p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - p.pts[i].x, b.z - p.pts[i].z), 0), left = ps.slice(); left.slice().sort((p, q) => p.w - q.w || long(p) - long(q)).forEach((p) => {
    const D = dots(p), mine = doors.filter((d) => far(d, p) <= p.w / 2 + 0.45), o = drawn.concat(left.filter((q) => q !== p && q.w > p.w - 0.02)).find((q) => D.filter((t) => far(t, q) <= q.w / 2 + 0.1).length >= D.length * 0.9 && mine.every((d) => far(d, q) <= q.w / 2 + 0.75)); if (o) left.splice(left.indexOf(p), 1);
  });
  left.moved = ps.moved; return left;
};
// from one door to another (or to a way) with rooms between, or along their fronts: a few steps out of the door, square round
// the rooms, a hand's width off their walls, with as few bends as that takes. a, b: { x, z, nx, nz } (nx, nz: out of the door, none
// for a point on a way). Gives the points between the two; [] when the straight line is good as it is; null when there is no way round
const farmRound = (a, b, w, rooms) => {
  const h = w / 2, out = (p) => (p.nx || p.nz ? { x: p.x + p.nx * (h + 0.2), z: p.z + p.nz * (h + 0.2) } : { x: p.x, z: p.z }), A = out(a), B = out(b);
  const box = (g) => rooms.map((r) => ({ x0: r.x0 - g, x1: r.x1 + g, z0: r.z0 - g, z1: r.z1 + g }));
  const hits = (p, q, R) => R.some((f) => { let t0 = 0, t1 = 1; ['x', 'z'].forEach((k) => { const D = q[k] - p[k]; if (Math.abs(D) < 1e-6) { if (p[k] <= f[k + '0'] || p[k] >= f[k + '1']) t1 = -1; return; } const u = (f[k + '0'] - p[k]) / D, v = (f[k + '1'] - p[k]) / D; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }); return (t1 - t0) * Math.hypot(q.x - p.x, q.z - p.z) > 0.02; });
  // (straight is good when the way leaves both doors forwards and stays off the walls for its whole width)
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, fwd = (p, s) => !(p.nx || p.nz) || (p.nx * ux + p.nz * uz) * s > 0.35;
  if (fwd(a, 1) && fwd(b, -1)) { const cut = (p, s) => (p.nx || p.nz ? Math.min(L / 2, (h + 0.05) / Math.abs(p.nx * ux + p.nz * uz)) : 0), p = { x: a.x + ux * cut(a, 1), z: a.z + uz * cut(a, 1) }, q = { x: b.x - ux * cut(b, 1), z: b.z - uz * cut(b, 1) }; if (!hits(p, q, box(h - 0.12)) && !hits(a, b, box(-0.06))) return []; }
  const near = (m) => { const x0 = Math.min(A.x, B.x) - m, x1 = Math.max(A.x, B.x) + m, z0 = Math.min(A.z, B.z) - m, z1 = Math.max(A.z, B.z) + m; return box(h + 0.2).filter((r) => r.x1 > x0 && r.x0 < x1 && r.z1 > z0 && r.z0 < z1); };
  let R = near(30); if (R.length > 24) R = near(8); const I = R.map((r) => ({ x0: r.x0 + 0.1, x1: r.x1 - 0.1, z0: r.z0 + 0.1, z1: r.z1 - 0.1 }));
  const uniq = (v) => v.sort((p, q) => p - q).filter((c, i, l) => !i || c - l[i - 1] > 0.01), X = uniq([A.x, B.x, (A.x + B.x) / 2].concat(...R.map((r) => [r.x0, r.x1]))), Z = uniq([A.z, B.z, (A.z + B.z) / 2].concat(...R.map((r) => [r.z0, r.z1])));
  const at = (v, c) => { let k = 0; v.forEach((q, i) => { if (Math.abs(q - c) < Math.abs(v[k] - c)) k = i; }); return k; }, nx = X.length, nz = Z.length;
  const free = new Map(), ok = (i, j, d) => { const k = (j * nx + i) * 2 + d; if (!free.has(k)) { const mx = d ? X[i] : (X[i] + X[i + 1]) / 2, mz = d ? (Z[j] + Z[j + 1]) / 2 : Z[j]; free.set(k, !I.some((r) => mx > r.x0 && mx < r.x1 && mz > r.z0 && mz < r.z1)); } return free.get(k); };
  // cheapest way over the lines: its length, and 4 m for a bend. Leaving a door sideways right after the steps out of it is no bend
  const best = new Float64Array(nx * nz * 2).fill(1e9), from = new Int32Array(nx * nz * 2).fill(-1), heap = [], put = (c, k) => { heap.push([c, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const s = at(Z, A.z) * nx + at(X, A.x), e = at(Z, B.z) * nx + at(X, B.x); [0, 1].forEach((d) => { best[s * 2 + d] = 0; put(0, s * 2 + d); }); let end = -1;
  while (heap.length) {
    const [c, k] = pop(); if (c > best[k] + 1e-9) continue; const n = k >> 1, d = k & 1; if (n === e) { end = k; break; } const i = n % nx, j = (n - i) / nx;
    [[i - 1, j, 0, i - 1, j], [i + 1, j, 0, i, j], [i, j - 1, 1, i, j - 1], [i, j + 1, 1, i, j]].forEach(([ni, nj, nd, ei, ej]) => { if (ni < 0 || nj < 0 || ni >= nx || nj >= nz || !ok(ei, ej, nd)) return; const q = (nj * nx + ni) * 2 + nd, cc = c + (nd ? Math.abs(Z[nj] - Z[j]) : Math.abs(X[ni] - X[i])) + (nd === d ? 0 : 4); if (cc < best[q] - 1e-9) { best[q] = cc; from[q] = k; put(cc, q); } });
  }
  if (end < 0) return null; const P = []; for (let k = end; k >= 0; k = from[k]) { const n = k >> 1, i = n % nx; P.unshift({ x: X[i], z: Z[(n - i) / nx] }); }
  const T = [{ x: a.x, z: a.z }].concat(P, [{ x: b.x, z: b.z }]).filter((p, i, l) => !i || Math.hypot(p.x - l[i - 1].x, p.z - l[i - 1].z) > 0.02);
  return T.filter((p, i) => { if (!i || i === T.length - 1) return false; const m = T[i - 1], n = T[i + 1]; return Math.abs((p.x - m.x) * (n.z - p.z) - (p.z - m.z) * (n.x - p.x)) > 1e-6; }); // (doors stand 5 cm off their walls, so two real corners can be 5 cm apart)
};
// a way straight out of its door before it turns: 0.85 m, or to the middle of the gap when the next wall is nearer than that. P: its points from the door on,
// d: { nx, nz } out of the door. Gives the points, with that first one put in when the way does not go straight out as it is (up to 10 degrees aslant is straight)
const farmStub = (P, d, rooms) => {
  if (!d || P.length < 2) return P; const a = P[0], b = P[1], on = (b.x - a.x) * d.nx + (b.z - a.z) * d.nz, by = Math.abs((b.x - a.x) * d.nz - (b.z - a.z) * d.nx), k = d.nx ? 'x' : 'z', c = d.nx ? 'z' : 'x', s = d.nx + d.nz;
  let m = 0.85; rooms.forEach((r) => { if (a[c] <= r[c + '0'] || a[c] >= r[c + '1']) return; const g = s > 0 ? r[k + '0'] - a[k] : a[k] - r[k + '1']; if (g > 0) m = Math.min(m, g / 2); });
  if (on > 0 && by <= 0.05 + on * 0.18 && (on >= m - 0.06 || P.length === 2)) return P;
  return [a, { x: a.x + d.nx * m, z: a.z + d.nz * m }].concat(P.slice(1));
};
// the first of these rooms the line from p to q runs through (g: that much further out than their walls), or -1
const farmCut = (p, q, g, rooms) => rooms.findIndex((f) => { let t0 = 0, t1 = 1; ['x', 'z'].forEach((k) => { const lo = f[k + '0'] - g, hi = f[k + '1'] + g, D = q[k] - p[k]; if (Math.abs(D) < 1e-6) { if (p[k] <= lo || p[k] >= hi) t1 = -1; return; } const u = (lo - p[k]) / D, v = (hi - p[k]) / D; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }); return (t1 - t0) * Math.hypot(q.x - p.x, q.z - p.z) > 0.1; });
// one leg of a way that is drawn. L: from its first point to its last, with the bends it has so far; da, db: { nx, nz } out of the door at either end, or null; w: how wide the way is.
// It goes straight out of the doors, and round the rooms when it would run through one or lie on a wall by its door; a gap that is too narrow for a way of this width
// is taken with less. Gives { pts: the points between the two } or { no: the number of the room it cannot get round }
const farmLeg = (L, da, db, w, rooms) => {
  const h = w / 2, n = L.length - 1, a = L[0], b = L[n], ends = (P) => farmStub(farmStub(P, da, rooms).slice().reverse(), db, rooms).slice().reverse();
  const cut = (p, q, g) => farmCut(p, q, g, rooms);
  const thru = (P) => { for (let i = 1; i < P.length; i++) { const r = cut(P[i - 1], P[i], -0.05); if (r >= 0) return r; } return -1; };
  const wide = (P) => P.slice(1).every((q, i) => (da && !i) || (db && i === P.length - 2) || cut(P[i], q, h - 0.05) < 0);
  const P = ends(L), no = thru(P); if (no < 0 && ((!da && !db) || wide(P))) return { pts: P.slice(1, -1) };
  // (a point close to a wall comes off it first)
  const site = (q, d, v) => {
    if (d) return { x: q.x, z: q.z, nx: d.nx, nz: d.nz }; const g = v / 2 + 0.11, r = rooms.find((f) => q.x > f.x0 - g && q.x < f.x1 + g && q.z > f.z0 - g && q.z < f.z1 + g); if (!r) return { x: q.x, z: q.z, nx: 0, nz: 0 };
    const o = [[r.x0 - q.x, -1, 0], [q.x - r.x1, 1, 0], [r.z0 - q.z, 0, -1], [q.z - r.z1, 0, 1]].sort((s, t) => t[0] - s[0])[0]; return { x: q.x, z: q.z, nx: o[1], nz: o[2] };
  };
  for (const v of [w, 0.9, 0.6]) { if (v > w) continue; const r = farmRound(site(a, da, v), site(b, db, v), v, rooms), Q = r && ends([a].concat(r, [b])); if (Q && thru(Q) < 0) return { pts: Q.slice(1, -1) }; }
  return no < 0 ? { pts: P.slice(1, -1) } : { no: farmWall(site(a, da, 0.6), site(b, db, 0.6), rooms, no) };
};
// the number of the room that is really in the way when there is no way round: the one right in front of a door, or else the one without which
// there would be a way. no: the one to name when it is not one room alone
const farmWall = (a, b, rooms, no) => {
  const front = (d) => { let k = -1, m = 1; if (d.nx || d.nz) rooms.forEach((r, i) => { const v = d.nx ? 'z' : 'x', c = d.nx ? 'x' : 'z', s = d.nx + d.nz; if (d[v] <= r[v + '0'] - 0.3 || d[v] >= r[v + '1'] + 0.3) return; const g = s > 0 ? r[c + '0'] - d[c] : d[c] - r[c + '1']; if (g > -0.02 && g < m) { m = g; k = i; } }); return k; };
  const F = [front(b), front(a)].filter((k) => k >= 0); if (F.length) return F[0];
  const k = rooms.map((r, i) => ({ i: i, d: Math.min(...[a, b].map((p) => Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1)))) })).sort((p, q) => (q.i === no) - (p.i === no) || p.d - q.d).slice(0, 12).find((q) => farmRound(a, b, 0.6, rooms.filter((r, i) => i !== q.i))); return k ? k.i : no;
};
// a way that is there already, and a room that now stands on it (the room grew or was moved, or the way was): its legs through a room go round the
// rooms. Its ends stay where they are, only one that is under a room now comes out by the nearest wall. da, db: { nx, nz } out of the door at either end, or null;
// on: the rooms to look at (all of them when left out). Gives the points, or null when none of its legs runs through one of those
const farmOff = (pts, da, db, w, rooms, on) => {
  const thru = (L, R) => L.slice(1).some((q, i) => farmCut(L[i], q, -0.05, R) >= 0), under = (p) => rooms.find((f) => p.x > f.x0 + 0.05 && p.x < f.x1 - 0.05 && p.z > f.z0 + 0.05 && p.z < f.z1 - 0.05); if (!thru(pts, on || rooms)) return null;
  const n = pts.length - 1, P = pts.map((p) => ({ x: p.x, z: p.z })), g = w / 2 + 0.2;
  [[0, da], [n, db]].forEach(([i, d]) => { const p = P[i], f = !d && under(p); if (!f) return; const o = [{ x: f.x0 - g, z: p.z }, { x: f.x1 + g, z: p.z }, { x: p.x, z: f.z0 - g }, { x: p.x, z: f.z1 + g }].filter((q) => !under(q)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (o) P[i] = o; });
  const L = P.filter((p, i) => !i || i === n || !under(p)), m = L.length - 1, out = [L[0]];
  for (let i = 1; i <= m; i++) { const r = farmCut(L[i - 1], L[i], -0.05, rooms) < 0 ? null : farmLeg([L[i - 1], L[i]], i === 1 ? da : null, i === m ? db : null, w, rooms); out.push.apply(out, ((r && r.pts) || []).concat(L[i])); }
  // (where it would go somewhere and straight back again it turns at once)
  for (let i = 1; i < out.length - 1;) { const a = out[i - 1], b = out[i], c = out[i + 1], ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z, l = Math.hypot(ux, uz) * Math.hypot(vx, vz); if (l < 1e-6 || (ux * vx + uz * vz < 0 && Math.abs(ux * vz - uz * vx) < 0.02 * l)) { out.splice(i, 1); i = Math.max(1, i - 1); } else i++; }
  return farmPlain(out);
};
// an end of a way that stops short of another way's edge, by a metre at most, runs on to it (not through a room). others: the other ways
const farmReach = (pts, others, rooms) => {
  const P = pts.map((p) => Object.assign({}, p)); if (P.length < 2) return P;
  [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]].forEach(([e, n]) => {
    if (e.hold || others.some((q) => q.pts.slice(1).some((b, i) => { const a = q.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((e.x - a.x) * dx + (e.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - e.x, a.z + dz * t - e.z) < 0.3; }))) return; // (it is on one already)
    let best = null; const l = Math.hypot(e.x - n.x, e.z - n.z) || 1, ux = (e.x - n.x) / l, uz = (e.z - n.z) / l;
    others.forEach((q) => { for (let i = 1; i < q.pts.length; i++) {
      const a = q.pts[i - 1], b = q.pts[i], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, X = ux * dz / L - uz * dx / L; if (Math.abs(X) < 0.5) continue; // (all but along it: no crossing)
      const t = ((a.x - e.x) * dz - (a.z - e.z) * dx) / L / X, at = { x: e.x + ux * t, z: e.z + uz * t }, on = ((at.x - a.x) * dx + (at.z - a.z) * dz) / L; if (on < -q.w / 2 || on > L + q.w / 2) continue;
      const gap = t - q.w / 2 / Math.abs(X); if (gap > 0.01 && gap <= 1 && (!best || t < best.t) && !(rooms || []).some((r) => [0.25, 0.5, 0.75].some((k) => { const x = e.x + ux * gap * k, z = e.z + uz * gap * k; return x > r.x0 + 0.05 && x < r.x1 - 0.05 && z > r.z0 + 0.05 && z < r.z1 - 0.05; }))) best = { t: t, at: at }; } });
    if (best) { e.x = best.at.x; e.z = best.at.z; }
  });
  return P;
};
