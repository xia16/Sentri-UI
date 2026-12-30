// view.r9.js: round 9 for View (Home > Farm view, not Edit layout). Pasted into ActLayout3JS.dc.html between
// "// VIEW-R9-BEGIN" and "// VIEW-R9-END" by tools/r9_view_patch.cjs, which also adds the few one-line hooks that call it.
//  V1  labels that cannot be read or do not fit are not shown, in View and in Edit layout: one order (what you touch,
//      names, lane letters and doors, devices, the rooms around, pen codes), a little give so nothing flickers
//  V2  the room you are in shows the pen kit's own models at View's close zoom, the floor tinted by what the pen holds
//  V3  the pigs (pigs.module.js) stand in those models: view.pens.js; pigs never show in Edit layout
Object.assign(Component.prototype, {
  // ---------- when ----------
  vwOn(u) { return this.vOn(u); },
  // View's close look: the pen models come in at the zoom Edit layout shows its models (27, back out at 23); in a room with a few large pens from
  // further away, or the sows in their stalls would lie on a bare floor
  vwNear() { if (!this.cam || !this.ppm) return false; if (this.gpS && this.gpS()) return (this.vwNr = true); const k = this.ppm(), rm = this.pkRoom && this.rooms ? this.rooms.find((r) => r.id === this.pkRoom) : null, f = rm && rm.pens.length <= 16 ? 0.42 : 1; this.vwNr = this.vwNr ? k > 23 * f : k >= 27 * f; return this.vwNr; },

  // Farm view: what a click opened or closed moves the map, and the second click of a double click would fall on what lies there then. True for that second one, which does nothing.
  // (while pens are picked nothing moves, and every click counts)
  vwTwice(e, tap) {
    const O = this.ovOn && this.ovOn() ? this.ovS() : {}, F = this.flyIn, now = performance.now(); if (!this.vOn() || (!tap && !e.detail) || O.selecting || O.picking || this.ui().sm) return false;
    if (F && now < F.until && Math.hypot(e.screenX - F.x, e.screenY - F.y) <= 12) return true; this.flyIn = { x: e.screenX, y: e.screenY, until: now + 600 }; return false;
  },

  // ---------- V1: labels ----------
  // which labels to show: items [{ key, rank, r: {l,t,r,b}, pin, was, edge }] in any order; returns the keys to show.
  // Lower rank first; a label shown last time keeps its place with 1 px to spare, a new one needs 6 px (no flicker);
  // a label with edge set that is not wholly on the board is not shown.
  vwPick(items, W, H) {
    const out = new Set(), placed = [];
    const hit = (a, m) => placed.some((b) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m * 0.5 && a.b > b.t - m * 0.5);
    const order = items.slice().sort((a, b) => (a.pin === b.pin ? 0 : a.pin ? -1 : 1) || a.rank - b.rank || (a.was === b.was ? 0 : a.was ? -1 : 1) || (a.i || 0) - (b.i || 0));
    order.forEach((it) => {
      const r = it.r;
      if (it.edge && (r.l < 2 || r.t < 2 || r.r > W - 2 || r.b > H - 2)) return;
      if (!it.pin && hit(r, it.was ? 1 : 6)) return;
      placed.push(r); out.add(it.key);
    });
    return out;
  },
  // the lane letters of the room that is edited: a lane is moved by its letter, so letters that touch step apart (at most 'far' px from their own
  // place) and, where that is not enough, some go: never the first of 'keep' (the lane in hand, picked or last moved). Pure.
  // items [{ x, y, w, h, was, keep }]; returns for each its [dx, dy], or null when it does not show
  vwApart(items, far) {
    const n = items.length, gone = new Array(n).fill(false);
    // (before one goes, all of them once more a little closer to each other)
    for (let round = -1; round < n; round++) {
      const at = items.map((q) => [q.x, q.y]), need = (a, b) => (round >= 0 && !gone.some(Boolean) || (a.was && b.was) ? 2 : 7), hit = (i, j) => { const a = items[i], b = items[j], m = need(a, b), ox = (a.w + b.w) / 2 + m - Math.abs(at[i][0] - at[j][0]), oy = (a.h + b.h) / 2 + m / 2 - Math.abs(at[i][1] - at[j][1]); return ox > 0.01 && oy > 0.01 ? [ox, oy] : null; };
      for (let k = 0; k < 60; k++) {
        let any = false;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (gone[i] || gone[j]) continue; const o = hit(i, j); if (!o) continue; any = true;
          let dx = items[j].x - items[i].x, dy = items[j].y - items[i].y; const l = Math.hypot(dx, dy); if (l < 1) { dx = 1; dy = 0; } else { dx /= l; dy /= l; }
          const t = Math.min(Math.abs(dx) > 0.05 ? o[0] / Math.abs(dx) : 1e9, Math.abs(dy) > 0.05 ? o[1] / Math.abs(dy) : 1e9), a = items[i].keep ? 0 : items[j].keep ? 1 : 0.5;
          at[i][0] -= dx * t * a; at[i][1] -= dy * t * a; at[j][0] += dx * t * (1 - a); at[j][1] += dy * t * (1 - a);
        }
        if (!any) break;
      }
      const bad = items.map((q, i) => { if (gone[i]) return -1; let c = Math.hypot(at[i][0] - q.x, at[i][1] - q.y) > far ? 1 : 0; for (let j = 0; j < n; j++) if (j !== i && !gone[j] && hit(Math.min(i, j), Math.max(i, j))) c++; return c; });
      if (!bad.some((c) => c > 0)) return items.map((q, i) => (gone[i] ? null : [at[i][0] - q.x, at[i][1] - q.y])); if (round < 0) continue;
      // (the one that goes: not the kept one, rather one that did not show before, then the one in most trouble, then the later letter)
      let out = -1; bad.forEach((c, i) => { if (c < 0 || items[i].keep || (c === 0 && !bad.every((x, k) => x <= 0 || items[k].keep))) return; if (out < 0) { out = i; return; } const a = items[i], b = items[out]; if ((a.was ? 1 : 0) !== (b.was ? 1 : 0) ? !a.was : bad[i] !== bad[out] ? bad[i] > bad[out] : true) out = i; });
      if (out < 0) break; gone[out] = true;
    }
    return items.map((q, i) => (gone[i] ? null : [0, 0]));
  },
  // the lane whose letter is never in the way: the one in hand, else the picked one, else the one that was moved last
  vwLaneKept(u) { const F = this.FL; if (!F || !this.flowOn || !this.flowOn(u)) return -1; return F.mv ? F.mv.lane : F.sel ? F.sel.lane : F.mvd && F.mvd.room === u.roomId ? F.mvd.lane : -1; },
  vwLetters(cands, u, roomView) {
    if (!this.FLOWMODE || !roomView) return;
    const ls = cands.filter((L) => L.vis && L.kind === 'lane' && !(L.ltOk && this.flowOn(u)) && L.roomId === u.roomId), kept = this.vwLaneKept(u); if (ls.length < 2) return;
    const its = ls.map((L) => ({ x: L.sx, y: L.sy, w: L.w, h: L.h, was: !!L.vwWas, keep: L.lane === kept })), was = its.some((q) => q.was);
    let show = ls.map(() => true);
    // (nine to fourteen lanes: all of them have a letter when they fit a little further apart)
    const all = ls.length > 8 && ls.length < 15 ? this.vwApart(its, 48) : [];
    // a hall with very many rows: every second, third ... letter, as many as have space
    if (ls.length > 8 && !(all.length && all.every(Boolean))) { const by = ls.map((L, i) => i).sort((a, b) => ls[a].lane - ls[b].lane), m = was ? 0 : 4, hits = (a, b) => Math.abs(its[a].x - its[b].x) < (its[a].w + its[b].w) / 2 + m && Math.abs(its[a].y - its[b].y) < (its[a].h + its[b].h) / 2 + m; const st = [1, 2, 3, 4, 6, 8, 12].find((q) => { const k = by.filter((x, i) => i % q === 0); return !k.some((x, i) => i && hits(x, k[i - 1])); }) || 12; by.forEach((x, i) => { show[x] = i % st === 0 || its[x].keep; }); }
    // (one would go because the kept letter does not give way: with no lane in the hand it does too, when all of them have a place then)
    const on = ls.map((L, i) => i).filter((i) => show[i]), t0 = this.vwApart(on.map((i) => its[i]), 26), t1 = t0.every(Boolean) || (this.FL && this.FL.mv) ? t0 : this.vwApart(on.map((i) => Object.assign({}, its[i], { keep: false })), 26), t2 = t1.every(Boolean) || (on.length > 8 && on.length < its.length) ? t1 : this.vwApart(on.map((i) => its[i]), 48), to = t2.every(Boolean) ? t2 : t0; // (t2: a narrow room, the letters fan out before one of them goes)
    ls.forEach((L, i) => { const k = on.indexOf(i), d = k < 0 ? null : to[k]; if (!d) { L.vis = false; return; } L.sx += d[0]; L.sy += d[1]; });
  },
  // Farm view: the warning signs of the first pens stand on the letters of the lanes when the room is seen from its far end. The letters are read as a set: the row of them takes one step,
  // away from the pens along the lanes, to where no sign, bar or door lies on them (50 px at most: further out they stand by other lanes, beyond the wall; then rather in, over their own first pens). The letter of a lane across the room, or behind another one, steps by itself
  vwRowAside(cands, rectOf, under, proj, u, roomView) {
    if (!this.FLOWMODE || !roomView || !this.IP || this.flowOn(u)) return; const own = (k) => cands.filter((L) => L.vis && L.kind === k && L.roomId === u.roomId), ls = own('lane'), signs = own('flag').concat(own('cam')).map(rectOf); if (!ls.length || !signs.length) return;
    const doors = own('door').map(rectOf), touch = (a, l, m) => l.filter((b) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m / 2 && a.b > b.t - m / 2).length, g = ls[0].rm.gm.lanes, first = {};
    this.labels.forEach((L) => { if (L.kind === 'pen' && L.roomId === u.roomId && L.pen && L.pen.shape == null && !(first[L.pen.lane] && first[L.pen.lane].pen.j < L.pen.j)) first[L.pen.lane] = L; });
    const row = (L) => { const ln = !L.isEnd && g[L.lane]; return !!ln && !ln.voff; }, at = (L, d) => { const q = rectOf(L); return { l: q.l + d[0], r: q.r + d[0], t: q.t + d[1], b: q.b + d[1] }; };
    [ls.filter(row)].concat(ls.filter((L) => !row(L)).map((L) => [L])).forEach((set) => {
      if (!set.some((L) => touch(rectOf(L), signs, 7))) return; const way = [0, 0], rest = ls.filter((L) => set.indexOf(L) < 0).map(rectOf);
      set.forEach((L) => { const p = first[L.lane]; if (!p) return; const q = p.pos.clone(); q.y = L.pos.y; const a = proj(L.pos.clone()), b = proj(q), n = Math.hypot(a.x - b.x, a.y - b.y); if (n > 1) { way[0] += (a.x - b.x) / n; way[1] += (a.y - b.y) / n; } });
      const n = Math.hypot(way[0], way[1]); if (n < 0.1) return; let best = null, cost = 1e9, step = 0;
      for (const s of [0, 12, 18, 24, 32, 40, 50, -14, -24, -36, -50, -66]) { const d = [way[0] / n * s, way[1] / n * s], c = set.reduce((k, L) => { const r = at(L, d); return k + touch(r, signs, 7) * 10 + (under(r) || r.l < 4 || r.t < 4 || r.r > this.W - 4 || r.b > this.H - 4 ? 30 : 0) + touch(r, doors.concat(rest), 5) * 5; }, 0) + (s < 0 ? 4 : 0) + Math.abs(s) / 1000; if (c < cost) { cost = c; best = d; step = s; } if (c < 1) break; }
      set.forEach((L) => { L.sx += best[0]; L.sy += best[1]; });
      // (no step is free for all of them: the one a sign still lies on goes on by itself, no further than the row may, or it would be left out)
      if (set.length > 1) set.filter((L) => touch(rectOf(L), signs, 7)).forEach((L) => { const no = doors.concat(ls.filter((q) => q !== L).map(rectOf)), s = [0, 12, 24, 36, 50, -14, -24, -36, -50, -66].sort((a, b) => Math.abs(a - step) - Math.abs(b - step)).find((s) => { const r = at(L, [way[0] / n * (s - step), way[1] / n * (s - step)]); return !touch(r, signs, 7) && !touch(r, no, 5) && !under(r) && r.l > 4 && r.t > 4 && r.r < this.W - 4 && r.b < this.H - 4; }); if (s != null) { L.sx += way[0] / n * (s - step); L.sy += way[1] / n * (s - step); } });
    });
  },
  // Farm view, a room is open: the name of a room beside it stands on the part of it that is seen when its middle is out of the picture, under a card or under a bar.
  // Gives a function that puts one label there and says whether it has a place; null while a pen or a task is open: that is about one place
  vwBeside(u) {
    const O = this.ovOn(u) ? this.ovS() : {}; if ((u.psel || []).length === 1 || (this.gpS && this.gpS()) || (O.focus && O.panel)) return null; const T = this.T, I = this.insets(u), W = this.W, H = this.H, F = { l: 8, t: I.t - 8, r: W - Math.max(8, I.r - 20), b: H - I.b + 8 }, ground = (id) => { const f = ((this.Dv().room[id] || {}).fp) || {}, P = f.p || [f]; return (x, z) => P.some((q) => x * 100 >= q.x0 && x * 100 <= q.x1 && z * 100 >= q.z0 && z * 100 <= q.z1); }, own = ground(u.roomId); if ( F.r - F.l < 80 || F.b - F.t < 80) return null;
    const flat = new T.Plane(new T.Vector3(0, 1, 0), -this.Y.YS), v = new T.Vector2(), p = new T.Vector3(), at = (x, y) => { this.ray.setFromCamera(v.set(x / W * 2 - 1, 1 - y / H * 2), this.camera); return this.ray.ray.intersectPlane(flat, p) ? { x: x, y: y, gx: p.x - this.off.x, gz: p.z - this.off.z } : null; }; let grid = null;
    return (L, want) => {
      const w = (L.ws && L.ws[0] && L.ws[0][0]) || 130, h = (L.ws && L.ws[0] && L.ws[0][1]) || 36, fits = (x, y) => x - w / 2 >= F.l && x + w / 2 <= F.r && y - h / 2 >= F.t && y + h / 2 <= F.b; if (want && fits(L.sx, L.sy)) return true;
      if (!grid) { grid = []; for (let y = F.t + 10; y <= F.b; y += 20) for (let x = F.l + 10; x <= F.r; x += 20) { const q = at(x, y); if (q) grid.push(q); } }
      const f = ground(L.roomId), seen = grid.filter((q) => f(q.gx, q.gz)); if (seen.length < 12) return want;
      const mx = seen.reduce((a, q) => a + q.x, 0) / seen.length, my = seen.reduce((a, q) => a + q.y, 0) / seen.length, clear = (x, y) => fits(x, y) && [-1, 0, 1].every((i) => [-1, 1].every((j) => { const q = at(x + i * (w / 2 + 6), y + j * (h / 2 + 6)); return !q || !own(q.gx, q.gz); }));
      const m = at(mx, my), q = m && f(m.gx, m.gz) && clear(mx, my) ? m : seen.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my)).find((a) => clear(a.x, a.y)); if (!q) return want;
      L.sx = q.x; L.sy = q.y; return true;
    };
  },
  // while a walkway across is being placed the two pens it goes between always show their numbers, one on either side of the line
  vwXw(L) { const F = this.FL; if (!F || !F.xw || F.xw.lane !== L.pen.lane) return false; const n = F.xw.hv != null ? F.xw.hv : F.xw.n; return L.pen.j === n - 1 || L.pen.j === n; },
  vwXwSides(cands, u, roomView) {
    if (!roomView || !this.FL || !this.FL.xw) return; const q = cands.filter((L) => L.vis && L.kind === 'pen' && L.roomId === u.roomId && this.vwXw(L)); if (q.length !== 2) return;
    const a = q[0], b = q[1], n = Math.hypot(b.sx - a.sx, b.sy - a.sy); if (n < 0.5) return; const dx = (b.sx - a.sx) / n, dy = (b.sy - a.sy) / n, mx = (a.sx + b.sx) / 2, my = (a.sy + b.sy) / 2;
    [[a, -1], [b, 1]].forEach((x) => { const L = x[0], far = Math.min(L.w / 2 / Math.max(Math.abs(dx), 0.01), L.h / 2 / Math.max(Math.abs(dy), 0.01)) + 8; if (far > n / 2) { L.sx = mx + dx * far * x[1]; L.sy = my + dy * far * x[1]; } });
  },
  vwRank(L, u, roomView) {
    const k = L.kind, own = roomView && L.roomId === u.roomId;
    if (k === 'pen' && own && L.pen && (this.vwXw(L) || L.fcUp)) return 0;
    if (k === 'pen' && own && L.pen && this.tkLabel && this.tkLabel(L, roomView, u) === true) return 0;
    if (k === 'lane' && own && this.vwLaneKept(u) === L.lane) return 0;
    if (k === 'door' && own && this.FL && this.FL.pk && this.FL.pk.k === 'door' && this.FL.pk.i === L.door) return 0;
    // (a pen code's "on" is only its larger look: it is pinned when it is hovered or picked)
    if ((L.on && k !== 'pen') || L.hot || k === 'ghost' || k === 'ground' || k === 'gm' || k === 'flag' || k === 'cam' || k === 'tick' || k === 'pend' || k === 'corner' || k === 'mid' || k === 'plus') return 0;
    if (k === 'zone' || k === 'sec') return 1;
    if (k === 'room') return roomView ? 6 : this.IP && L.roomId === this.hoverRoom ? 0 : 1; // (one without a place shows its name while it is pointed at)
    if (k === 'lane') return own ? 2 : 5;
    if (k === 'door') return own ? 3 : 5;
    if (k === 'device' || k === 'odev') return own ? 4 : 5;
    if (k === 'space') return own ? 4 : 6;
    if (k === 'nopens' || k === 'drop') return 6;
    // (a pen with a warning always says which one it is)
    if (k === 'pen' && this.vwSigned(L)) return 2;
    if (k === 'pen') return this.IP && this.vwFew(L) ? 6.5 : L.pen && (L.pen.jr === 0 || L.vwEnd) ? 7 : 8;
    return 6;
  },
  // the last pass of placeLabels: hides what does not fit, never shows what the earlier passes hid
  vwDeclutter(cands, rectOf, u, roomView) {
    if (!this.FLOWMODE) return;
    const W = this.W, H = this.H, items = [], byKey = new Map();
    // a room's lane letters are read as a set: when two of them touch, none of them shows
    const lanes = {};
    // (in the open room they have stepped apart already: vwLetters)
    cands.forEach((L) => { if (L.vis && L.kind === 'lane' && !L.on && !(roomView && L.roomId === u.roomId)) (lanes[L.roomId] = lanes[L.roomId] || []).push(L); });
    Object.keys(lanes).forEach((rid) => {
      const ls = lanes[rid], rs = ls.map(rectOf), m = ls.some((L) => L.vwWas) ? 0 : 4;
      const touch = rs.some((a, i) => rs.some((b, j) => j > i && a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m));
      if (!touch) return;
      // a hall with very many rows, in the room itself: every second, third ... letter, as many as have space
      const by = roomView && rid === u.roomId && ls.length > 8 ? ls.map((L, i) => ({ L: L, r: rs[i] })).sort((p, q) => p.L.lane - q.L.lane) : null;
      for (const st of by ? [2, 3, 4, 6, 8, 12] : []) {
        const k = by.filter((q, i) => i % st === 0); if (k.some((p, i) => i && p.r.l < k[i - 1].r.r + m && p.r.r > k[i - 1].r.l - m && p.r.t < k[i - 1].r.b + m && p.r.b > k[i - 1].r.t - m)) continue;
        by.forEach((q, i) => { if (i % st) q.L.vis = false; }); return;
      }
      ls.forEach((L) => { L.vis = false; });
    });
    cands.forEach((L, i) => {
      if (!L.vis) return;
      // while a new lane is placed, a lane's letter under one of the + spots steps aside (its pens still carry it)
      if (L.kind === 'door' && this.FL && this.FL.add === 'lane' && this.FL.dots) { const b = rectOf(L); if (this.FL.dots.some((d) => d.x > b.l - 34 && d.x < b.r + 34 && d.y > b.t - 24 && d.y < b.b + 24)) { L.vis = false; return; } }
      if (L.kind === 'lane' && this.FL && this.FL.add === 'lane' && this.FL.dots) { const b = rectOf(L); if (this.FL.dots.some((d) => d.x > b.l - 20 && d.x < b.r + 20 && d.y > b.t - 20 && d.y < b.b + 20)) { L.vis = false; return; } }
      if (L.kind === 'pen' && L.pen) { const n = this.vwRunN ? this.vwRunN(L) : 0; L.vwEnd = n > 0 && L.pen.jr === n - 1; }
      const rank = L.kind === 'room' && L.nm ? 0 : this.vwRank(L, u, roomView), pin = rank === 0 || !!L.dvPin || (roomView && L.kind === 'lane' && L.roomId === u.roomId && !!L.ltOk && this.flowOn(u)) || (L.kind === 'device' && !!this.ovDevWant && this.ovDevWant(L)); // (the names on the farm have found their places already)
      // pen codes of a run whose pens are only a few pixels apart say nothing: none of them shows (in the room that is edited only the first, the last and every fifth are there)
      if (!pin && L.kind === 'pen' && L.pen && this.vwStr && !(roomView && L.roomId === u.roomId && this.flowOn && this.flowOn(u))) { const px = this.vwStr[L.roomId + ':' + L.pen.lane + ':' + L.pen.run + '|p']; if (px != null && px < (L.vwWas ? 5.5 : 6.5)) { L.vis = false; return; } }
      // what you hover or picked, names (they slide in) and the ghost stay even at the edge; the rest show whole or not at all
      const edge = !(L.kind === 'zone' || L.kind === 'sec' || L.kind === 'ghost' || L.kind === 'ground' || L.kind === 'gm' || L.hot || (L.on && L.kind !== 'pen'));
      let r0 = rectOf(L); if ((L.kind === 'door' || L.dvPin) && this.FLOWMODE && this.flowOn && this.flowOn(u) && L.h >= 44) r0 = { l: r0.l + 9, r: r0.r - 9, t: r0.t + 9, b: r0.b - 9 }; // (its touch edge is not seen: the name makes way only where the name itself would lie on another)
      items.push({ key: L.key, rank: rank, r: r0, pin: pin, was: !!L.vwWas || (roomView && L.kind === 'lane' && L.roomId === u.roomId), /* (the letters of the open room have stepped apart: vwLetters) */ edge: edge, i: i });
      byKey.set(L.key, L);
    });
    const keep = this.vwPick(items, W, H);
    byKey.forEach((L, k) => {
      const on = keep.has(k);
      if (!on) L.vis = false;
      // a label that comes back fades in (only when it comes back: nothing runs while it stays)
      else if (!L.vwWas && !L.shown && L.el.animate && L.kind !== 'ghost') { try { L.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); } catch (e) { /* ignore */ } }
    });
    this.labels.forEach((L) => { L.vwWas = !!L.vis; });
  },
  vwSigned(L) { return !!L.pen && !!this.IP && !!((this.IP.cell[L.roomId] || {})[L.pen.code] || {}).flag; },
  // how many px a point of the screen is from a pen there (its corners), 0 on it
  vwFar(c, x, y) { return this.inPoly(c, x, y) ? 0 : Math.min(...c.map((a, i) => { const b = c[(i + 1) % c.length], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y); })); },
  // the number of a pen with a warning steps aside from the sign, which stood on it, to beside it, and stays there under the pointer
  vwSignNo(cands, rectOf, under, ctrl) {
    // (the view came nearer or turned, as it does when the pen is opened, and the number would lie on a sign there: it looks for its place anew)
    const signs = cands.filter((L) => L.vis && L.kind === 'flag').map(rectOf), got = ctrl.concat(signs), at = [[0, 0]]; [8, 14, 20, 26, 32, 38].forEach((d) => [[0, d], [-d, 0], [d, 0], [0, -d], [-d, d], [d, d], [-d, -d], [d, -d]].forEach((q) => at.push(q))); at.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    // (a place on the pen of another number is taken last: C4 beside D4 reads as that pen. Nearer to a pen of another lane it never stands: B17 at lane C was not true. No place at all: the number waits for the pointer)
    const mine = (L) => { const p = L.pen; if (!p || p.shape != null || !L.rm) return () => true; const S = (x, z) => { const s = this.wpos(L.rm, x, this.Y.YF, z).clone().project(this.camera); return [(s.x + 1) * this.W / 2, (1 - s.y) * this.H / 2]; }, box = (q) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => S(q.x + k[0] * q.sx / 2, q.z + k[1] * q.sz / 2)), near = L.rm.pens.filter((q) => q !== p && Math.abs(q.x - p.x) < (q.sx + p.sx) / 2 + 4 && Math.abs(q.z - p.z) < (q.sz + p.sz) / 2 + 4).map(box), own = box(p); const his = p.lane == null ? [] : L.rm.pens.filter((q) => q.lane !== p.lane && Math.abs(q.x - p.x) < 12 && Math.abs(q.z - p.z) < 12).map(box); return (far) => { const d = this.vwFar(own, L.sx, L.sy); return !d || !(far ? his : near).some((q) => this.vwFar(q, L.sx, L.sy) < d); }; };
    cands.filter((L) => L.vis && L.kind === 'pen' && this.vwSigned(L)).forEach((L) => { const ox = L.sx, oy = L.sy, was = L.hot && L.aside, on = mine(L); if (was) { L.sx += was[0]; L.sy += was[1]; } const q0 = rectOf(L), lies = was && signs.some((b) => q0.l < b.r - 2 && q0.r > b.l + 2 && q0.t < b.b - 2 && q0.b > b.t + 2); if (lies) { L.sx = ox; L.sy = oy; } if (was && !lies) { /* where it stood */ } else if (![true, false].some((own) => at.some((d) => { L.sx = ox + d[0]; L.sy = oy + d[1]; const q = rectOf(L); return !under(q) && !got.some((b) => q.l < b.r + 6 && q.r > b.l - 6 && q.t < b.b + 5 && q.b > b.t - 5) && on(!own); }))) { L.sx = ox; L.sy = oy; if (!L.hot) { L.vis = false; return; } } L.aside = [L.sx - ox, L.sy - oy]; got.push(rectOf(L)); });
  },
  // the first and the last number of a row step a little aside from the name of a space, beside their own pen: a space narrower than its name took the number of the pen beside it away.
  // Returns whether such a name lies there (one that goes itself, under a mark, does not count)
  vwSpaceNo(cands, rectOf, under, ctrl, u) {
    const hit = (q, l) => l.some((b) => q.l < b.r + 6 && q.r > b.l - 6 && q.t < b.b + 3 && q.b > b.t - 3), own = (k) => cands.filter((L) => L.vis && L.kind === k && L.roomId === u.roomId), sp = own('space').map(rectOf).filter((q) => !hit(q, ctrl)), on = (q) => hit(q, sp); if (!sp.length) return on;
    own('pen').filter((L) => L.pen && L.pen.shape == null && (L.pen.jr === 0 || L.pen.jr === this.vwRunN(L) - 1) && on(rectOf(L)) && !hit(rectOf(L), ctrl)).forEach((L) => { const ox = L.sx, oy = L.sy, p = L.pen, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => { const s = this.flS(this.wpos(L.rm, p.x + k[0] * p.sx / 2, this.Y.YF, p.z + k[1] * p.sz / 2).clone()); return [s.x, s.y]; }); if (!(this.flPenAside(L) || []).some((d) => { L.sx = ox + d[0]; L.sy = oy + d[1]; const q = rectOf(L); return this.vwFar(C, L.sx, L.sy) < 12 && !this.flPenLost(L, L.sx, L.sy) && !on(q) && !under(q) && !hit(q, ctrl); })) { L.sx = ox; L.sy = oy; } }); return on;
  },
  vwFew(L) { return !!L.pen && (L.pen.shape != null || this.vwRunN(L) < 3); },
  vwRunN(L) {
    const rm = L.rm; if (!rm || !L.pen) return 0;
    const key = L.pen.lane + ':' + L.pen.run + ':' + L.pen.end;
    if (rm.vwRunP !== rm.pens) { rm.vwRunP = rm.pens; rm.vwRunC = {}; }
    const c = rm.vwRunC;
    if (c[key] == null) c[key] = rm.pens.filter((p) => p.lane === L.pen.lane && p.run === L.pen.run && p.end === L.pen.end).length;
    return c[key];
  },
  // pen code stride with a little give: a finer stride only when it clearly fits, a coarser one only when it clearly does not
  vwStrideOf(key, pitch, need) {
    const ks = [1, 2, 5, 10, 25, 50], fresh = ks.find((k) => k * pitch >= need) || 100;
    const S = this.vwStr || (this.vwStr = {}), prev = S[key];
    let s = fresh;
    // (while the camera flies by itself there is nothing to flicker: where it comes to rest the numbers are the same, wherever it came from)
    if (prev && prev !== fresh && !this.tw) {
      if (prev < fresh && prev * pitch >= need * 0.88) s = prev;
      else if (prev > fresh && fresh * pitch < need * 1.12) s = prev;
    }
    S[key] = s; S[key + '|p'] = pitch;
    return s;
  },

  // ---------- V2: the pen kit's models in View ----------
  // a raised strip or platform given as a block: it is floor, a step high, not a wall
  vwSlab(o) { return /strip|platform|step|floor/i.test(o.name || '') && o.w * o.l > 15000 && !/rail|rack|basket|round/.test(o.shape || ''); },
  // a pen type at its size, as it is shown in View: a solid wall as high as a sow hides the one that lies behind it, so it stands to her knees (and lower for weaners),
  // the walls inside the pen as well; lids, roofs, covers and platforms one can stand under are left out
  vwSpec(t, w, l) {
    const sp = PEN_KIT.specForType(t), W = PEN_KIT.wallsOfSpec(sp), SOLID = (t.uses || []).indexOf('Nursery') >= 0 ? 16 : 28; sp.w = w; sp.l = l; sp.areas = (sp.areas || []).filter((q) => !(q.up >= 60)); sp.areas.forEach((q) => { q.cover = false; if (!q.bars) q.fh = SOLID; }); sp.things = (sp.things || []).filter((q) => !(q.up >= 60) && !/\b(lid|roof|cover)\b/i.test(q.name || '')); sp.things.forEach((q) => { if (this.vwSlab(q)) q.h = 20; }); (sp.inner || []).forEach((q) => { if (!q.bars) q.h = Math.min(q.h > 0 ? q.h : 100, SOLID); });
    // (a wall inside the pen stands on the ground: on a raised floor it is as much higher, or only a kerb is left of it)
    (sp.inner || []).forEach((q) => { const a = sp.areas.concat(sp.things.filter((o) => this.vwSlab(o)).map((o) => ({ x: o.x, z: o.z, w: o.w, l: o.l, up: 20 }))).find((a) => a.up > 0 && Math.abs(q.x - a.x) < a.w / 2 + 5 && Math.abs(q.z - a.z) < a.l / 2 + 5); if (a && !q.up) q.on = a.up; });
    // bars as well: at their real height they are drawn across the backs of the pigs behind them
    const LOW = 62; sp.wallH = Math.min(sp.wallH || 100, sp.kind !== 'stall' && ['front', 'back', 'left', 'right'].some((k) => W[k] === 'solid') ? SOLID : LOW); (sp.banks || []).forEach((b) => { b.sh = Math.min(b.sh > 0 ? b.sh : 100, LOW); }); (sp.inner || []).forEach((q) => { if (q.bars) q.h = Math.min(q.h > 0 ? q.h : 100, LOW); if (q.on) q.h += q.on; });
    (sp.gates || []).forEach((g) => { g.h = g.kind === 'pop' ? Math.min(g.h > 0 ? g.h : 60, 22) : Math.min(g.h > 0 ? g.h : 100, sp.wallH); }); return sp;
  },
  // one pen type at one size, flattened to parts (geometry, material, the matrices of its copies) plus where its pigs go
  vwTpl(p) {
    const T = this.T, t = this.M().types.find((x) => x.id === p.t) || {}, fr = p.front || [0, 1];
    const depth = fr[0] ? p.sx : p.sz, wide = fr[0] ? p.sz : p.sx, w = Math.max(40, Math.round(wide * 100)), l = Math.max(80, Math.round(depth * 100));
    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.preset || null]) + ':' + w + 'x' + l, C = this.vwCache || (this.vwCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      if (!this.kit2) this.kit2 = PEN_KIT.PenKit(T);
      const sp = this.vwSpec(t, w, l);
      const b = this.kit2.buildPen(sp), by = new Map(), mt = new T.Matrix4(), KM = this.kit2.M || {};
      // seen from above in View, the faint ceiling line and the hanging rods only get in the way of the pigs
      const skip = [KM.ceil, KM.rod, KM.ghost, KM.ghostLn].filter(Boolean), hb = new T.Box3(), hangs = (o) => { hb.setFromObject(o); let g = o; while (g && !g.userData.fid) g = g.parent; return hb.min.y - ((g && g.userData.up) || 0) > (b.T0 || 0) + 62 && !(sp.creep && hb.max.x - hb.min.x < 60); };
      b.root.updateMatrixWorld(true);
      b.root.traverseVisible((o) => {
        if (!o.isMesh || Array.isArray(o.material) || skip.indexOf(o.material) >= 0) return;
        // (nor what hangs over the pigs: pipes, drop feeders)
        if (!o.isInstancedMesh && hangs(o)) return;
        const floor = o.parent === b.root, k = o.geometry.uuid + '|' + o.material.uuid + (floor ? '|f' : '');
        let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], floor: floor }; by.set(k, q); }
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(o.matrixWorld.clone().multiply(mt)); } } else q.ms.push(o.matrixWorld.clone());
      });
      tp = { parts: Array.from(by.values()), geos: b.geos, lay: this.vwLay(b, sp, t), w: w, l: l, floors: {} }; tp.map = this.vwBlocked(b, sp, tp.lay);
    } catch (e) { console.error(e); }
    if (C.size > 60) { C.forEach((v) => { if (v) (v.geos || []).forEach((g) => { try { g.dispose(); } catch (x) { /* ignore */ } }); }); C.clear(); }
    C.set(key, tp); return tp;
  },
  // where the pigs go in one pen, in the kit's own frame (cm; the feed side is +z): a stall or crate each, the warm spot, the feed and the
  // water, the floor made for lying, and what is shut to pigs
  vwLay(b, sp, t) {
    const T = this.T, bx = new T.Box3(), pv = new T.Vector3(), out = { T0: b.T0 || 0, top: (b.T0 || 0) + (sp.kind === 'stall' || ['front', 'back', 'left', 'right'].every((k) => PEN_KIT.wallsOfSpec(sp)[k] !== 'solid') ? 7 : sp.wallH || 34), slots: [], feeds: [], drinks: [], soft: [], shut: [], decks: [], tall: [], race: [], heat: null }, long = [];
    b.root.updateMatrixWorld(true); const F = b.fits || {}, LB = b.labels || {}, box = (g) => { bx.setFromObject(g); return bx.isEmpty() ? null : { x0: bx.min.x, x1: bx.max.x, z0: bx.min.z, z1: bx.max.z }; };
    const slot = (m, back, sl) => { pv.setFromMatrixPosition(m); const d = new T.Vector3(0, 0, 1).transformDirection(m); out.slots.push({ x: pv.x - d.x * back, z: pv.z - d.z * back, dx: d.x, dz: d.z, sl: sl || 0 }); };
    if (sp.kind === 'stall') out.slots.push({ x: 0, z: -6, dx: 0, dz: 1 });
    else if (sp.crate && sp.crate.twin) [-105, 105].forEach((x) => out.slots.push({ x: x, z: -6, dx: 0, dz: 1 }));
    else if (F.crate) slot(F.crate.matrixWorld, 6);
    Object.keys(F).forEach((id) => {
      const g = F[id], n = LB[id]; if (!g) return;
      // a bank of stalls: each stall is one child group, its trough to its own +z
      if (n === 'Stalls') { g.children.forEach((s) => { if (s.type !== 'Group') return; const r = box(s), e = s.matrixWorld.elements, sl = r ? Math.abs(e[8]) * (r.x1 - r.x0) + Math.abs(e[10]) * (r.z1 - r.z0) : 210; slot(s.matrixWorld, 0, sl); if (r) out.shut.push(r); }); return; }
      const r = box(g); if (!r) return;
      if (id === 'creep') out.heat = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
      // (the piglets' nest is theirs; a heat lamp in a pen of weaners is where they lie)
      if (id === 'crate' || (id === 'creep' && (sp.kind === 'farrow' || sp.crate)) || n === 'ESF' || n === 'Separation pen') out.shut.push(r); else if (id === 'creep') out.soft.push(r);
      // what stands high enough to hide a pig that lies behind it
      if (n !== 'Drinker' && n !== 'Area' && n !== 'Gate' && n !== 'Heat lamp' && n !== 'Heat mat' && n !== 'Creep' && !(sp.crate && id === 'crate')) { const h = Math.min(bx.max.y, 230) - out.T0 - (g.userData.up || 0); if (h > 26) out.tall.push(Object.assign({ h: h }, r)); }
      // a long trough has a place every half metre on the sides its troughs are on (across the unit); in a feeding station one sow stands in the race, her head at the box
      const un = g.children[0], ue = un && un.matrixWorld.elements; if (n === 'ESF' && ue) g.children.forEach((u) => { const e = u.matrixWorld.elements, f = (b.fpts || []).filter((q) => q.kind === 'esf').sort((a, c) => Math.hypot(a.x - e[12], a.z - e[14]) - Math.hypot(c.x - e[12], c.z - e[14]))[0]; if (f) { const m = Math.hypot(f.x - e[12], f.z - e[14]) || 1; if (m > 120) out.race.push({ x: f.x, z: f.z, dx: (f.x - e[12]) / m, dz: (f.z - e[14]) / m }); } });
      if (n === 'Feeder' && Math.max(r.x1 - r.x0, r.z1 - r.z0) > 70) { long.push(r); const lx = ue ? Math.abs(ue[0]) > Math.abs(ue[2]) : r.x1 - r.x0 > r.z1 - r.z0, a = lx ? 'x' : 'z', L0 = r[a + '1'] - r[a + '0'], q = Math.max(1, Math.floor(L0 / 48)); for (let i = 0; i < q; i++) [0, 1].forEach((s) => { const t = r[a + '0'] + (i + 0.5) * L0 / q; out.feeds.push(lx ? { x: t, z: s ? r.z1 : r.z0, a: s ? 90 : -90 } : { x: s ? r.x1 : r.x0, z: t, a: s ? 0 : 180 }); }); }
      // (a trough, a feeder, a rack or a basket on the floor is whole: nobody lies in it between its bars)
      const pt = /^p\d+$/.test(id) && t && t.parts ? t.parts[+id.slice(1)] : null, po = (pt && pt.opt) || {}, step = pt && pt.kind === 'thing' && (po.h <= 26 || this.vwSlab(po)) && !po.up && po.w * po.l > 2400;
      if ((n === 'Feeder' && bx.min.y - out.T0 - (g.userData.up || 0) < 60 && bx.max.y - bx.min.y < 200) || (pt && pt.kind === 'thing' && !step && !(po.up >= 60) && !/\b(lid|roof|cover)\b/i.test(po.name || '') && !/rail/.test(po.shape || '') && !/ring|rail|bar$/i.test(po.name || ''))) out.shut.push(r);
      if (n === 'Gate' && po.kind === 'pop') out.tall.push(Object.assign({ h: 24 }, r));
      // (nobody lies down in a doorway)
      if (n === 'Gate' && Math.min(r.x1 - r.x0, r.z1 - r.z0) < 34) out.shut.push(r);
      if (n === 'Drinker') { out.drinks.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }); if (Math.min(r.x1 - r.x0, r.z1 - r.z0) > 45) out.shut.push(r); } // (nobody lies in a water tank)
      if (n === 'Lying kennels' || n === 'Kennel' || n === 'Heat mat') out.soft.push(r);
    });
    ((t && t.parts) || []).forEach((p, i, all) => { const o = p.opt || {}, step = p.kind === 'thing' && (o.h <= 26 || this.vwSlab(o)) && !o.up && o.w * o.l > 2400 && !/round|rail|rack|basket/.test(o.shape || ''); if (p.kind === 'thing' && /\b(lid|roof|cover)\b/i.test(o.name || '')) { out.soft.push({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, z0: o.z - o.l / 2, z1: o.z + o.l / 2 }); return; } if ((p.kind !== 'area' && !step) || !o.w || (p.kind === 'area' && o.up >= 60)) return; const r = { x0: o.x - o.w / 2, x1: o.x + o.w / 2, z0: o.z - o.l / 2, z1: o.z + o.l / 2 }; if (p.kind === 'area' && o.floor && o.floor !== 'out') out.mats = true;
      // (a step or a raised floor is floor, that much higher)
      if (step) { out.decks.push(Object.assign({ up: this.vwSlab(o) ? 20 : o.shape === 'slope' ? o.h / 2 : o.h }, r)); return; } if (o.up > 0 && o.up < 60) out.decks.push(Object.assign({ up: o.up }, r)); else if (o.floor && all.slice(0, i).some((q) => q.kind === 'area' && q.opt && q.opt.floor && !(q.opt.up > 0) && Math.abs(q.opt.x - o.x) < q.opt.w / 2 && Math.abs(q.opt.z - o.z) < q.opt.l / 2)) out.decks.push(Object.assign({ up: 8 }, r)); /* (a floor drawn on another floor lies on it) */ if (o.floor === 'out' || /piglet|control walk|feed(ing)? (walk|passage|alley)/i.test(o.name || '')) out.shut.push(r); else if (o.cover || /^(bed|mat)$/.test(o.floor || '') || /lying|nest|bed|bay|box|sleep/i.test(o.name || '')) out.soft.push(r); });
    // (the last stall of a bank shares its side with the fence: a hand's width off it)
    out.slots.forEach((s) => { const a = Math.abs(s.dx) > Math.abs(s.dz) ? 'z' : 'x', e = (a === 'x' ? sp.w : sp.l) / 2 - Math.abs(s[a]); if (s.sl && e < 31) { s[a] -= Math.sign(s[a]) * (e < 26 ? 2 : 4); if (e < 26) s.slim = true; } }); // (a narrow one: she stands in it)
    (b.fpts || []).forEach((f) => { if (!f.col && f.kind !== 'esf' && !long.some((r) => f.x > r.x0 - 5 && f.x < r.x1 + 5 && f.z > r.z0 - 5 && f.z < r.z1 + 5)) out.feeds.push({ x: f.x, z: f.z }); });
    { const S = PEN_KIT.wallsOfSpec(sp), w2 = sp.w / 2, l2 = sp.l / 2; if (sp.kind !== 'stall') [['front', -w2, l2 - 5, w2, l2], ['back', -w2, -l2, w2, -l2 + 5], ['left', -w2, -l2, -w2 + 5, l2], ['right', w2 - 5, -l2, w2, l2]].forEach((q) => { if (S[q[0]] === 'solid') out.tall.push({ x0: q[1], z0: q[2], x1: q[3], z1: q[4], h: sp.wallH || 34 }); }); }
    return out;
  },
  // what pigs cannot stand on: everything of the pen's model from ankle to back height, sampled onto a grid; stalls, crates and stations whole.
  // b: the built pen (cm), lay: its layout. Gives { w, l, st, nx, nz, blocked } in metres
  vwBlocked(b, sp, lay) {
    const T = this.T, w = sp.w / 100, l = sp.l / 100, st = Math.max(0.05, Math.min(0.1, Math.sqrt(w * l) / 180)), nx = Math.max(1, Math.round(w / st)), nz = Math.max(1, Math.round(l / st)), B = new Uint8Array(nx * nz), U = lay.decks.length ? new Uint8Array(nx * nz) : null, lo = lay.T0 + 13, hi = lay.T0 + 60, top = Math.max(0, ...lay.decks.map((q) => q.up)), KM = this.kit2.M || {}, skip = [KM.ceil, KM.rod, KM.ghost, KM.ghostLn, KM.tint].filter(Boolean);
    const cell = (x, z) => { const i = Math.floor((x / 100 + w / 2) / st), j = Math.floor((z / 100 + l / 2) / st); return i >= 0 && j >= 0 && i < nx && j < nz ? i + nx * j : -1; }, mark = (x, z, y) => { const k = cell(x, z); if (k >= 0 && (y == null || (y >= lo + (U ? U[k] : 0) && y <= hi + (U ? U[k] : 0)))) B[k] = 1; };
    lay.decks.forEach((r) => { for (let x = r.x0 + 1; x < r.x1; x += st * 50) for (let z = r.z0 + 1; z < r.z1; z += st * 50) { const k = cell(x, z); if (k >= 0) U[k] = Math.max(U[k], r.up); } });
    const a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), m = new T.Matrix4(), step = st * 95, bb = new T.Box3();
    b.root.updateMatrixWorld(true);
    b.root.traverseVisible((o) => {
      if (!o.isMesh || Array.isArray(o.material) || skip.indexOf(o.material) >= 0) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
        if (o.isInstancedMesh) { o.getMatrixAt(q, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
        bb.copy(o.geometry.boundingBox).applyMatrix4(m); if (bb.max.y < lo || bb.min.y > hi + top) continue; if (bb.max.x - bb.min.x < st * 100 && bb.max.z - bb.min.z < st * 100) { mark((bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2); continue; }
        for (let i = 0; i < n; i += 3) {
          a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); d.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m);
          const y0 = Math.min(a.y, c.y, d.y), y1 = Math.max(a.y, c.y, d.y); if (y1 < lo || y0 > hi + top) continue;
          const na = Math.max(1, Math.ceil(a.distanceTo(c) / step)), nb = Math.max(1, Math.ceil(Math.max(a.distanceTo(d), c.distanceTo(d)) / step));
          for (let j = 0; j <= nb; j++) for (let k = 0; k <= na; k++) { const v = j / nb, u = k / na * (1 - v), y = a.y + (c.y - a.y) * u + (d.y - a.y) * v; if (y >= lo) mark(a.x + (c.x - a.x) * u + (d.x - a.x) * v, a.z + (c.z - a.z) * u + (d.z - a.z) * v, y); }
        }
      }
    });
    (lay.shut || []).forEach((r) => { for (let x = r.x0; x <= r.x1; x += st * 50) for (let z = r.z0; z <= r.z1; z += st * 50) mark(x, z); });
    return { w: w, l: l, st: st, nx: nx, nz: nz, blocked: B, up: U };
  },
  // the floor top of the models in View, metres above the room floor (they stand just on the flat tiles)
  vwBase() { return this.Y.YF + 0.05; },
  // from the kit's frame (cm) to the room's (m) for pen p: the same pose Edit layout's models use
  vwXf(p) {
    const fr = p.front || [0, 1], th = Math.atan2(fr[0], -fr[1]), c = Math.cos(th), s = Math.sin(th), mx = p.mirror ? -1 : 1;
    const pt = (x, z) => { const a = x * mx / 100, b = z / 100; return { x: p.x + a * c + b * s, z: p.z - a * s + b * c }; };
    const dir = (dx, dz) => { const a = dx * mx; return { x: a * c + dz * s, z: -a * s + dz * c }; };
    return { pt: pt, dir: dir };
  },
  vwKitBuild(rm) {
    const T = this.T, dg = new T.Group(), sets = new Map(), pose = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), sc = new T.Vector3();
    rm.pens.forEach((p, pi) => {
      if (p.shape != null || !p.t) return;
      const tp = this.vwTpl(p); if (!tp) return;
      const fr = p.front || [0, 1];
      let s = sets.get(tp); if (!s) { s = { tp: tp, n: [], m: [] }; sets.set(tp, s); }
      pos.set(p.x, 0, p.z); q.setFromAxisAngle(up, Math.atan2(fr[0], -fr[1])); sc.set(p.mirror ? -0.01 : 0.01, 0.01, 0.01);
      pose.compose(pos, q, sc);
      (p.mirror ? s.m : s.n).push({ P: pose.clone(), pi: pi });
    });
    const mx = new T.Matrix4().makeScale(-1, 1, 1), mt = new T.Matrix4(), floors = [], lamps = [], KM = (this.kit2 || {}).M || {}, white = new T.Color('#FFFFFF');
    sets.forEach((s) => [[s.n, false], [s.m, true]].forEach((pair) => {
      const poses = pair[0], mir = pair[1]; if (!poses.length) return;
      s.tp.parts.forEach((pt) => {
        const im = new T.InstancedMesh(pt.geo, pt.mat, poses.length * pt.ms.length), who = [];
        let i = 0; poses.forEach((o) => pt.ms.forEach((L) => { mt.multiplyMatrices(o.P, L); if (mir) mt.premultiply(mx); im.setMatrixAt(i, mt); who[i] = o.pi; i++; }));
        if (mir) im.scale.set(-1, 1, 1);
        // (a lamp's bulb, its shade and its light on the floor: each pen's own, lit or not, see vwLamps)
        if (pt.mat === KM.lamp || pt.mat === KM.shade || pt.mat === KM.glow) { const off = pt.mat === KM.glow ? null : new T.InstancedMesh(pt.geo, pt.mat === KM.lamp ? KM.lampOff : KM.shadeOff, i), ms = who.map((w, j) => { const m = new T.Matrix4(); im.getMatrixAt(j, m); return m; }); if (off) { off.scale.copy(im.scale); off.frustumCulled = false; off.receiveShadow = true; off.raycast = () => {}; dg.add(off); } lamps.push({ on: im, off: off, who: who, ms: ms }); }
        // the floor carries what the pen holds (the tile's colour); everything else keeps its own
        if (pt.floor) { for (let j = 0; j < i; j++) im.setColorAt(j, white); floors.push({ im: im, who: who }); }
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.raycast = () => {};
        dg.add(im);
      });
    }));
    dg.position.y = this.vwBase(); dg.scale.y = 0.001; dg.visible = false;
    // the frame round a hovered or picked pen rests on its solid walls (on the floor they would hide it); round bars it lies on the floor
    let top = 0; sets.forEach((s) => { top = Math.max(top, s.tp.lay.top || 0); });
    return { group: dg, floors: floors, lamps: lamps, top: top / 100 };
  },
  // a heat lamp that is off is drawn without its light. The card and the picture ask the same place (vdDark)
  vwLamps() {
    const d = this.vwK; if (!d || !d.lamps || !d.lamps.length) return; const dark = this.vdDark(d.rm.id), none = new this.T.Matrix4().makeScale(0, 0, 0);
    d.lamps.forEach((l) => l.who.forEach((pi, j) => { const no = dark.has(d.pens[pi].code); l.on.setMatrixAt(j, no ? none : l.ms[j]); if (l.off) l.off.setMatrixAt(j, no ? l.ms[j] : none); }));
    d.lamps.forEach((l) => { l.on.instanceMatrix.needsUpdate = true; if (l.off) l.off.instanceMatrix.needsUpdate = true; }); this.dirty = true;
  },
  // the floor tint follows the tiles (paintRoom calls this after it colours them)
  vwKitPaint(rm) {
    const d = this.vwK;
    if (!d || d.rm !== rm || !rm.im || !rm.im.instanceColor) return;
    const T = this.T, c = this.vwC1 || (this.vwC1 = new T.Color()), w = this.vwC2 || (this.vwC2 = new T.Color('#FFFFFF'));
    d.floors.forEach((f) => {
      for (let j = 0; j < f.who.length; j++) { rm.im.getColorAt(f.who[j], c); c.lerpColors(w, c, 0.7); f.im.setColorAt(j, c); }
      if (f.im.instanceColor) f.im.instanceColor.needsUpdate = true;
    });
    this.dirty = true;
  },
  vwKitClear() {
    const d = this.vwK; this.vwK = null; this.vwFy = 0;
    if (!d) return;
    d.group.traverse((x) => { if (x.isInstancedMesh) x.dispose(); });
    if (d.group.parent) d.group.parent.remove(d.group);
    if (d.rm && d.rm.quiet) d.rm.quiet.visible = true;
    this.dirty = true;
  },
  // every drawn frame (cheap: nothing is built unless the room or the zoom changes)
  vwTick(u, dt) {
    // (the room was drawn anew while one looks at it: its pigs come back)
    if (this.pkRoom && this.IP && !this.pkLeaving) { const r0 = this.rooms.find((x) => x.id === this.pkRoom); if (r0 && !r0.pg) { this.gpDrop(r0); this.pkRoom = ''; this.pigsEnter(r0.id, true); } }
    if (!this.pkWarmOn && this.IP && this.vwOn(u)) this.pkWarm(); this.pkOne(u); if (this.gpMatS || this.gpMatH) this.gpWide();
    const rm = this.vwOn(u) && u.view === 'room' && this.IP && this.rooms ? this.rooms.find((x) => x.id === u.roomId) : null;
    const want = !!(rm && this.T && this.vwNear());
    let d = this.vwK;
    if (d && (d.rm !== rm || d.pens !== (rm && rm.pens) || d.rm.dead)) { this.vwKitClear(); d = null; }
    if (!d && want) {
      const b = this.vwKitBuild(rm);
      d = this.vwK = { rm: rm, pens: rm.pens, group: b.group, floors: b.floors, lamps: b.lamps, top: b.top, k: 0, e: null };
      rm.g.add(b.group); this.vwKitPaint(rm); this.vwLamps();
    }
    if (!d) return;
    const k0 = d.k, k = want ? Math.min(1, k0 + (dt || 0.016) / 0.36) : Math.max(0, k0 - (dt || 0.016) / 0.28);
    if (k === k0 && d.e != null) return;
    const e = want ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
    d.k = k; d.e = e; d.group.visible = k > 0.002; d.group.scale.y = Math.max(0.001, e); if (d.rm.quiet) d.rm.quiet.visible = e < 0.5;
    // frames round a hovered or picked pen sit on the models' walls while they are up
    const fy = (this.vwBase() + d.top - this.Y.YF - 0.03) * e;
    if (Math.abs(fy - (this.vwFy || 0)) > 0.004 || k === 0 || k === 1) { this.vwFy = fy; this.camLay(rm); if (rm && rm.hlH && this.pkRoom === rm.id) { rm.hlKey = ''; this.syncHl(); } }
    this.dirty = true;
  },

  // (V3, the pigs in the models: view.pens.js)
  // spaces in a lane that are no pens (a store, a wash area): a plain floor with low walls round it, and its name
  vwSpaces(r, g, sps, X0, Z0, loc) {
    const T = this.T, Y = this.Y, K = 0.01, hw = 0.5, t = 0.07; this.vwSpM = this.vwSpM || { f: new T.MeshStandardMaterial({ color: '#DAD7CC', roughness: 1 }), w: new T.MeshStandardMaterial({ color: '#BDB9AC', roughness: 0.95 }) };
    (sps || []).forEach((s, k) => {
      const x = X0 + s.u * K, z = Z0 - s.v * K, sx = s.su * K - 0.04, sz = s.sv * K - 0.04;
      [[x, z, sx, 0.05, sz, 'f'], [x - sx / 2 + t / 2, z, t, hw, sz, 'w'], [x + sx / 2 - t / 2, z, t, hw, sz, 'w'], [x, z - sz / 2 + t / 2, sx, hw, t, 'w'], [x, z + sz / 2 - t / 2, sx, hw, t, 'w']].forEach((b) => {
        const m = new T.Mesh(this.unitBox, this.vwSpM[b[5]]); m.position.set(b[0], Y.YF, b[1]); m.scale.set(b[2], b[3], b[4]); m.receiveShadow = true; m.raycast = () => {}; g.add(m);
      });
      if (!this.rowSpace(r, s.lane)) this.label('space:' + r.id + ':' + k, 'space', s.name, x, Y.YF + 0.3, z, Object.assign({ gx: sx, gz: sz }, loc));
    });
  },
  // a name wider than its space goes on in a second row, and what is still too long ends in dots: beside the name of the next space it was left out
  vwSpaceNames(cands, proj) {
    cands.forEach((L) => {
      if (L.kind !== 'space' || !L.gx) return; const c = L.local, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => proj(this.wpos(L.rm, c.x + k[0] * L.gx / 2, c.y, c.z + k[1] * L.gz / 2).clone())), o = proj(L.pos.clone()); if (!o.ok || q.some((p) => !p.ok)) return;
      const cut = (a, b) => { const l = []; q.forEach((p, i) => { const n = q[(i + 1) % 4]; if ((p[a] > o[a]) !== (n[a] > o[a])) l.push(p[b] + (n[b] - p[b]) * (o[a] - p[a]) / (n[a] - p[a])); }); return l.length > 1 ? Math.max(...l) - Math.min(...l) : 0; }, wide = Math.floor((cut('y', 'x') - 2) / 4) * 4, high = cut('x', 'y');
      const lay = (s) => { L.nmS = s; L.el.style.cssText = this.labelCss('space', false, L); L.w = 0; L.shown = false; return L.el; }, hide = () => { L.el.style.display = 'none'; }; if (!L.w1) { L.w1 = lay('').offsetWidth; L.vwW = ''; hide(); } const k = L.w1 > wide && wide >= 24 ? wide + (high > 38 ? 'b' : 'a') : ''; if (k === L.vwW) return;
      const w = 'max-width:' + wide + 'px; overflow:hidden; text-overflow:ellipsis;', one = wide >= 40 ? w : '', e = lay(!k ? '' : high > 38 ? w + 'white-space:normal; height:auto; line-height:15px; text-align:center;' : one); if (k && high > 38 && (e.scrollHeight > 32 || e.scrollWidth > e.clientWidth)) lay(one); L.vwW = L.w1 && e.offsetWidth ? k : null; hide();
    });
  },
  // Farm view: the lane of the space under a floor point, when the space has a lane to itself. Its name on the map is a button, and its floor does the same. -1: none
  vwSpaceLane(u, g) { const rm = g && this.IP && u.view === 'room' && this.ovOn(u) && this.rooms.find((x) => x.id === u.roomId), s = rm ? this.vwSpaceAt(rm, g.x, g.z) : null; return s && this.rowSpace(rm.r, s.lane) ? s.lane : -1; },
  // the space under a floor point (metres, in the room), as a pen a click can pick
  vwSpaceAt(rm, gx, gz) {
    const dv = this.Dv().room[rm.id], v = new this.T.Vector3(gx + this.off.x, 0, gz + this.off.z); if (!dv || !(dv.spaces || []).length) return null; rm.g.worldToLocal(v);
    const s = dv.spaces.find((q) => Math.abs(v.x - rm.X0 - q.u * 0.01) < q.su * 0.005 && Math.abs(v.z - rm.Z0 + q.v * 0.01) < q.sv * 0.005); return s ? { lane: s.lane, run: s.run, jr: 0, space: s } : null;
  }
});
