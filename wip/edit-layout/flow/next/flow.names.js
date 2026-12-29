// flow.names.js: the names of the rooms on the farm (Edit layout, the whole farm or a zone in view). A name lies in its room. A room
// that is smaller than its name carries it beside it, on free ground, with a short line to it, the way a map names a small island. A
// long name takes two lines. In a row of rooms that share a name the first says it whole and the others say it short (Farrowing 1,
// Far 2, Far 3) when whole ones do not fit. Nothing is cut off, no name lies on another, and none hides its room if it can stand elsewhere.
//
// nameLayout(rooms, o): works out where. Pure, in pixels of the board.
//   rooms: [{ id, x, y: the middle of the room, poly: [{ x, y }]: its outline on the screen, forms: { whole: [w, h], two: [w, h], tag: [w, h], mini: [w, h] } (two,
//     tag and mini, Farrowing 2 as Far 2, only where there is one), free: a point on its floor with no pens on it, when its middle has pens, row: '' | the name it shares with others, pin: it is picked, was: { f, p } where it was last time, low: it is not in the zone one is in }]
//   o: { W, H, taken: rects nothing may lie on, ways: [{ a, b, w }] paths in pixels, hold: the view is moving, so a name stays in its place or goes }
//   gives { id: { f, p, x, y (the middle of the name), line: null | [x0, y0, x1, y1] } }; a room that is not in it has no name on the screen
const namesLaid = (rooms, o) => {
  const G = 3, W = o.W, H = o.H, out = {}, put = [];
  const rect = (x, y, f) => ({ l: x - f[0] / 2, r: x + f[0] / 2, t: y - f[1] / 2, b: y + f[1] / 2 });
  const hit = (a, b, g) => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g;
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
  const cut = (P, k, v) => { const c = k === 'x' ? 'y' : 'x', q = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[k] > v) !== (b[k] > v)) q.push(a[c] + (b[c] - a[c]) * (v - a[k]) / (b[k] - a[k])); }); return q.length ? [Math.min(...q), Math.max(...q)] : null; };
  const R = rooms.map((r, i) => { const xs = r.poly.map((p) => p.x), ys = r.poly.map((p) => p.y); return Object.assign({ i: i, bb: { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) } }, r); });
  R.forEach((r) => { const w = r.bb.r - r.bb.l, h = r.bb.b - r.bb.t; r.big = w * h; });
  const taken = o.taken || [], ways = o.ways || [];
  // how much of a name lies on other rooms, and how much of its own room it hides
  const over = (r, q) => { let on = 0, m = 0; const near = R.filter((b) => b !== r && hit(q, b.bb, 0)); if (!near.length) return 0; for (let x = q.l + 3; x < q.r; x += 9) for (let y = q.t + 3; y < q.b; y += 7) { m++; if (near.some((b) => inside(b.poly, x, y))) on++; } return m ? on / m : 0; };
  const hides = (r, q) => { let on = 0, m = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = r.bb.l + (i + 0.5) * (r.bb.r - r.bb.l) / 6, y = r.bb.t + (j + 0.5) * (r.bb.b - r.bb.t) / 6; if (!inside(r.poly, x, y)) continue; m++; if (x > q.l && x < q.r && y > q.t && y < q.b) on++; } return m ? on / m : 0; };
  const onWay = (q) => ways.some((s) => { for (let k = 0; k <= 6; k++) { const x = q.l + (q.r - q.l) * k / 6, y = (q.t + q.b) / 2, dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, t = Math.max(0, Math.min(1, ((x - s.a.x) * dx + (y - s.a.y) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(s.a.x + dx * t - x, s.a.y + dy * t - y) < s.w / 2 + 6) return true; } return false; });
  const FC = { whole: 0, two: 0.8, tag: 1.3, mini: 1.9, cut: 0 }, SH = ['tag', 'mini'], isShort = (f) => SH.indexOf(f) >= 0;
  // the places for one form of a room's name, best first: { f, p, x, y, q, c: what is wrong with it }
  const places = (r, f) => {
    const s = r.forms[f]; if (!s) return []; const L = [], B = r.bb, add = (p, x, y, c, line) => {
      const q = rect(x, y, s); if (q.l < 4 || q.t < 4 || q.r > W - 4 || q.b > H - 4 || taken.some((t) => hit(q, t, G))) return;
      // (its thin line begins where the name that lies over its room ends, it does not run across it)
      if (line) taken.forEach((t) => { if (!crossRect(line, t)) return; const k = line[0] === line[2] ? 1 : 0, e = k ? [t.t, t.b] : [t.l, t.r]; line[k] = line[k + 2] > line[k] ? Math.max(line[k], e[1] + 1) : Math.min(line[k], e[0] - 1); });
      const ov = over(r, q); L.push({ f: f, p: p, x: x, y: y, q: q, line: line || null, c: FC[f] + c + ov * (line ? 7 : 5) + (line ? 0 : Math.max(0, hides(r, q) - 0.3) * 9) + (onWay(q) ? 0.7 : 0) - (r.was && r.was.f === f && r.was.p === p ? 0.45 : 0) });
    };
    // (where the pens can be told apart it stands on free floor, if there is some, and not on the pens)
    const fr = r.free && [-1, -0.5, 0, 0.5, 1].every((k) => inside(r.poly, r.free.x + k * (s[0] / 2 - 2), r.free.y - s[1] / 2 + 2) && inside(r.poly, r.free.x + k * (s[0] / 2 - 2), r.free.y + s[1] / 2 - 2));
    if (fr) add('f', r.free.x, r.free.y, 0); add('c', r.x, r.y, fr ? 0.6 : 0);
    // (elsewhere on its own floor, when something lies on its middle)
    if (B.b - B.t > s[1] * 3) { add('u', r.x, r.y - (B.b - B.t) * 0.24, 0.5); add('d', r.x, r.y + (B.b - B.t) * 0.24, 0.5); }
    if (B.r - B.l > s[0] * 1.7) { add('w', r.x - (B.r - B.l) * 0.22, r.y, 0.5); add('e', r.x + (B.r - B.l) * 0.22, r.y, 0.5); }
    // beside it: straight below, above, right and left of its middle, as near as its slanting sides let it
    const mx = (B.l + B.r) / 2, my = (B.t + B.b) / 2, v = cut(r.poly, 'x', mx) || [B.t, B.b], h = cut(r.poly, 'y', my) || [B.l, B.r];
    const off = (sg, vert, from) => { for (let g = 9; g < 40; g += 3) { const x = vert ? mx : from + sg * (g + s[0] / 2), y = vert ? from + sg * (g + s[1] / 2) : my, q = rect(x, y, s); let on = false; for (let k = 0; k <= 8 && !on; k++) for (const yy of [q.t, (q.t + q.b) / 2, q.b]) if (inside(r.poly, q.l + (q.r - q.l) * k / 8, yy)) { on = true; break; } if (!on) return [x, y, g]; } return null; };
    [['b', 1, true, v[1], 3], ['a', -1, true, v[0], 3.1], ['r', 1, false, h[1], 3.3], ['l', -1, false, h[0], 3.4]].forEach(([p, sg, vert, from, c]) => { const z = off(sg, vert, from); if (!z) return; const e = 5; add(p, z[0], z[1], c + (z[2] - 9) * 0.06, vert ? [mx, from - sg * e, mx, z[1] - sg * s[1] / 2] : [from - sg * e, my, z[0] - sg * s[0] / 2, my]); });
    return L.sort((a, b) => a.c - b.c);
  };
  const free = (c, but) => !put.some((u) => u && (!but || but.indexOf(u.i) < 0) && (hit(c.q, u.q, G) || (c.line && crossRect(c.line, u.q)) || (u.line && crossRect(u.line, c.q))));
  const crossRect = (s, q) => Math.max(s[0], s[2]) > q.l - 1 && Math.min(s[0], s[2]) < q.r + 1 && Math.max(s[1], s[3]) > q.t - 1 && Math.min(s[1], s[3]) < q.b + 1;
  const NONE = 14, all = R.map((r) => { const m = {}; ['whole', 'two', 'tag', 'mini'].forEach((f) => { m[f] = null; }); return m; }), P = (r, f) => all[r.i][f] || (all[r.i][f] = places(r, f));
  const best = (r, fs, but, less) => { let b = null; fs.forEach((f) => P(r, f).forEach((c) => { if ((!b || c.c < b.c) && (less == null || c.c < less) && free(c, but)) b = c; })); return b; };
  const lay = (r, c) => { put[r.i] = c ? Object.assign({ i: r.i }, c) : null; };
  if (o.hold) { R.forEach((r) => { if (!r.was) return; const c = places(r, r.was.f).find((q) => q.p === r.was.p); if (c && free(c)) lay(r, c); }); put.forEach((u) => { if (u) out[R[u.i].id] = { f: u.f, p: u.p, x: u.x, y: u.y, line: u.line, c: u.c }; }); return out; }
  // one after the other, the big rooms first (they have their middle); a row of rooms is laid as one
  const done = {}, order = R.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (a.low ? 1 : 0) - (b.low ? 1 : 0) || b.big - a.big);
  const single = (r) => { const c = best(r, ['whole', 'two']); lay(r, c); };
  order.forEach((r) => {
    if (done[r.i]) return; const row = r.row ? R.filter((q) => q.row === r.row) : [r]; row.forEach((q) => { done[q.i] = 1; });
    if (row.length < 2) return single(r);
    const plan = (first, rest) => { let c = 0; row.forEach((q) => lay(q, null)); let led = false; row.forEach((q) => { const w = best(q, led && !q.pin ? rest : first); if (w) led = true; lay(q, w); c += w ? w.c : NONE; });
      const at = {}; row.forEach((q) => { const w = put[q.i]; if (w) at[w.p] = (at[w.p] || 0) + 1; }); c += row.length - Math.max(0, ...Object.values(at)); // (names of one row stand in one line)
      return { c: c, p: row.map((q) => put[q.i]) }; };
    const A = plan(['whole', 'two'], ['whole', 'two']), B = A.c > 0.5 ? plan(['whole', 'two'], SH) : null, w = B && B.c < A.c - 0.5 ? B : A; row.forEach((q, k) => { put[q.i] = w.p[k]; });
  });
  // a room left without a name: it takes the place of one that has another place to go to
  for (let turn = 0; turn < 2; turn++) R.forEach((r) => {
    if (put[r.i]) return; const led = r.row && R.some((q) => q !== r && q.row === r.row && put[q.i] && !isShort(put[q.i].f)), fs = led ? ['whole', 'two'].concat(SH) : ['whole', 'two']; let win = null;
    const c0 = best(r, fs); if (c0) { lay(r, c0); return; }
    fs.forEach((f) => P(r, f).forEach((c) => {
      if (win && c.c >= win.c) return; const inWay = put.filter((u) => u && (hit(c.q, u.q, G) || (c.line && crossRect(c.line, u.q)) || (u.line && crossRect(u.line, c.q)))); if (inWay.length !== 1) return;
      const u = inWay[0], q = R[u.i]; if (q.pin) return; lay(r, c); put[q.i] = null; const alt = best(q, isShort(u.f) ? SH.concat('whole', 'two') : ['whole', 'two']); lay(r, null); put[q.i] = u;
      const cost = c.c + (alt ? alt.c - u.c : 99); if (alt && cost < NONE && (!win || cost < win.c)) win = { c: cost, me: c, q: q, alt: alt };
    }));
    if (win) { lay(win.q, win.alt); lay(r, win.me); }
  });
  // a name that came to stand on the next room, and that one's name, perhaps on this room, are laid once more: the names round them have moved since, and two that stand on each other's rooms read as swapped
  R.forEach((r) => { const u = put[r.i], q = u && u.line && R.find((b) => b !== r && put[b.i] && inside(b.poly, u.x, u.y)); if (!q) return; const v = put[q.i], fs = (w) => (isShort(w.f) ? SH : ['whole', 'two']); let win = null;
    [[r, u, q, v], [q, v, r, u]].forEach(([a, x, b, y]) => { lay(a, null); lay(b, null); const m = best(a, fs(x)); if (!m) return; lay(a, m); const n = best(b, fs(y)); if (n && m.c + n.c < u.c + v.c - 0.5 && (!win || m.c + n.c < win.c)) win = { c: m.c + n.c, l: [[a, m], [b, n]] }; });
    put[r.i] = u; put[q.i] = v; if (win) win.l.forEach(([a, c]) => lay(a, c)); });
  // (one row, one way of saying it: when some of it is said short, all but the first are, where there is a place for it)
  { const seen = {}; R.forEach((r) => { if (!r.row || seen[r.row]) return; seen[r.row] = 1; const row = R.filter((q) => q.row === r.row && put[q.i]), sh = row.filter((q) => isShort(put[q.i].f)); if (!sh.length || row.length < 3) return;
    const lead = row.find((q) => !isShort(put[q.i].f)), f = sh.some((q) => put[q.i].f === 'mini') ? 'mini' : 'tag'; row.forEach((q) => { const u = put[q.i]; if (q === lead || q.pin || u.f === f) return; put[q.i] = null; const w = best(q, [f]) || best(q, SH); put[q.i] = w && w.c < u.c + 3 ? Object.assign({ i: q.i }, w) : u; }); }); }
  // (short names need the whole one next to them: a row whose whole name found no place has none)
  R.forEach((r) => { const u = put[r.i]; if (u && isShort(u.f) && !R.some((q) => q.row === r.row && put[q.i] && !isShort(put[q.i].f))) put[r.i] = null; });
  // (rooms of one row carry their names at one height: up and down, a row of equal rooms reads as rooms that differ)
  { const seen = {}; R.forEach((r) => { if (!r.row || seen[r.row]) return; seen[r.row] = 1; const row = R.filter((q) => q.row === r.row && put[q.i]), n = row.length; if (n < 3) return;
    const off = (l) => l.map((c, k) => [c.x - row[k].x, c.y - row[k].y]), even = (l) => { const o = off(l); return [0, 1].every((k) => Math.max(...o.map((q) => q[k])) - Math.min(...o.map((q) => q[k])) <= 5); }, now = row.map((q) => put[q.i]); if (even(now)) return;
    const sum = (l) => l.reduce((a, c) => a + c.c, 0), was = sum(now); let win = null; row.forEach((q) => { put[q.i] = null; });
    const line = (form, more) => ['c', 'u', 'd', 'f', 'b', 'a', 'w', 'e'].forEach((p) => { const l = row.map((q, k) => P(q, form || now[k].f).find((c) => c.p === p)); if (l.some((c) => !c || !free(c)) || !even(l) || l.some((c, i) => l.some((e, j) => j < i && hit(c.q, e.q, G)))) return; const s = sum(l); if (s <= was + n * more && (!win || s < win.s)) win = { s: s, l: l }; });
    line('', 1.1); if (!win && now.some((c) => c.line)) SH.forEach((f) => { if (!win) line(f, 2); }); // (one of them was pushed out of its room, mostly by the whole name of the first: all of them short, then)
    row.forEach((q, k) => { put[q.i] = win ? Object.assign({ i: q.i }, win.l[k]) : now[k]; }); }); }
  put.forEach((u) => { if (u) out[R[u.i].id] = { f: u.f, p: u.p, x: u.x, y: u.y, line: u.line, c: u.c }; });
  return out;
};
// (a very long name gives way: where a room would have no name beside it, it is cut, as in the bar and the cards. Pointed at, it is whole)
const nameLayout = (rooms, o) => {
  const n = (l) => Object.keys(l).length, a = namesLaid(rooms, o), long = (r) => !!r.forms.cut && !r.pin; if (o.hold || n(a) === rooms.length || !rooms.some(long)) return a;
  const as = (w, f, t) => (w && w.f === f ? Object.assign({}, w, { f: t }) : w), b = namesLaid(rooms.map((r) => (long(r) ? Object.assign({}, r, { forms: Object.assign({}, r.forms, { whole: r.forms.cut, two: null }), was: as(r.was, 'cut', 'whole') }) : r)), o); if (n(b) <= n(a)) return a;
  rooms.forEach((r) => { if (long(r)) b[r.id] = as(b[r.id], 'whole', 'cut'); if (!b[r.id]) delete b[r.id]; }); return b;
};
// the devices of a room in few words: what they are (Camera, 2 heat lamps), or how many when they are of many kinds
const devBrief = (names) => {
  const by = {}; names.forEach((n) => { by[n] = (by[n] || 0) + 1; }); const K = Object.keys(by); if (K.length > 5) return names.length + ' devices';
  return K.map((n) => { const t = n.charAt(0).toLowerCase() + n.slice(1); return by[n] === 1 ? t : by[n] + ' ' + t + (/s$/.test(t) ? '' : 's'); }).join(', ');
};
// a very long name, cut where others would have none beside it; its number stays. '' when it is short enough
const nameCut = (t) => { t = String(t); const n = /\s\d+$/.exec(t); return t.length > 20 ? t.slice(0, 12).trim() + '…' + (n ? n[0] : '') : ''; };
// a name on two lines, as even as its words let it; '' when it is one word, or when all that would go below is a number
const nameTwo = (t) => {
  const w = String(t).trim().split(/\s+/); if (w.length < 2) return ''; let b = null;
  for (let i = 1; i < w.length; i++) { const p = w.slice(0, i).join(' '), q = w.slice(i).join(' '); if (/^\S*\d\S*$/.test(q) && w.length === 2) continue; const m = Math.max(p.length, q.length); if (!b || m < b.m) b = { m: m, t: [p, q] }; }
  return b ? b.t : '';
};
// what stands in a room, in a few words: '2 lanes of 26 pens', 'Lanes of 26 and 23 pens', '9 lanes, 180 pens', '4 pens'. Pure.
function nameBrief(pens) {
  const n = {}, k = []; (pens || []).forEach((p) => { const q = p.shape != null || p.lane == null ? 'x' : p.lane; if (n[q] == null) { n[q] = 0; k.push(q); } n[q]++; }); const v = k.map((q) => n[q]), all = v.reduce((a, b) => a + b, 0), P = (c) => c + (c === 1 ? ' pen' : ' pens');
  return !all ? 'No pens yet' : v.length < 2 || n.x ? P(all) : v.every((q) => q === v[0]) ? v.length + ' lanes of ' + P(v[0]) : v.length < 5 ? 'Lanes of ' + v.slice(0, -1).join(', ') + ' and ' + P(v[v.length - 1]) : v.length + ' lanes, ' + P(all);
}
// what was done since Edit layout was opened, for the note after Done: 'Layout saved · Farrowing Room 3 and 4 changed', 'Layout saved · 7 rooms added · Group has no pens yet' (a room that waits for its first pens is counted among the new ones, and named once). A room that only moved over is not among the changed ones.
// a, b: the rooms before and now; bare: the names of the rooms among them that wait for their first pens; ways: { a, b } the paths before and now. Suggested paths that were laid anew and the joining pieces are not named, and a path that went along with a room is not either. Pure.
function savedSay(a, b, bare, ways) {
  const was = {}, key = (r, at) => JSON.stringify(Object.keys(r).filter((k) => k !== 'num' && k !== 'aside' && k !== 'pigsGone' && (at ? k === 'at' : k !== 'at')).sort().map((k) => [k, r[k]])); a.forEach((r) => { was[r.id] = r; });
  const did = b.filter((r) => !was[r.id] || key(was[r.id]) !== key(r)), moved = b.filter((r) => did.indexOf(r) < 0 && key(was[r.id], true) !== key(r, true)), now = {}; b.forEach((r) => { now[r.id] = 1; }); const gone = a.filter((r) => !now[r.id]);
  const names = (l) => (l.length > 3 ? l.length + ' rooms' : twinNames(l.map((r) => r.name))), out = []; const full = did.filter((r) => bare.indexOf(r.name) < 0), adds = did.filter((r) => !was[r.id]), more = adds.length > 3 ? adds : full.filter((r) => !was[r.id]), less = full.filter((r) => was[r.id]); if (more.length) out.push(names(more) + ' added'); if (less.length) out.push(names(less) + ' changed'); if (gone.length) out.push(names(gone) + ' deleted'); if (!did.length && !gone.length && moved.length) out.push(names(moved) + ' moved');
  if (ways) { const J = (l) => l.filter((p) => !p.join), A = J(ways.a), B = J(ways.b), au = (l) => l.filter((p) => p.auto).length, at = (l, p) => l.find((q) => q.id === p.id), n = (k, t) => { if (k) out.push(k + (k === 1 ? ' path ' : ' paths ') + t); }, own = B.filter((p) => !p.auto);
    n(own.filter((p) => !at(A, p)).length + (au(A) ? 0 : au(B)), 'added'); if (!out.length) n(own.filter((p) => at(A, p) && JSON.stringify(at(A, p)) !== JSON.stringify(p)).length, 'changed'); n(A.filter((p) => !p.auto && !at(B, p)).length + (B.length ? 0 : au(A)), 'deleted'); }
  if (bare.length) out.push((bare.length > 2 ? bare.length + ' rooms have' : bare.join(' and ') + (bare.length > 1 ? ' have' : ' has')) + ' no pens yet'); return ['Layout saved'].concat(out).join(' · ');
}
// where the name of a zone or a section stands: at its own corner, or, when something lies there or the corner is not in sight, the nearest free place along the edges of its own
// area, so that it is plain which area it names. s: { w, h: its size, up: how far above its point it stands, x, y: the corner, on: the corner is in sight, was: the place it took last
// time }, pts: points along the edges [{ x, y, e: which edge, i: which point }] with those of the edge its corner is on first (own), free(r, give): nothing lies there,
// soft(r): what it rather does not cover (px). Gives { x, y, k } (k: '' at its corner), or null. Pure.
function groundName(s, pts, own, free, soft) {
  const rect = (x, y) => ({ l: x, r: x + s.w, t: y - s.up, b: y - s.up + s.h }); if (s.on && free(rect(s.x, s.y), s.was ? 4 : 0)) return { x: s.x, y: s.y, k: '' };
  const X = pts.map((p) => p.x), lo = Math.min(...X), hi = Math.max(...X); let best = null;
  pts.forEach((p) => [0, -s.w, -s.w / 2].forEach((a, ai) => [0, 3, -3, 7, -7, 12, -12, 18, -18, 25, -25].forEach((d) => {
    const x = p.x + a, y = p.y + d, k = p.e + ':' + p.i + ':' + ai + ':' + d, c = Math.hypot(x - s.x, y - s.y) + Math.abs(d) + (p.e === own ? 0 : 24) + 0.6 * (Math.max(0, lo - x) + Math.max(0, x + s.w - hi)) - (s.was === k ? 10 : 0); if (best && c >= best.c) return;
    const r = rect(x, y); if (!free(r, 0)) return; const v = c + soft(r); if (!best || v < best.c) best = { x: x, y: y, k: k, c: v };
  })));
  return best;
}
Object.assign(Component.prototype, {
  savedNote() { const now = this.M().rooms, was = this.roomsIn || now, old = {}; was.forEach((r) => { old[r.id] = JSON.stringify(r); }); return savedSay(was, now, now.filter((r) => old[r.id] !== JSON.stringify(r) && !this.flNoPigs(r) && !(r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length) && !(r.pens || []).length).map((r) => r.name), { a: this.pathsIn || this.M().paths || [], b: this.M().paths || [] }); },
  // only the plain names: View's names with the pigs under them are laid by placeLabels itself
  nmOn(u, roomView, roomL) { return !!this.FLOWMODE && !roomView && u.mode !== 'intro' && !roomL.some((L) => L.htmls); },
  nmText(L, f) { return f === 'cut' ? nameCut(L.texts[0]) : f === 'tag' ? L.tagL || L.texts[2] : f === 'mini' ? L.texts[2] : L.texts[0]; },
  nmSize(L, f, cmp) {
    const k = f + (cmp ? 'c' : '') + (document.fonts ? document.fonts.status : ''); { const t = L.text + '|' + L.texts[2] + '|' + L.tagL; if (L.nmT !== t) { L.nmT = t; L.nmW = {}; } }
    if (L.nmW[k]) return L.nmW[k]; const c = this.nmCx || (this.nmCx = document.createElement('canvas').getContext('2d')); c.font = '600 12px Geist, Inter, system-ui, sans-serif';
    const w = (t) => c.measureText(t).width, t = f === 'two' ? Math.max(...nameTwo(L.texts[0]).map(w)) : w(this.nmText(L, f));
    return (L.nmW[k] = [Math.ceil(t + (cmp ? 14 : 37)), f === 'two' ? 34 : cmp ? 22 : 26]);
  },
  nmCss(on, L) {
    const n = L.nm; return 'position:absolute; left:0; top:0; white-space:nowrap; will-change:transform; box-sizing:border-box; font-family: Geist, Inter, system-ui, sans-serif; pointer-events:auto; cursor:pointer; text-align:center; font-size:12px; font-weight:600; color:#121815; background:rgba(255,255,255,0.96); border:' + (on ? '1.5px solid #121815' : '1px solid #DCE0DA') + '; border-radius:' + (n.cmp ? 7 : 8) + 'px; box-shadow:0 1px 2px rgba(18,24,21,0.06); transition: border-color .15s, opacity .2s; ' + (n.f === 'two' ? 'height:34px; padding:3px 6px; line-height:13px;' : n.cmp ? 'height:22px; padding:0 6px; line-height:' + (on ? 19 : 20) + 'px;' : 'height:26px; padding:0 8px; line-height:' + (on ? 23 : 24) + 'px;') + (n.top ? ' z-index:3;' : '');
  },
  // the note under a name (hh: half its height): how far it moves over so that all of it is in the picture and beside a card, and whether it stands above the name: at the bottom of the map, or where a bar lies under it
  nmIn(n, hh) {
    const c = this.nmCx; if (!c) return [0, false]; c.font = '500 12px Geist, Inter, system-ui, sans-serif'; const h = c.measureText(n.brief).width / 2 + 9 + 5, B = this.nmBars();
    const at = (up) => { const t = up ? n.y - hh - 29 : n.y + hh + 5, on = B.filter((b) => b.t < t + 24 && b.b > t); let l = 3, r = this.W - 3; on.forEach((b) => { if (b.l > n.x) r = Math.min(r, b.l); else if (b.r < n.x) l = Math.max(l, b.r); }); const x = Math.max(l + h, Math.min(r - h, n.x)); return { d: Math.round(x - n.x), no: on.some((b) => b.l < x + h - 1 && b.r > x - h + 1) }; };
    const a = at(false), b = n.y + hh + 34 > this.H || a.no ? at(true) : null, up = !!b && (n.y + hh + 34 > this.H || !b.no); return [(up ? b : a).d, up];
  },
  nmDraw(L, n) {
    const z = this.nmSize(L, n.f, n.cmp), was = L.nm, bf = n.brief ? this.nmIn(n, z[1] / 2) : '', ex = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), key = [n.f, n.cmp ? 1 : 0, n.top ? 1 : 0, L.text, L.texts[2], L.tagL, n.brief || '', bf, n.line ? n.p + n.line.map(Math.round).map((v, i) => v - Math.round(i % 2 ? n.y : n.x)).join() : ''].join('|');
    L.nm = n; L.w = z[0]; L.h = z[1]; L.sx = n.x; L.sy = n.y; L.variant = -1;
    if (L.nmK === key && was) return; L.nmK = key;
    let h = n.cmp ? '' : this.tagSvg('room', 'margin-right: 5px; opacity: 0.65'); h += n.f === 'two' ? nameTwo(L.texts[0]).map((t) => '<span style="display:block">' + ex(t) + '</span>').join('') : '<span>' + ex(this.nmText(L, n.f)) + '</span>';
    // the line to a room its name stands beside, with a dot on the room
    if (n.line) { const l = n.x - z[0] / 2 + 1, t = n.y - z[1] / 2 + 1, [x0, y0, x1, y1] = n.line, v = Math.abs(x0 - x1) < 1; h += '<i style="position:absolute; pointer-events:none; background:#5B665F; left:' + (Math.min(x0, x1) - l - (v ? 0.5 : 0)) + 'px; top:' + (Math.min(y0, y1) - t - (v ? 0 : 0.5)) + 'px; width:' + (v ? 1 : Math.abs(x1 - x0)) + 'px; height:' + (v ? Math.abs(y1 - y0) : 1) + 'px"></i><i style="position:absolute; pointer-events:none; width:4px; height:4px; border-radius:2px; background:#5B665F; left:' + (x0 - l - 2) + 'px; top:' + (y0 - t - 2) + 'px"></i>'; }
    // pointed at: what is in it, so that a farm can be checked without opening room after room
    if (n.brief) h += '<i style="position:absolute; pointer-events:none; left:calc(50% + ' + bf[0] + 'px); ' + (bf[1] ? 'bottom' : 'top') + ':calc(100% + 5px); transform:translateX(-50%); font-style:normal; font-weight:500; height:24px; line-height:24px; padding:0 9px; border-radius:7px; background:#121815; color:#fff; box-shadow:0 2px 8px rgba(18,24,21,.25)">' + ex(n.brief) + '</i>';
    const d = L.el.style.display, tr = L.el.style.transform, op = L.el.style.opacity; L.el.style.cssText = this.nmCss(!!L.on, L); L.el.style.display = d; L.el.style.transform = tr; L.el.style.opacity = op; L.el.innerHTML = h; L.el.setAttribute('aria-label', 'Select ' + (L.full || L.texts[0]));
  },
  // the names go out of this way of drawing (a room opens, View shows its own): the old pass draws them again
  nmOff(roomL) { roomL.forEach((L) => { if (!L.nm) return; L.nm = null; L.nmK = ''; L.ws = []; L.w = 0; L.variant = -1; const d = L.el.style.display, tr = L.el.style.transform; L.el.style.cssText = this.labelCss('room', !!L.on, L); L.el.style.display = d; L.el.style.transform = tr; }); },
  // the point of a room's floor nearest its middle with some 1.2 m of free floor to stand in (in the world), or null when its middle is free or there is none
  nmFree(id) {
    const rm = (this.rooms || []).find((q) => q.id === id); if (!rm || !rm.pens || !rm.pens.length) return null; if (rm.nmF !== undefined) return rm.nmF && this.wpos(rm, rm.nmF[0], 0, rm.nmF[1]).clone();
    const W = rm.gm.W, L = rm.gm.L, gap = (x, z) => rm.pens.reduce((m, p) => Math.min(m, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.sx / 2), Math.max(0, Math.abs(z - p.z) - p.sz / 2))), Math.min(W / 2 - Math.abs(x), L / 2 - Math.abs(z))), NEED = 0.55;
    const g0 = gap(0, 0); let b = g0 >= NEED ? { c: -1.3 * Math.min(g0, 3.5) - 0.5, p: null } : null; for (let x = -W / 2 + 0.6; x <= W / 2 - 0.6; x += 0.3) for (let z = -L / 2 + 0.6; z <= L / 2 - 0.6; z += 0.3) { const g = gap(x, z); if (g < NEED) continue; const c = Math.hypot(x, z) - 1.3 * Math.min(g, 3.5); if (!b || c < b.c - 0.01) b = { c: c, p: [x, z] }; }
    rm.nmF = b && b.p; return b && b.p && this.wpos(rm, b.p[0], 0, b.p[1]).clone();
  },
  // (with the devices in it: '2 lanes of 26 pens · 3 devices')
  // (on a farm with zones: a room that is in none says so, it is pale in every one of them)
  nmBrief(id) {
    const u = this.ui(), d = u.vm === 'edit' && !u.tool && !this.twPick && !this.rmCopy ? this.Dv().room[id] : null; if (!d) return '';
    const r = this.roomById(id), v = devBrief((r.devices || []).map((q) => this.flDevName(q.kind))), M = this.M();
    // (an office never has pens: it does not say 'No pens yet')
    // (nor does a room with nothing but stores: it names them)
    const st = d.pens.length ? [] : (r.lanes || []).concat(r.ends || []).flatMap((l) => l.runs || []).filter((q) => this.flIsSpace(q.type)).map((q) => (M.types.find((t) => t.id === q.type) || {}).name).filter((n, i, a) => n && a.indexOf(n) === i);
    return [st.length ? st.slice(0, 3).join(', ') : d.pens.length || !this.flNoPigs(r) ? nameBrief(d.pens) : '', v || (d.pens.length && M.rooms.some((q) => (q.devices || []).length) ? 'no devices' : ''), M.zones.length && !this.zoneOfRoom(r) ? 'in no zone' : ''].filter(Boolean).join(' · ');
  },
  nmRooms(roomL, placed, reserved, u) {
    const cb = this.renderer.domElement.getBoundingClientRect(), W = this.W, H = this.H, M = this.M(), S = this.nmS || (this.nmS = {}), sel = (id) => u.selKind === 'room' && u.selIds.indexOf(id) >= 0;
    const mw = this.camera.matrixWorld.elements, cam = Array.prototype.map.call(mw, (q) => Math.round(q * 200)).join() + '|' + W + 'x' + H + '|' + Math.round(this.camera.projectionMatrix.elements[0] * 1000), now = performance.now();
    const px = (x, y, z) => { const v = this.nmV || (this.nmV = new this.T.Vector3()); this.eyeSees(v.set(x + this.off.x, y, z + this.off.z)); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H }; };
    const hull = (P) => { P = P.slice().sort((a, b) => a.x - b.x || a.y - b.y); const X = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), half = (Q) => { const h = []; Q.forEach((p) => { while (h.length > 1 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(P).concat(half(P.slice().reverse())); };
    const pxm = (() => { const a = px(0, 0, 0), b = px(1, 0, 0), c = px(0, 0, 1); return Math.max(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(a.x - c.x, a.y - c.y)); })();
    const rooms = roomL.map((L) => {
      const r = M.rooms.find((q) => q.id === L.roomId); if (!r || !r.at) return null; const f = this.fp(r), c = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]], poly = hull(c.map((q) => px(q[0], 0.1, q[1])).concat(c.map((q) => px(q[0], this.Y.YF + this.Y.WH, q[1])))); if (poly.length < 3) return null;
      const fr = pxm >= 8 && !sel(r.id) ? this.nmFree(r.id) : null;
      return { L: L, id: r.id, x: L.sx, y: L.sy, free: fr ? px(fr.x - this.off.x, 0.1, fr.z - this.off.z) : null, poly: poly, row: L.run || '', pin: sel(r.id), low: !this.inScope(r, u), was: S.res && S.res[r.id] ? { f: S.res[r.id].f, p: S.res[r.id].p } : null };
    }).filter(Boolean);
    const ways = []; (M.paths || []).forEach((p) => { const P = this.pathPts(p), w = Math.max(3, this.pathWm(p) * (this.pathPxM ? this.pathPxM(0, 0) : 5)); for (let i = 1; i < P.length; i++) { const s = this.pathCut([P[i - 1], P[i]], true).map((q) => ({ x: q.x - cb.left, y: q.y - cb.top })); if (s.length) ways.push({ a: s[0], b: s[1], w: Math.min(w, 60) }); } });
    // (while the view or a room moves nobody reads: the names keep their places; they are laid anew once it stands still)
    const taken = placed.concat(reserved, this.pathSel ? [] : this.nmDots || []), key = cam + '|' + this.nmRev(rooms, taken, ways); if (S.now !== key) { S.at = now; S.now = key; }
    const hold = !!S.res && S.key !== key && now - S.at < 130; if (hold) { clearTimeout(S.tm); S.tm = setTimeout(() => { this.dirty = true; }, 140); }
    const go = (cmp) => { rooms.forEach((r) => { const L = r.L; r.forms = { whole: this.nmSize(L, 'whole', cmp), two: cmp && nameTwo(L.texts[0]) ? this.nmSize(L, 'two', cmp) : null, cut: cmp && nameCut(L.texts[0]) ? this.nmSize(L, 'cut', cmp) : null, tag: L.run ? this.nmSize(L, 'tag', cmp) : null, mini: L.run && L.tagL && L.tagL !== L.texts[2] ? this.nmSize(L, 'mini', cmp) : null }; }); return nameLayout(rooms, { W: W, H: H, taken: taken, ways: ways, hold: hold }); };
    // (with its little house as long as every name has the space for it, without one as soon as one has not)
    let res = S.key === key ? S.res : null, cmp = S.cmp;
    if (!res) { if (hold) res = go(cmp); else { cmp = false; res = go(false); if (rooms.some((r) => { const n = res[r.id]; return !n || n.f !== 'whole' || n.line; })) { cmp = true; res = go(true); } } }
    // (while the view moves a name may be gone for a moment; where it stood is kept)
    if (hold) { const keep = S.res; S.res = Object.assign({}, keep, res); } else { S.res = res; S.key = key; S.cmp = cmp; }
    const by = {}; rooms.forEach((r) => { by[r.id] = r; });
    roomL.forEach((L) => {
      const r = by[L.roomId], n = r && res[L.roomId], hov = this.hoverRoom === L.roomId;
      if (!r || (!n && !hov && !sel(L.roomId))) { L.vis = false; return; }
      if ((!n || /^(tag|mini|cut)$/.test(n.f)) && (hov || sel(L.roomId))) { const z = this.nmSize(L, 'whole', cmp), x = Math.max(6 + z[0] / 2, Math.min(W - 6 - z[0] / 2, n ? n.x : r.x)); this.nmDraw(L, { f: 'whole', p: 'h', x: x, y: n ? n.y : r.y, line: null, cmp: cmp, top: true, brief: hov && !this.gdHeld && !this.pdrag ? this.nmBrief(L.roomId) : '' }); } else this.nmDraw(L, { f: n.f, p: n.p, x: n.x, y: n.y, line: n.line, cmp: cmp, top: hov, brief: hov && !this.gdHeld && !this.pdrag ? this.nmBrief(L.roomId) : '' });
      L.vis = true; placed.push({ l: L.sx - L.w / 2, r: L.sx + L.w / 2, t: L.sy - L.h / 2, b: L.sy + L.h / 2 });
    });
  },
  // What stands over the map: the bars, the open card, menus, and the line or message at the bottom. One list, read once for a picture, for every name and mark. A box counts when it can be seen: it has a ground of its
  // own. What lies on the floor (the dots, the places on offer) and what follows the pointer is not in it
  nmBars() {
    if (this.nmBarL) return this.nmBarL; const st = this.labelsEl.parentNode, sb = st.getBoundingClientRect(), out = this.nmBarL = [], W = this.W, H = this.H, fl = this.flEl, tip = this.ovTipEl, me = this.gdMe;
    const add = (b, m) => out.push({ l: b.left - sb.left - m, t: b.top - sb.top - m, r: b.right - sb.left + m, b: b.bottom - sb.top + m }), go = (el, d) => {
      if (el === this.labelsEl || el === this.mountEl || el === tip || el === me || el.hasAttribute('data-pmarks') || el.hasAttribute('data-noreserve')) return; const b = el.getBoundingClientRect(), big = b.width > W * 0.99 && b.height > H * 0.9;
      if (!big && b.width && (b.width < 30 || b.height < 20) && !el.childElementCount) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.1) return;
      if (!big && b.width >= 30 && b.height >= 20 && !/, 0\)$|transparent/.test(cs.backgroundColor)) { add(b, 3); return; } if (d < 5) for (const k of el.children) go(k, d + 1);
    };
    for (const el of st.children) if (el !== fl) go(el, 0);
    // (in an open room the marks on the floor stand among the bars: of these only what is a card or a bar)
    if (fl && this.flowOn && this.flowOn()) for (const el of fl.querySelectorAll('[data-rsv]')) { const b = el.getBoundingClientRect(); if (b.width >= 90 && b.height >= 28 && !el.hasAttribute('data-pull') && !el.hasAttribute('data-gap') && getComputedStyle(el).boxShadow !== 'none') add(b, 3); }
    // (the line at the bottom has other words over other things: while the map stands still the widest it was counts, so that no name comes and goes with it)
    { const e = this.gdEl && this.gdEl.isConnected && this.gdEl.firstElementChild, b = e && e.getBoundingClientRect(), k = this.pathCamSig ? this.pathCamSig() : ''; if (this.nmLnK !== k || !b || b.width < 30) this.nmLn = null; this.nmLnK = k;
      if (b && b.width >= 30) { add(b, 3); const q = out.pop(), o = this.nmLn; this.nmLn = o ? { l: Math.min(o.l, q.l), t: Math.min(o.t, q.t), r: Math.max(o.r, q.r), b: Math.max(o.b, q.b) } : q; out.push(this.nmLn); } }
    return out;
  },
  // the names of zones and sections, before those of the rooms: each at its corner, or a step aside along the edge of its own area (groundName). Gone only when no such place is free
  nmGrounds(cands, rectOf, placed, reserved, u) {
    const W = this.W, H = this.H, bars = reserved, T = this.T, v = new T.Vector3(), seen = new Set(cands), hit = (r, q, a, b) => r.l < q.r + a && r.r > q.l - a && r.t < q.b + b && r.b > q.t - b, homes = cands.filter((L) => L.vis && L.kind === 'room').map((L) => ({ r: { l: L.sx - 20, r: L.sx + 20, t: L.sy - 11, b: L.sy + 11 }, v: L.bad ? 40 : 15 }));
    // (nor does it stand under a dot of the picked path; while a dot is in the hand no name moves for it)
    if (!(this.gdHeld && this.gdDot)) { const sb = this.labelsEl.parentNode.getBoundingClientRect(); this.nmDots = this.pathEl ? [...this.labelsEl.parentNode.querySelectorAll(this.pathSel ? '[data-ph],[data-pm],[data-pw]' : '[data-py]')].map((e) => { const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - sb.left, y = b.top + b.height / 2 - sb.top; return { l: x - 11, r: x + 11, t: y - 11, b: y + 11 }; }) : []; }
    const dots = this.nmDots || [], free = (r, m) => r.l >= 8 && r.r <= W - 8 && r.t >= 4 && r.b <= H - 4 && !bars.some((q) => hit(r, q, m, m)) && !dots.some((q) => hit(r, q, m, m)) && !placed.some((q) => hit(r, q, 6 + m, 3 + m)), soft = (r) => homes.reduce((a, q) => a + (hit(r, q.r, 0, 0) ? q.v : 0), 0);
    [...this.labels.values()].filter((L) => (L.kind === 'zone' || L.kind === 'sec') && L.want).sort((a, b) => a.prio - b.prio).forEach((L) => {
      const rc = this.rectOf(L.kind, L.pid); if (!rc) return; const Y = L.pos.y, z = L.kind === 'zone', m = z ? 1.5 : 1.4, x0 = rc.x0 + m, x1 = rc.x1 - m, z0 = rc.z0 + m, z1 = rc.z1 - m, own = z ? 2 : 0, pts = [], ins = [], see = (x, q) => { v.set(x + this.off.x, Y, q + this.off.z).project(this.camera); return v.z < 1 && v.z > -1 ? { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H } : null; };
      if (!L.w) { const d = L.el.style.display; L.el.style.display = ''; L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; L.el.style.display = d; }
      [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z1, x1, z1], [x0, z0, x0, z1]].forEach((e, n) => { for (let i = 0; i <= 24; i++) { const q = see(e[0] + (e[2] - e[0]) * i / 24, e[1] + (e[3] - e[1]) * i / 24); if (q && q.x > 0 && q.x < W && q.y > 0 && q.y < H) pts.push({ x: q.x, y: q.y, e: n, i: i }); } });
      v.copy(L.pos).project(this.camera); const ok = v.z < 1 && v.z > -1, at = ok ? { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H } : { x: 14, y: z ? H - 100 : 100 }, on = ok && seen.has(L), wide = () => { const X = [], Z = []; for (let i = 0; i < 441; i++) { const q = see(x0 + (x1 - x0) * (i % 21) / 20, z0 + (z1 - z0) * Math.floor(i / 21) / 20); if (q && q.x > 0 && q.x < W && q.y > 60 && q.y < H) { X.push(q.x); Z.push(q.y); if (i % 2 === 0) ins.push({ x: q.x, y: q.y, e: own, i: 100 + i }); } } return X.length > 1 && Math.max(...X) - Math.min(...X) > 60 && Math.max(...Z) - Math.min(...Z) > 40; };
      // (of a ground whose corner is out of sight enough has to be in sight to be named)
      const lit = L.on && L.vis, up = z ? L.h * 0.35 : L.h, was = L.gnK || ''; let g = null;
      const s1 = { w: L.w, h: L.h, up: up, x: on ? L.sx : at.x, y: on ? L.sy : at.y, on: on, was: was }; if (pts.length && (on || wide())) g = groundName(s1, pts, own, free, soft);
      if (!g) {
        // (it fills the map, its edges are out of sight or under the bars: its name keeps to one place at the edge of the map, a zone at the bottom, a section at the top, as long as that place is free)
        const b = this.renderer.domElement.getBoundingClientRect(), E = [], lo = H - 100, hi = 100 + L.h, k = was.split(':'), put = (x, y, e, i) => { const q = this.pathGroundXY(b.left + x, b.top + y, Y); if (q && q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1) E.push({ x: x, y: y, e: e, i: i }); }, s = { w: L.w, h: L.h, up: up, x: 14, y: z ? lo : hi, on: false, was: was };
        for (let i = 0; i <= 12; i++) { const x = 14 + (W - 28) * i / 12, y = hi + (lo - hi) * i / 12; put(x, lo, 5, i); put(x, hi, 6, i); put(14, y, 7, i); put(W - 14, y, 8, i); }
        if (E.length > 25) g = groundName(s, E.filter((p) => p.e === +k[0] && p.i === +k[1]), z ? 5 : 6, free, () => 0) || groundName(s, E, z ? 5 : 6, free, soft);
      }
      // (no place along its edges, they lie under the bars or off the map: then somewhere on what is in sight of it)
      if (!g && pts.length && (ins.length || wide()) && ins.length) g = groundName(s1, ins, own, free, soft);
      L.gnK = g ? g.k : ''; L.vis = !!g || lit; /* (a name that is lit is there in any case) */ if (!g) { if (lit) placed.push(rectOf(L)); return; }
      L.sx = g.x; L.sy = g.y; L.dvPin = true; if (!seen.has(L)) cands.push(L); placed.push(rectOf(L));
    });
  },
  // where the name of a door may stand when its own place, outside the wall, is taken, as [px across, px down], the nearest first: along its wall and further out before it comes in, over the pens last
  nmDoor(L) {
    const rm = this.flRm && this.flRm(), p = L.local; if (!rm || rm.r.id !== L.roomId || !p) return []; const cps = this.cornersOf(rm.r), P = [p.x - rm.X0, rm.Z0 - p.z]; let b = null;
    cps.forEach((a, i) => { const c = cps[(i + 1) % cps.length], n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = [(c[0] - a[0]) / n, (c[1] - a[1]) / n], w = Math.max(0, Math.min(n, (P[0] - a[0]) * t[0] + (P[1] - a[1]) * t[1])), q = [P[0] - a[0] - t[0] * w, P[1] - a[1] - t[1] * w], d = Math.hypot(q[0], q[1]); if (!b || d < b.d) b = { d: d, t: t, n: d > 0.01 ? [q[0] / d, q[1] / d] : [0, 1] }; });
    const S = (x, z) => this.flS(this.wpos(rm, x, p.y, z).clone()), o = S(p.x, p.z), px = (q) => { const e = S(p.x + q[0], p.z - q[1]); return [e.x - o.x, e.y - o.y]; }, a = px(b.t), n = px(b.n), la = Math.hypot(a[0], a[1]) || 1, ln = Math.hypot(n[0], n[1]) || 1, wall = b.d * ln - 14, out = [];
    [0, 18, -18, 32, -32, 46, -46, 60, -60, 74, -74, 90, -90, 110, -110].forEach((s) => [0, 14, 26, 30, 38, 52, -14, -26, -38, -52, -66].forEach((t) => { if (s || t) out.push([a[0] / la * s + n[0] / ln * t, a[1] / la * s + n[1] / ln * t, Math.abs(s) + Math.abs(t) + (-t > wall ? 150 : 0)]); }));
    return out.sort((x, y) => x[2] - y[2]);
  },
  nmRev(rooms, taken, ways) { return rooms.map((r) => r.id + r.L.text + Math.round(r.x) + ',' + Math.round(r.y) + (r.pin ? '*' : '') + (r.low ? '-' : '')).join() + '|' + taken.map((t) => Math.round(t.l) + ',' + Math.round(t.t) + ',' + Math.round(t.r)).join() + '|' + ways.length; }
});
