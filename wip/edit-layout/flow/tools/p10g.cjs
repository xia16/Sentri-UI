const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ed.js', [
  [`  // a stall dropped on a wall that has stalls joins their row, at the end nearer the pointer; the stalls there stay put`,
   `  // a stall dropped on a wall that has stalls joins their row, at the end nearer the pointer; the stalls there stay put,
  // or, where the row has no room at either end, slide over to make it (shown while the stall is held)`],
  [`    let dir = a >= c ? 1 : -1, pos = posFor(c + dir * FL_SW / 2);
    if (pos == null) { dir = -dir; pos = posFor(c + dir * FL_SW / 2); }
    if (pos == null) return full;
    const res = this.flEdPlace(ed, Object.assign({}, b, { n: n + 1, pos: pos }), j); if (!res.parts) return { err: res.err || '' };
    const m = c + dir * (n + 1) * FL_SW / 2, ac = side ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
    return { parts: res.parts, w: res.w, l: res.l, dir: dir, j: j, side: side, x: side ? ac : m, z: side ? m : ac };`,
   `    let dir = a >= c ? 1 : -1, pos = posFor(c + dir * FL_SW / 2);
    if (pos == null) { const p2 = posFor(c - dir * FL_SW / 2); if (p2 != null) { dir = -dir; pos = p2; } }
    if (pos == null) pos = avail <= 0 ? 50 : Math.max(0, Math.min(100, Math.round((flip * (c + dir * FL_SW / 2) / avail + 0.5) * 1000) / 10));
    const nb = Object.assign({}, b, { n: n + 1, pos: pos }), res = this.flEdPlace(ed, nb, j); if (!res.parts) return { err: res.err || '' };
    const r2 = this.flEdBankRect(nb, res.w, res.l), lo = side ? r2.z0 : r2.x0, hi = side ? r2.z1 : r2.x1, m = dir > 0 ? hi - FL_SW / 2 : lo + FL_SW / 2, ac = side ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
    // while held, the row as it will stand beside the new stall
    const oc = dir > 0 ? (lo + hi - FL_SW) / 2 : (lo + FL_SW + hi) / 2, an = along - n * FL_SW - 12, dpos = an <= 0 ? 50 : Math.max(0, Math.min(100, Math.round((flip * oc / an + 0.5) * 1000) / 10));
    const show = ed.parts.map((p, k) => (k === j ? Object.assign({}, p, { pos: dpos }) : p));
    return { parts: res.parts, w: res.w, l: res.l, dir: dir, j: j, side: side, x: side ? ac : m, z: side ? m : ac, show: show };`],
  [`    else if (snap && jn) { d.parts = ed.parts.slice(); d.cparts = jn.parts; d.w = jn.w; d.l = jn.l; d.join = jn; }`,
   `    else if (snap && jn) { d.parts = jn.show; d.cparts = jn.parts; d.w = jn.w; d.l = jn.l; d.join = jn; }`],
  // why a part can't go there stays said while the pointer stays on that spot
  [`    const key = snap ? JSON.stringify([snap, jn && jn.dir, jn && jn.err]) : '';
    if (key === d.key) return;`,
   `    const key = snap ? JSON.stringify([snap, jn && jn.dir, jn && jn.err]) : '';
    if (key === d.key) { d.why = d.keyWhy || d.why; return; }`],
  [`    this.flEdSpotsHot(snap);
    this.flEdBuild(); this.flEdBump();
  },`,
   `    d.keyWhy = d.why;
    this.flEdSpotsHot(snap);
    this.flEdBuild(); this.flEdBump();
  },`]
]);
console.log('ok');
