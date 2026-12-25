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
  put.forEach((u) => { if (u) out[R[u.i].id] = { f: u.f, p: u.p, x: u.x, y: u.y, line: u.line, c: u.c }; });
  return out;
};
// a name on two lines, as even as its words let it; '' when it is one word, or when all that would go below is a number
const nameTwo = (t) => {
  const w = String(t).trim().split(/\s+/); if (w.length < 2) return ''; let b = null;
  for (let i = 1; i < w.length; i++) { const p = w.slice(0, i).join(' '), q = w.slice(i).join(' '); if (/^\S*\d\S*$/.test(q) && w.length === 2) continue; const m = Math.max(p.length, q.length); if (!b || m < b.m) b = { m: m, t: [p, q] }; }
  return b ? b.t : '';
};
Object.assign(Component.prototype, {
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
  nmDraw(L, n) {
    const ex = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), key = [n.f, n.cmp ? 1 : 0, n.top ? 1 : 0, L.text, L.texts[2], L.tagL, n.line ? n.p + n.line.map(Math.round).map((v, i) => v - Math.round(i % 2 ? n.y : n.x)).join() : ''].join('|');
    const z = this.nmSize(L, n.f, n.cmp), was = L.nm; L.nm = n; L.w = z[0]; L.h = z[1]; L.sx = n.x; L.sy = n.y; L.variant = -1;
    if (L.nmK === key && was) return; L.nmK = key;
    let h = n.cmp ? '' : this.tagSvg('room', 'margin-right: 5px; opacity: 0.65'); h += n.f === 'two' ? nameTwo(L.texts[0]).map((t) => '<span style="display:block">' + ex(t) + '</span>').join('') : '<span>' + ex(this.nmText(L, n.f)) + '</span>';
    // the line to a room its name stands beside, with a dot on the room
    if (n.line) { const l = n.x - z[0] / 2 + 1, t = n.y - z[1] / 2 + 1, [x0, y0, x1, y1] = n.line, v = Math.abs(x0 - x1) < 1; h += '<i style="position:absolute; pointer-events:none; background:#5B665F; left:' + (Math.min(x0, x1) - l - (v ? 0.5 : 0)) + 'px; top:' + (Math.min(y0, y1) - t - (v ? 0 : 0.5)) + 'px; width:' + (v ? 1 : Math.abs(x1 - x0)) + 'px; height:' + (v ? Math.abs(y1 - y0) : 1) + 'px"></i><i style="position:absolute; pointer-events:none; width:4px; height:4px; border-radius:2px; background:#5B665F; left:' + (x0 - l - 2) + 'px; top:' + (y0 - t - 2) + 'px"></i>'; }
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
      if ((!n || n.f === 'tag' || n.f === 'mini') && (hov || sel(L.roomId))) { const z = this.nmSize(L, 'whole', cmp), x = Math.max(6 + z[0] / 2, Math.min(W - 6 - z[0] / 2, n ? n.x : r.x)); this.nmDraw(L, { f: 'whole', p: 'h', x: x, y: n ? n.y : r.y, line: null, cmp: cmp, top: true }); } else this.nmDraw(L, { f: n.f, p: n.p, x: n.x, y: n.y, line: n.line, cmp: cmp, top: hov });
      L.vis = true; placed.push({ l: L.sx - L.w / 2, r: L.sx + L.w / 2, t: L.sy - L.h / 2, b: L.sy + L.h / 2 });
    });
  },
  nmRev(rooms, taken, ways) { return rooms.map((r) => r.id + r.L.text + Math.round(r.x) + ',' + Math.round(r.y) + (r.pin ? '*' : '') + (r.low ? '-' : '')).join() + '|' + taken.map((t) => Math.round(t.l) + ',' + Math.round(t.t) + ',' + Math.round(t.r)).join() + '|' + ways.length; }
});
