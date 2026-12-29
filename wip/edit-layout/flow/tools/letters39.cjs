// letters39.cjs: how the letters of the lanes of the open room stand now, for walks and for the count over many states.
// The rule: every lane shows its letter; the letters of the lanes that start at one line stand in one row, each before or on its own lane, never on a pen of another lane, never under a
// dot; when marks need the place the whole row moves. tight: how far the outer letters have to step out because the lanes lie closer than letters. Returns { n, miss: [names], row: [names out of the row], far: [names off their own lane], on: ['D on F5'], dot: [names], at: {...} }
module.exports = (U) => U.peek(() => {
  const f = window.__flow, r = f.flRoom(), rm = f.flRm(), g = f.flGeom(), bb = f.flEl.getBoundingClientRect(), S = (u, v) => f.flScr(rm, u, v), rows = f.flRows(g), out = { n: 0, miss: [], row: [], far: [], on: [], dot: [], at: {} };
  const L = [...f.labels.values()].filter((x) => x.kind === 'lane' && x.roomId === r.id && x.text && x.text.length < 4), shown = (x) => x.el && x.el.isConnected && x.el.style.display !== 'none', rect = (x) => { const b = x.el.getBoundingClientRect(); return { l: b.left - bb.left, r: b.right - bb.left, t: b.top - bb.top, b: b.bottom - bb.top, x: b.left - bb.left + b.width / 2, y: b.top - bb.top + b.height / 2 }; };
  const o = S(0, 0), p = S(0, 100), n = Math.hypot(p.x - o.x, p.y - o.y) || 1, ax = [(p.x - o.x) / n, (p.y - o.y) / n], dots = [...f.flEl.querySelectorAll('[data-pull],[data-gap]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - bb.left + b.width / 2, y: b.top - bb.top + b.height / 2 }; });
  const poly = (l) => f.flBand(rm, g, l, l.s, l.end, 0), inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
  const pens = rows.map((ln, i) => (ln.empty ? null : { i: i, P: poly(f.flLane(g, i)) })).filter(Boolean), pans = [...document.querySelectorAll('[data-flow] [data-panel]')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0), vis = (q) => q.x > 24 && q.y > 90 && q.x < bb.width - 24 && q.y < bb.height - 24 && !pans.some((b) => q.x > b.left - bb.left - 30 && q.x < b.right - bb.left + 30 && q.y > b.top - bb.top - 30 && q.y < b.bottom - bb.top + 30), row = [];
  // (tight: the lanes lie closer together on the screen than their letters are high or wide. The letters step apart along the row then, as little as it takes, and lie partly over the lane beside it)
  const own = L.filter((x) => { const n = g.lanes[x.lane]; return n && !n.inline && shown(x); }).map((x) => { const l = f.flLane(g, x.lane), a = S(l.um, l.s), q = rect(x); return { a: a, w: q.r - q.l, h: q.b - q.t }; }), slack = own.length < 2 ? 0 : (() => { const a = own[0], z = own[own.length - 1], m = Math.hypot(z.a.x - a.a.x, z.a.y - a.a.y) || 1, dx = Math.abs(z.a.x - a.a.x) / m, dy = Math.abs(z.a.y - a.a.y) / m; return Math.max(0, (Math.min(dx > 0.05 ? a.w / dx : 1e9, dy > 0.05 ? a.h / dy : 1e9) * (own.length - 1) - m) / 2); })(); out.tight = Math.round(slack);
  L.forEach((x) => {
    const ln = g.lanes[x.lane] || null, l = f.flLane(g, x.lane); if (!l) return; const q = shown(x) ? rect(x) : null; out.n++;
    const a = l.row ? S(...f.flUV(g, l, l.um, l.s)) : S(l.um, l.s), b = l.row ? S(...f.flUV(g, l, l.um, l.end)) : S(l.um, Math.max(l.end, l.s + 100));
    if (!q) { if (vis(a)) out.miss.push(x.text); return; } out.at[x.text] = [Math.round(q.x), Math.round(q.y)];
    const w = l.row ? 1e9 : Math.hypot(S(l.u1, l.s).x - S(l.u0, l.s).x, S(l.u1, l.s).y - S(l.u0, l.s).y) / 2;
    // how far it is off the middle line of its own lane, and before (-) or behind (+) the first pen of it
    const m = Math.hypot(b.x - a.x, b.y - a.y) || 1, d = [(b.x - a.x) / m, (b.y - a.y) / m], off = Math.abs((q.x - a.x) * -d[1] + (q.y - a.y) * d[0]), along = (q.x - a.x) * d[0] + (q.y - a.y) * d[1];
    if (!l.row && !ln.inline && off > Math.max(30, w + 12, slack + 16)) out.far.push(x.text + ' ' + Math.round(off));
    if (ln && !ln.inline && !(ln.voff > 0)) row.push({ t: x.text, k: along, off: off });
    pens.forEach((z) => { if (z.i === x.lane) return; let c = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (inP(z.P, q.l + 4 + (q.r - q.l - 8) * i / 4, q.t + 4 + (q.b - q.t - 8) * j / 4)) c++; if (c >= 7 && (f.flLane(g, z.i).row || l.row || slack < 4)) out.on.push(x.text + ' on ' + rows[z.i].name); });
    if (dots.some((c) => c.x > q.l - 6 && c.x < q.r + 6 && c.y > q.t - 6 && c.y < q.b + 6)) out.dot.push(x.text);
  });
  // (one row: as far along their lanes as each other. A letter that gave way to the one beside it stands a little off: the way across and along are not at right angles on the screen)
  if (row.length > 1) { const ks = row.map((q) => q.k).sort((a, b) => a - b), mid = ks[ks.length >> 1]; row.forEach((q) => { if (Math.abs(q.k - mid) > 16) out.row.push(q.t + ' ' + Math.round(q.k - mid)); }); }
  return out;
});
module.exports.bad = (q) => q.miss.length + q.row.length + q.far.length + q.on.length + q.dot.length;
module.exports.say = (q) => ['miss', 'row', 'far', 'on', 'dot'].filter((k) => q[k].length).map((k) => k + ': ' + q[k].join(', ')).join(' | ');
