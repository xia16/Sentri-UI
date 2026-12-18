module.exports = [
[`const GAP = 30; // between two runs of one lane`,
`const GAP = 30; // between two runs of one lane
const WALK = 40; // a run that starts this far from the one before it starts a new segment of the lane: a walkway, not a join
const EMPTY_DEPTH = 240; // how deep an empty lane or row stands, cm
const EMPTY_LEN = 1800; // how long an empty lane stands, cm
const INLINE_GAP = 120; // the walkway between a lane and the lane that carries on straight after it
const INLINE_EMPTY = 600; // how long an empty lane stands when it carries on after another
const CONT_LEN = 360; // room kept for the next segment of a lane that was told to carry on
const MIRROR = 'mirror-pairs';`],
[`    const runs = l.runs.map((u, kk) => {
      const t = tyOf(u);
      dm = Math.max(dm, t.l);
      const ws = [], offs = [], off = c;`,
`    const runs = l.runs.map((u, kk) => {
      const t = tyOf(u);
      dm = Math.max(dm, t.l);
      const gb = kk > 0 ? (num(u.gap) ? Math.max(0, u.gap) : GAP) : 0;
      c += gb;
      const ws = [], offs = [], off = c;`],
[`      const o = { k: kk, type: u.type, w: t.w, d: t.l, h: heightOf(t.uses[0]), n: u.n, off: off, i0: nn, ws: ws, offs: offs, span: c - off };
      if (kk < l.runs.length - 1) c += GAP;
      nn += u.n;
      return o;
    });
    return { dm: dm, len: c, nn: nn, runs: runs };
  };
  const dims = lanesIn.map((l, i) => runsOf(l, hits[i]));`,
`      const o = { k: kk, type: u.type, w: t.w, d: t.l, h: heightOf(t.uses[0]), n: u.n, off: off, i0: nn, ws: ws, offs: offs, span: c - off, gap: gb, walk: gb >= WALK, pattern: u.pattern };
      nn += u.n;
      return o;
    });
    const R = { dm: dm, len: c, nn: nn, runs: runs, empty: false, cont: null };
    if (!runs.length) { R.empty = true; R.dm = EMPTY_DEPTH; R.len = l.inline ? INLINE_EMPTY : EMPTY_LEN; }
    else if (l.cont) { const cg = num(l.cont.gap) ? l.cont.gap : INLINE_GAP; R.cont = { at: c, gap: cg }; R.len = c + cg + CONT_LEN; }
    return R;
  };
  const dims = lanesIn.map((l, i) => runsOf(l, hits[i]));
  // a lane may carry on straight after another (inline): it stands in the same column, past the walkway
  const idxByName = {};
  names.forEach((nm, i) => { idxByName[nm] = i; });
  const hostOf = lanesIn.map((l, i) => { const h = l && l.inline ? idxByName[l.inline.of] : undefined; return h != null && h !== i && h < n ? h : -1; });
  const rootOf = hostOf.map((h, i) => { let k = i, g = 0; while (hostOf[k] >= 0 && g++ < 8) k = hostOf[k]; return hostOf[k] >= 0 ? i : k; });
  const voffs = new Array(n).fill(null);
  const resolveV = (i, depth) => {
    if (voffs[i] != null) return voffs[i];
    const h = rootOf[i] === i ? -1 : hostOf[i];
    if (h < 0 || depth > 8) { voffs[i] = 0; return 0; }
    const g = num(lanesIn[i].inline.gap) ? Math.max(0, lanesIn[i].inline.gap) : INLINE_GAP;
    voffs[i] = resolveV(h, depth + 1) + dims[h].len + g;
    return voffs[i];
  };
  lanesIn.forEach((_, i) => resolveV(i, 0));
  const colDm = {};
  dims.forEach((d, i) => { if (rootOf[i] === i) colDm[i] = Math.max(colDm[i] || 0, d.dm); });
  dims.forEach((d, i) => { const r0 = rootOf[i]; colDm[r0] = Math.max(colDm[r0] || 0, d.dm); });
  const leaders = dims.map((_, i) => i).filter((i) => rootOf[i] === i);
  const standAt = (rev, shift) => {
    const order = leaders.slice();
    if (rev) order.reverse();
    const lanes = new Array(n);
    let cx = al.wall + shift;
    order.forEach((i, k) => { const d = dims[i]; lanes[i] = { i: i, name: names[i], gap: i > 0 ? gapOf(room, al, i) : null, x0: cx, x1: cx + colDm[i], runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: i, inline: false, empty: d.empty, cont: d.cont }; cx += colDm[i] + (k < order.length - 1 ? gapOf(room, al, Math.max(i, order[k + 1])) : al.wall); });
    dims.forEach((d, i) => { if (rootOf[i] !== i) { const h0 = lanes[rootOf[i]]; lanes[i] = { i: i, name: names[i], gap: null, x0: h0.x0, x1: h0.x1, runs: d.runs, len: d.len, n: d.nn, voff: voffs[i], root: rootOf[i], inline: true, empty: d.empty, cont: d.cont }; } });
    return { lanes: lanes, W: n ? cx : 900 };
  };
  const wl = standAt(room.aLeft === false, 0).W;`],
[`  const edims = endsIn.map((e, k) => {
    const R = runsOf(e);
    return { k: k, at: e.at === 'door' ? 'door' : 'far', runs: R.runs, len: R.len, depth: R.dm, n: R.nn };
  });
  const maxLen = Math.max(0, ...dims.map((d) => d.len));`,
`  const edims = endsIn.map((e, k) => {
    const R = runsOf(e);
    return { k: k, at: e.at === 'door' ? 'door' : 'far', runs: R.runs, len: R.empty ? Math.max(400, wl - 2 * al.wall) : R.len, depth: R.dm, n: R.nn, empty: R.empty };
  });
  const maxLen = Math.max(0, ...dims.map((d, i) => voffs[i] + d.len));`],
[`  const standAt = (rev, shift) => {
    const order = dims.map((_, i) => i);
    if (rev) order.reverse();
    const lanes = new Array(n);
    let cx = al.wall + shift;
    order.forEach((i, k) => { const d = dims[i]; lanes[i] = { i: i, name: names[i], gap: i > 0 ? gapOf(room, al, i) : null, x0: cx, x1: cx + d.dm, runs: d.runs, len: d.len, n: d.nn }; cx += d.dm + (k < n - 1 ? gapOf(room, al, Math.max(i, order[k + 1])) : al.wall); });
    return { lanes: lanes, W: n ? cx : 900 };
  };
  const wl = standAt(room.aLeft === false, 0).W;
`, ``],
[`  let L = n || edims.length ? Math.max(vEnd + BACK, 600) : 2400;`,
`  let L = n || edims.length ? Math.max(vEnd + BACK, 600) : 2400;
  // a room made empty keeps its first length however few pens stand in it; it still grows when the pens need more
  if (room.base && num(room.base.l)) L = Math.max(L, room.base.l);
  if (room.base && num(room.base.w)) W = Math.max(W, room.base.w);`],
[`const ends = edims.map((e) => ({ i: n + e.k, k: e.k, name: names[n + e.k], at: e.at, v0: e.v0, depth: e.depth, len: e.len, n: e.n, runs: e.runs, u0: (dW - e.len) / 2 }));`,
`const ends = edims.map((e) => ({ i: n + e.k, k: e.k, name: names[n + e.k], at: e.at, v0: e.v0, depth: e.depth, len: e.len, n: e.n, runs: e.runs, empty: e.empty, u0: (dW - e.len) / 2 }));`],
[`g.lanes.forEach((ln) => { if (p.u + s / 2 > ln.x0 && p.u - s / 2 < ln.x1) (out[ln.i] = out[ln.i] || []).push([pv - s / 2 - g.v0, pv + s / 2 - g.v0]); });`,
`g.lanes.forEach((ln) => { if (p.u + s / 2 > ln.x0 && p.u - s / 2 < ln.x1) (out[ln.i] = out[ln.i] || []).push([pv - s / 2 - g.v0 - (ln.voff || 0), pv + s / 2 - g.v0 - (ln.voff || 0)]); });`],
// derive
[`    const byX = gm.lanes.slice().sort((a, b) => a.x0 - b.x0);
    const along = gm.vflip ? -1 : 1;
    gm.lanes.forEach((ln) => {
      const L = r.lanes[ln.i] || {}, k = byX.indexOf(ln), left = k > 0 ? ln.x0 - byX[k - 1].x1 : ln.x0, right = k < byX.length - 1 ? byX[k + 1].x0 - ln.x1 : gm.dW - ln.x1;`,
`    const byX = gm.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0);
    const along = gm.vflip ? -1 : 1;
    gm.lanes.forEach((ln) => {
      const L = r.lanes[ln.i] || {}, k = byX.indexOf(ln.inline ? gm.lanes[ln.root] : ln), left = k > 0 ? ln.x0 - byX[k - 1].x1 : ln.x0, right = k < byX.length - 1 ? byX[k + 1].x0 - ln.x1 : gm.dW - ln.x1;`],
[`v: vf(gm.v0 + ru.off + off + w / 2), su: ru.d - 14, sv: w - Math.min(10, w * 0.16), w: w, front: [pf, 0], along: [0, along], mirror: L.pattern === 'mirror-pairs' && jj % 2 === 1,`,
`v: vf(gm.v0 + (ln.voff || 0) + ru.off + off + w / 2), su: ru.d - 14, sv: w - Math.min(10, w * 0.16), w: w, front: [pf, 0], along: [0, along], mirror: ru.pattern ? ru.pattern === MIRROR && j % 2 === 1 : L.pattern === MIRROR && jj % 2 === 1,`],
[`front: [0, ov.flip ? -fv : fv], along: [gm.rev ? -1 : 1, 0], mirror: E.pattern === 'mirror-pairs' && jj % 2 === 1,`,
`front: [0, ov.flip ? -fv : fv], along: [gm.rev ? -1 : 1, 0], mirror: ru.pattern ? ru.pattern === MIRROR && j % 2 === 1 : E.pattern === MIRROR && jj % 2 === 1,`],
];
