const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, b); };
r(`    if (n === c.n) return;
    c.n = n;`, `    if (n === c.n) return;
    const prev = c.n; c.n = n;`);
r(`if (res.problems.length) { c.n = n - 1; this.flMsg(res.problems[0]); }`, `if (res.problems.length) { c.n = prev; this.flMsg(res.problems[0].replace(/:.*$/, '')); }`);
r(`      const hand = true, wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g);`,
`      const hand = !this.E.roomOpen(r), wallW = (r.outline && r.outline.length) ? Math.max.apply(0, r.outline.map((p) => p[0])) : g.W, wallL = this.flWall(g);
      // an open room: a spot past its walls is offered only where the room can grow to take it (tried on a copy of the document)
      const ok = (op) => { if (hand) return true; const key = this.dv + ':' + r.id; if (!this.flGrowOk || this.flGrowOk.key !== key) this.flGrowOk = { key: key, m: {}, why: '' }; const c = this.flGrowOk, k = JSON.stringify(op); if (c.m[k] == null) { const p = this.E.applyOps(this.M(), [Object.assign({ room: r.id }, op)]).problems[0] || ''; c.m[k] = p; if (p && !c.why) c.why = p.replace(/:.*$/, ''); } return !c.m[k]; };`);
r(`        if (!taken(i, 'right') && L.u1 + 360 <= wallW) take(`, `        if (!taken(i, 'right') && (hand ? L.u1 + 360 <= wallW : ok({ op: 'place_lane', beside: ln.name, side: 'right' }))) take(`);
r(`        if (!taken(i, 'left') && L.u0 > 400) take(`, `        if (!taken(i, 'left') && (hand ? L.u0 > 400 : ok({ op: 'place_lane', beside: ln.name, side: 'left' }))) take(`);
r(`        if (L.end + 500 > wallL + (hand ? 0 : 600)) return;
        take([L.u0, L.u1, L.end + 120, Math.min(L.end + 520, wallL + (hand ? 0 : 400))],`, `        if (hand ? L.end + 500 > wallL : !ok({ op: 'place_lane', inline: ln.name })) return;
        take([L.u0, L.u1, L.end + 120, hand ? Math.min(L.end + 520, wallL) : L.end + 520],`);
r(`      if (!g.ends.length && wallL - maxEnd > 450) {`, `      if (!g.ends.length && (hand ? wallL - maxEnd > 450 : ok({ op: 'place_lane', end: 'far' }))) {`);
r(`        if (v0 + 260 <= wallL + (hand ? 0 : 400)) take(`, `        if (!hand || v0 + 260 <= wallL) take(`);
r(`No room for another lane</span>' + (this.flCanWider(r) ?`, `No room for another lane</span>' + (!hand ? '<span style="font-size:13px; color:' + mut + '; padding-right:10px">' + esc((this.flGrowOk && this.flGrowOk.why) || 'The room next to it is in the way') + '</span>' : this.flCanWider(r) ?`);
fs.writeFileSync(f, s); console.log('ok');
