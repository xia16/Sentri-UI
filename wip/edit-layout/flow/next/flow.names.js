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
const nameLayout = (rooms, o) => {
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
  const FC = { whole: 0, two: 0.8, tag: 1.3, mini: 1.9 }, SH = ['tag', 'mini'], isShort = (f) => SH.indexOf(f) >= 0;
  // the places for one form of a room's name, best first: { f, p, x, y, q, c: what is wrong with it }
  const places = (r, f) => {
    const s = r.forms[f]; if (!s) return []; const L = [], B = r.bb, add = (p, x, y, c, line) => {
      const q = rect(x, y, s); if (q.l < 4 || q.t < 4 || q.r > W - 4 || q.b > H - 4 || taken.some((t) => hit(q, t, G))) return;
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
// the devices of a room in few words: what they are (Camera, 2 heat lamps), or how many when they are of many kinds
const devBrief = (names) => {
  const by = {}; names.forEach((n) => { by[n] = (by[n] || 0) + 1; }); const K = Object.keys(by); if (K.length > 5) return names.length + ' devices';
  return K.map((n) => { const t = n.charAt(0).toLowerCase() + n.slice(1); return by[n] === 1 ? t : by[n] + ' ' + t + (/s$/.test(t) ? '' : 's'); }).join(', ');
};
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
// a, b: the rooms before and now; bare: the names of the rooms among them that wait for their first pens. Pure.
function savedSay(a, b, bare) {
  const was = {}, key = (r, at) => JSON.stringify(Object.keys(r).filter((k) => k !== 'num' && k !== 'aside' && (at ? k === 'at' : k !== 'at')).sort().map((k) => [k, r[k]])); a.forEach((r) => { was[r.id] = r; });
  const did = b.filter((r) => !was[r.id] || key(was[r.id]) !== key(r)), moved = b.filter((r) => did.indexOf(r) < 0 && key(was[r.id], true) !== key(r, true)), now = {}; b.forEach((r) => { now[r.id] = 1; }); const gone = a.filter((r) => !now[r.id]);
  const names = (l) => (l.length > 3 ? l.length + ' rooms' : twinNames(l.map((r) => r.name))), out = []; const full = did.filter((r) => bare.indexOf(r.name) < 0), adds = did.filter((r) => !was[r.id]), more = adds.length > 3 ? adds : full.filter((r) => !was[r.id]), less = full.filter((r) => was[r.id]); if (more.length) out.push(names(more) + ' added'); if (less.length) out.push(names(less) + ' changed'); if (gone.length) out.push(names(gone) + ' deleted'); if (!did.length && !gone.length && moved.length) out.push(names(moved) + ' moved');
  if (bare.length) out.push((bare.length > 2 ? bare.length + ' rooms have' : bare.join(' and ') + (bare.length > 1 ? ' have' : ' has')) + ' no pens yet'); return ['Layout saved'].concat(out).join(' · ');
}
Object.assign(Component.prototype, {
  savedNote() { const now = this.M().rooms, was = this.roomsIn || now, old = {}; was.forEach((r) => { old[r.id] = JSON.stringify(r); }); return savedSay(was, now, now.filter((r) => old[r.id] !== JSON.stringify(r) && !this.flNoPigs(r) && !(r.lanes || []).concat(r.ends || []).some((l) => (l.runs || []).length) && !(r.pens || []).length).map((r) => r.name)); },
  // only the plain names: View's names with the pigs under them are laid by placeLabels itself
  nmOn(u, roomView, roomL) { return !!this.FLOWMODE && !roomView && u.mode !== 'intro' && !roomL.some((L) => L.htmls); },
  nmText(L, f) { return f === 'tag' ? L.tagL || L.texts[2] : f === 'mini' ? L.texts[2] : L.texts[0]; },
  nmSize(L, f, cmp) {
    const k = f + (cmp ? 'c' : '') + (document.fonts ? document.fonts.status : ''); { const t = L.text + '|' + L.texts[2] + '|' + L.tagL; if (L.nmT !== t) { L.nmT = t; L.nmW = {}; } }
    if (L.nmW[k]) return L.nmW[k]; const c = this.nmCx || (this.nmCx = document.createElement('canvas').getContext('2d')); c.font = '600 12px Geist, Inter, system-ui, sans-serif';
    const w = (t) => c.measureText(t).width, t = f === 'two' ? Math.max(...nameTwo(L.texts[0]).map(w)) : w(this.nmText(L, f));
    return (L.nmW[k] = [Math.ceil(t + (cmp ? 14 : 37)), f === 'two' ? 34 : cmp ? 22 : 26]);
  },
  nmCss(on, L) {
    const n = L.nm; return 'position:absolute; left:0; top:0; white-space:nowrap; will-change:transform; box-sizing:border-box; font-family: Geist, Inter, system-ui, sans-serif; pointer-events:auto; cursor:pointer; text-align:center; font-size:12px; font-weight:600; color:#121815; background:rgba(255,255,255,0.96); border:' + (on ? '1.5px solid #121815' : '1px solid #DCE0DA') + '; border-radius:' + (n.cmp ? 7 : 8) + 'px; box-shadow:0 1px 2px rgba(18,24,21,0.06); transition: border-color .15s, opacity .2s; ' + (n.f === 'two' ? 'height:34px; padding:3px 6px; line-height:13px;' : n.cmp ? 'height:22px; padding:0 6px; line-height:' + (on ? 19 : 20) + 'px;' : 'height:26px; padding:0 8px; line-height:' + (on ? 23 : 24) + 'px;') + (n.top ? ' z-index:3;' : '');
  },
  // how far the note under a name moves over so that all of it is in the picture
  nmIn(n) { const c = this.nmCx; if (!c) return 0; c.font = '500 12px Geist, Inter, system-ui, sans-serif'; const h = c.measureText(n.brief).width / 2 + 9 + 8; return Math.round(Math.max(h, Math.min(this.W - h, n.x)) - n.x); },
  nmDraw(L, n) {
    const ex = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), key = [n.f, n.cmp ? 1 : 0, n.top ? 1 : 0, L.text, L.texts[2], L.tagL, n.brief || '', n.brief ? this.nmIn(n) : '', n.line ? n.p + n.line.map(Math.round).map((v, i) => v - Math.round(i % 2 ? n.y : n.x)).join() : ''].join('|');
    const z = this.nmSize(L, n.f, n.cmp), was = L.nm; L.nm = n; L.w = z[0]; L.h = z[1]; L.sx = n.x; L.sy = n.y; L.variant = -1;
    if (L.nmK === key && was) return; L.nmK = key;
    let h = n.cmp ? '' : this.tagSvg('room', 'margin-right: 5px; opacity: 0.65'); h += n.f === 'two' ? nameTwo(L.texts[0]).map((t) => '<span style="display:block">' + ex(t) + '</span>').join('') : '<span>' + ex(this.nmText(L, n.f)) + '</span>';
    // the line to a room its name stands beside, with a dot on the room
    if (n.line) { const l = n.x - z[0] / 2 + 1, t = n.y - z[1] / 2 + 1, [x0, y0, x1, y1] = n.line, v = Math.abs(x0 - x1) < 1; h += '<i style="position:absolute; pointer-events:none; background:#5B665F; left:' + (Math.min(x0, x1) - l - (v ? 0.5 : 0)) + 'px; top:' + (Math.min(y0, y1) - t - (v ? 0 : 0.5)) + 'px; width:' + (v ? 1 : Math.abs(x1 - x0)) + 'px; height:' + (v ? Math.abs(y1 - y0) : 1) + 'px"></i><i style="position:absolute; pointer-events:none; width:4px; height:4px; border-radius:2px; background:#5B665F; left:' + (x0 - l - 2) + 'px; top:' + (y0 - t - 2) + 'px"></i>'; }
    // pointed at: what is in it, so that a farm can be checked without opening room after room
    if (n.brief) h += '<i style="position:absolute; pointer-events:none; left:calc(50% + ' + this.nmIn(n) + 'px); ' + (n.y + z[1] / 2 + 34 > this.H ? 'bottom' : 'top') + ':calc(100% + 5px); transform:translateX(-50%); font-style:normal; font-weight:500; height:24px; line-height:24px; padding:0 9px; border-radius:7px; background:#121815; color:#fff; box-shadow:0 2px 8px rgba(18,24,21,.25)">' + ex(n.brief) + '</i>';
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
    const px = (x, y, z) => { const v = this.nmV || (this.nmV = new this.T.Vector3()); v.set(x + this.off.x, y, z + this.off.z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H }; };
    const hull = (P) => { P = P.slice().sort((a, b) => a.x - b.x || a.y - b.y); const X = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), half = (Q) => { const h = []; Q.forEach((p) => { while (h.length > 1 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(P).concat(half(P.slice().reverse())); };
    const pxm = (() => { const a = px(0, 0, 0), b = px(1, 0, 0), c = px(0, 0, 1); return Math.max(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(a.x - c.x, a.y - c.y)); })();
    const rooms = roomL.map((L) => {
      const r = M.rooms.find((q) => q.id === L.roomId); if (!r || !r.at) return null; const f = this.fp(r), c = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]], poly = hull(c.map((q) => px(q[0], 0.1, q[1])).concat(c.map((q) => px(q[0], this.Y.YF + this.Y.WH, q[1])))); if (poly.length < 3) return null;
      const fr = pxm >= 8 && !sel(r.id) ? this.nmFree(r.id) : null;
      return { L: L, id: r.id, x: L.sx, y: L.sy, free: fr ? px(fr.x - this.off.x, 0.1, fr.z - this.off.z) : null, poly: poly, row: L.run || '', pin: sel(r.id), low: !this.inScope(r, u), was: S.res && S.res[r.id] ? { f: S.res[r.id].f, p: S.res[r.id].p } : null };
    }).filter(Boolean);
    const ways = []; (M.paths || []).forEach((p) => { const P = this.pathPts(p).map((q) => px(q.x, 0.1, q.z)), w = Math.max(3, this.pathWm(p) * (this.pathPxM ? this.pathPxM(0, 0) : 5)); for (let i = 1; i < P.length; i++) ways.push({ a: P[i - 1], b: P[i], w: Math.min(w, 60) }); });
    // (the bars and cards that lie over the farm: no name goes under them)
    const st = this.labelsEl.parentNode, sb = st.getBoundingClientRect(), bars = []; st.querySelectorAll(':scope > div > div > *, :scope > div > div > span > *').forEach((el) => { if (this.labelsEl.contains(el) || this.mountEl.contains(el)) return; const b = el.getBoundingClientRect(); if (b.width < 30 || b.height < 20 || (b.width > W * 0.99 && b.height > H * 0.9)) return; const cs = getComputedStyle(el); if (cs.position !== 'absolute' || cs.visibility === 'hidden' || cs.pointerEvents === 'none' || /, 0\)$|transparent/.test(cs.backgroundColor)) return; bars.push({ l: b.left - sb.left - 3, t: b.top - sb.top - 3, r: b.right - sb.left + 3, b: b.bottom - sb.top + 3 }); });
    // (while the view or a room moves nobody reads: the names keep their places; they are laid anew once it stands still)
    const taken = placed.concat(reserved, bars), key = cam + '|' + this.nmRev(rooms, taken, ways); if (S.now !== key) { S.at = now; S.now = key; }
    const hold = !!S.res && S.key !== key && now - S.at < 130; if (hold) { clearTimeout(S.tm); S.tm = setTimeout(() => { this.dirty = true; }, 140); }
    const go = (cmp) => { rooms.forEach((r) => { const L = r.L; r.forms = { whole: this.nmSize(L, 'whole', cmp), two: cmp && nameTwo(L.texts[0]) ? this.nmSize(L, 'two', cmp) : null, tag: L.run ? this.nmSize(L, 'tag', cmp) : null, mini: L.run && L.tagL && L.tagL !== L.texts[2] ? this.nmSize(L, 'mini', cmp) : null }; }); return nameLayout(rooms, { W: W, H: H, taken: taken, ways: ways, hold: hold }); };
    // (with its little house as long as every name has the space for it, without one as soon as one has not)
    let res = S.key === key ? S.res : null, cmp = S.cmp;
    if (!res) { if (hold) res = go(cmp); else { cmp = false; res = go(false); if (rooms.some((r) => { const n = res[r.id]; return !n || n.f !== 'whole' || n.line; })) { cmp = true; res = go(true); } } }
    // (while the view moves a name may be gone for a moment; where it stood is kept)
    if (hold) { const keep = S.res; S.res = Object.assign({}, keep, res); } else { S.res = res; S.key = key; S.cmp = cmp; }
    const by = {}; rooms.forEach((r) => { by[r.id] = r; });
    roomL.forEach((L) => {
      const r = by[L.roomId], n = r && res[L.roomId], hov = this.hoverRoom === L.roomId;
      if (!r || (!n && !hov && !sel(L.roomId))) { L.vis = false; return; }
      if ((!n || n.f === 'tag' || n.f === 'mini') && (hov || sel(L.roomId))) { const z = this.nmSize(L, 'whole', cmp), x = Math.max(6 + z[0] / 2, Math.min(W - 6 - z[0] / 2, n ? n.x : r.x)); this.nmDraw(L, { f: 'whole', p: 'h', x: x, y: n ? n.y : r.y, line: null, cmp: cmp, top: true, brief: hov && !this.gdHeld && !this.pdrag ? this.nmBrief(L.roomId) : '' }); } else this.nmDraw(L, { f: n.f, p: n.p, x: n.x, y: n.y, line: n.line, cmp: cmp, top: hov, brief: hov && !this.gdHeld && !this.pdrag ? this.nmBrief(L.roomId) : '' });
      L.vis = true; placed.push({ l: L.sx - L.w / 2, r: L.sx + L.w / 2, t: L.sy - L.h / 2, b: L.sy + L.h / 2 });
    });
  },
  // where the name of a door may stand when its own place, outside the wall, is taken, as [px across, px down], the nearest first: along its wall and further out before it comes in, over the pens last
  nmDoor(L) {
    const rm = this.flRm && this.flRm(), p = L.local; if (!rm || rm.r.id !== L.roomId || !p) return []; const cps = this.cornersOf(rm.r), P = [p.x - rm.X0, rm.Z0 - p.z]; let b = null;
    cps.forEach((a, i) => { const c = cps[(i + 1) % cps.length], n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = [(c[0] - a[0]) / n, (c[1] - a[1]) / n], w = Math.max(0, Math.min(n, (P[0] - a[0]) * t[0] + (P[1] - a[1]) * t[1])), q = [P[0] - a[0] - t[0] * w, P[1] - a[1] - t[1] * w], d = Math.hypot(q[0], q[1]); if (!b || d < b.d) b = { d: d, t: t, n: d > 0.01 ? [q[0] / d, q[1] / d] : [0, 1] }; });
    const S = (x, z) => this.flS(this.wpos(rm, x, p.y, z).clone()), o = S(p.x, p.z), px = (q) => { const e = S(p.x + q[0], p.z - q[1]); return [e.x - o.x, e.y - o.y]; }, a = px(b.t), n = px(b.n), la = Math.hypot(a[0], a[1]) || 1, ln = Math.hypot(n[0], n[1]) || 1, wall = b.d * ln - 14, out = [];
    [0, 18, -18, 32, -32, 46, -46, 60, -60, 74, -74, 90, -90, 110, -110].forEach((s) => [0, 14, 26, 38, 52, -14, -26, -38, -52, -66].forEach((t) => { if (s || t) out.push([a[0] / la * s + n[0] / ln * t, a[1] / la * s + n[1] / ln * t, Math.abs(s) + Math.abs(t) + (-t > wall ? 150 : 0)]); }));
    return out.sort((x, y) => x[2] - y[2]);
  },
  nmRev(rooms, taken, ways) { return rooms.map((r) => r.id + r.L.text + Math.round(r.x) + ',' + Math.round(r.y) + (r.pin ? '*' : '') + (r.low ? '-' : '')).join() + '|' + taken.map((t) => Math.round(t.l) + ',' + Math.round(t.t) + ',' + Math.round(t.r)).join() + '|' + ways.length; }
});
