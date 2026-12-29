const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [
  // a new bank is one stall; you add more one at a time
  [`    if (idx != null && idx >= 0 && ed.parts[idx] && ed.parts[idx].n) return ed.parts[idx].n;
    const len = (wall === 'left' || wall === 'right' || wall === 'middle') ? ed.l : ed.w;
    return Math.max(1, Math.min(6, Math.floor((len - 12) / FL_SW)));
  },`,
   `    if (idx != null && idx >= 0 && ed.parts[idx] && ed.parts[idx].n) return ed.parts[idx].n;
    return 1; // stalls go in one at a time: drop another on the same wall, or + on the row, for more
  },
  // a stall dropped on a wall that has stalls joins their row, at the end nearer the pointer; the stalls there stay put
  flEdJoin(ed, snap, pt) {
    const j = ed.parts.findIndex((p) => p.kind === 'stalls' && p.at === snap.at); if (j < 0) return null;
    const b = ed.parts[j], n = b.n || 1, side = b.at === 'left' || b.at === 'right' || b.at === 'middle', along = side ? ed.l : ed.w, full = { err: 'The pen is not long enough for more stalls' };
    if ((n + 1) * FL_SW + 12 > along) return full;
    const r = this.flEdBankRect(b, ed.w, ed.l), c = side ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, a = pt ? (side ? pt.z : pt.x) : c;
    const flip = (b.at === 'middle' || b.at === 'left' || b.at === 'front') ? -1 : 1, avail = along - (n + 1) * FL_SW - 12;
    const posFor = (cc) => { if (avail <= 0) return 50; const p = (flip * cc / avail + 0.5) * 100; return p < -0.01 || p > 100.01 ? null : Math.max(0, Math.min(100, Math.round(p * 10) / 10)); };
    let dir = a >= c ? 1 : -1, pos = posFor(c + dir * FL_SW / 2);
    if (pos == null) { dir = -dir; pos = posFor(c + dir * FL_SW / 2); }
    if (pos == null) return full;
    const res = this.flEdPlace(ed, Object.assign({}, b, { n: n + 1, pos: pos }), j); if (!res.parts) return { err: res.err || '' };
    const m = c + dir * (n + 1) * FL_SW / 2, ac = side ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
    return { parts: res.parts, w: res.w, l: res.l, dir: dir, x: side ? ac : m, z: side ? m : ac };
  },`],
  [`    d.why = snap && snap.full ? snap.full : ''; if (snap && snap.full) snap = null;
    const key = snap ? JSON.stringify(snap) : '';
    if (key === d.key) return;
    d.key = key; d.snap = snap;
    if (snap) {`,
   `    d.why = snap && snap.full ? snap.full : ''; if (snap && snap.full) snap = null;
    const jn = snap && d.kind === 'stalls' && !(d.idx >= 0) ? this.flEdJoin(ed, snap, pt) : null;
    const key = snap ? JSON.stringify([snap, jn && jn.dir, jn && jn.err]) : '';
    if (key === d.key) return;
    d.key = key; d.snap = snap; d.join = null; d.cparts = null;
    if (snap && jn && jn.err) { d.why = jn.err; d.snap = null; snap = null; d.parts = null; d.w = 0; d.l = 0; }
    else if (snap && jn) { d.parts = ed.parts.slice(); d.cparts = jn.parts; d.w = jn.w; d.l = jn.l; d.join = jn; }
    else if (snap) {`],
  [`    this.flEdCommit(d.parts, d.w || ed.w, d.l || ed.l, d.from === 'move' ? this.flEdIndexAfter(d) : null);
  },`,
   `    this.flEdCommit(d.cparts || d.parts, d.w || ed.w, d.l || ed.l, d.from === 'move' ? this.flEdIndexAfter(d) : null);
  },`]
]);
edit('flow.drag3d.js', [
  // the held model is built in an empty pen of the same kind: always one part, wherever the pen's own parts stand
  [`    let parts = ed.parts, w = ed.w, l = ed.l, i = d.idx, at = d.idx >= 0 && ed.parts[d.idx] ? ed.parts[d.idx].at : null;
    try {
      if (!(d.idx >= 0)) {
        const boxes = this.flEdBoxes(ed, -1), ms = E.spots ? E.spots.children : []; let snap = null;
        for (let k = 0; k < ms.length && !snap; k++) { const s = this.flEdSnap(d.kind, ms[k].position.x * 100, ms[k].position.z * 100, ed, -1, boxes); if (s && !s.full) snap = s; }
        if (!snap) return;
        const part = Object.assign({ kind: d.kind }, this.flEdDefaults(ed, d.kind), snap);
        if (d.kind === 'stalls' && snap.n == null) part.n = this.flEdBankN(ed, snap.at, -1);
        const res = this.flEdPlace(ed, part, -1); if (!res.parts) return;
        parts = res.parts; w = res.w; l = res.l; at = snap.at; i = -1;
        for (let k = parts.length - 1; k >= 0; k--) if (parts[k].kind === d.kind) { i = k; break; }
      }`,
   `    let parts = ed.parts, w = ed.w, l = ed.l, i = d.idx, at = d.idx >= 0 && ed.parts[d.idx] ? ed.parts[d.idx].at : null;
    try {
      if (!(d.idx >= 0)) {
        const e0 = Object.assign({}, ed, { parts: [] }), ms = E.spots ? E.spots.children : []; let res = null;
        for (let k = 0; k < ms.length && !res; k++) {
          const s = this.flEdSnap(d.kind, ms[k].position.x * 100, ms[k].position.z * 100, e0, -1, []); if (!s || s.full) continue;
          const part = Object.assign({ kind: d.kind }, this.flEdDefaults(ed, d.kind), s);
          if (d.kind === 'stalls' && s.n == null) part.n = this.flEdBankN(e0, s.at, -1);
          const r = this.flEdPlace(e0, part, -1); if (r.parts) { res = r; at = s.at; }
        }
        if (!res) return;
        parts = res.parts; w = res.w; l = res.l; i = -1;
        for (let k = parts.length - 1; k >= 0; k--) if (parts[k].kind === d.kind) { i = k; break; }
      }`],
  // joining a row: the held stall goes to the gap at the row's end
  [`    if (d.snap && d.parts && E.b) {
      let i`,
   `    if (d.snap && d.join) { d.gh3 = { x: d.join.x / 100, z: d.join.z / 100, y: 0.06, r: turn ? this.flEdWallRy(d.snap.at) - r0 : 0, snap: true, i: -1 }; return; }
    if (d.snap && d.parts && E.b) {
      let i`]
]);
console.log('ok');
