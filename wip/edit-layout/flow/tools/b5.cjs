const P=require('./pp.cjs');const R=String.raw;
P('flow.ed.js',[
// ---- snap: a free stretch of wall ----
[R`  flEdSnap(kind, x, z, ed, idx) {
    const W = ed.w, L = ed.l, single = this.flEdKind(ed) === 'stall';`,
R`  // what the pen's models already cover (cm, pen coordinates), taken when a drag starts
  flEdBoxes(ed, skip) {
    const E = this.flE, T = this.T, out = []; if (!E || !E.b) return out;
    const g = E.group.position; E.group.updateMatrixWorld(true); const seen = new Set();
    ed.parts.forEach((p, i) => { if (i === skip) return; const o = this.flEdObj(i); if (!o || seen.has(o)) return; seen.add(o); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: p.kind }); });
    return out;
  },
  // the nearest place along a wall where a part this long has the wall to itself (null: none)
  flEdFree(wall, a, len, half, ed, boxes) {
    const W = ed.w, L = ed.l, near = 36, busy = [];
    (boxes || []).forEach((b) => {
      if (wall === 'left' && b.x0 < -W / 2 + near) busy.push([b.z0, b.z1]);
      if (wall === 'right' && b.x1 > W / 2 - near) busy.push([b.z0, b.z1]);
      if (wall === 'back' && b.z0 < -L / 2 + near) busy.push([b.x0, b.x1]);
      if (wall === 'front' && b.z1 > L / 2 - near) busy.push([b.x0, b.x1]);
    });
    const lim = len / 2 - half - 6; if (lim < 0) return null;
    const ok = (c) => busy.every((q) => c + half + 4 <= q[0] || c - half - 4 >= q[1]);
    const c0 = Math.max(-lim, Math.min(lim, a));
    for (let s = 0; s <= 2 * lim + 5; s += 5) { if (ok(c0 + s) && c0 + s <= lim) return c0 + s; if (ok(c0 - s) && c0 - s >= -lim) return c0 - s; }
    return null;
  },
  flEdSnap(kind, x, z, ed, idx, boxes) {
    const W = ed.w, L = ed.l, single = this.flEdKind(ed) === 'stall';`],
[R`    const len = (wall === 'left' || wall === 'right') ? L : W, a = (wall === 'left' || wall === 'right') ? z : x;
    if (kind === 'stalls') return { at: wall, pos: this.flEdAlong(wall, a, len, 'stalls', ed, idx), n: this.flEdBankN(ed, wall, idx) };
    return { at: wall, pos: this.flEdAlong(wall, a, len, kind, ed, idx) };`,
R`    const len = (wall === 'left' || wall === 'right') ? L : W, a = (wall === 'left' || wall === 'right') ? z : x;
    if (kind === 'stalls') return { at: wall, pos: this.flEdAlong(wall, a, len, 'stalls', ed, idx), n: this.flEdBankN(ed, wall, idx) };
    if (!single) {
      const crate = ed.parts.some((p) => p.kind === 'crate' && !(p.opt && p.opt.twin));
      // the head of a crate is its own feeder and drinker: one of each
      if (crate && wall === 'front' && (kind === 'feeder' || kind === 'drinker')) return ed.parts.some((p, i) => i !== idx && p.kind === kind && p.at === 'front') ? { full: 'The crate has one already' } : { at: 'front', pos: 50 };
      const half = kind === 'feeder' ? 55 : kind === 'gate' ? Math.min(90, len * 0.55) / 2 : 26;
      const c = this.flEdFree(wall, a, len, half, ed, boxes);
      if (c == null) return { full: 'No room for it on that wall' };
      return { at: wall, pos: this.flEdAlong(wall, c, len, kind, ed, idx) };
    }
    return { at: wall, pos: this.flEdAlong(wall, a, len, kind, ed, idx) };`],
// drag at: board-relative, snap with boxes, why
[R`    if (pt && x - c.left > 0 && Math.abs(pt.x) < ed.w / 2 + 200 && Math.abs(pt.z) < ed.l / 2 + 200) snap = this.flEdSnap(d.kind, pt.x, pt.z, ed, d.idx);
    const key = snap ? JSON.stringify(snap) : '';
    if (key === d.key) return;
    d.key = key; d.snap = snap;`,
R`    if (!d.boxes) d.boxes = this.flEdBoxes(ed, d.idx);
    if (pt && x - c.left > 0 && Math.abs(pt.x) < ed.w / 2 + 40 && Math.abs(pt.z) < ed.l / 2 + 40) snap = this.flEdSnap(d.kind, pt.x, pt.z, ed, d.idx, d.boxes);
    d.why = snap && snap.full ? snap.full : ''; if (snap && snap.full) snap = null;
    const key = snap ? JSON.stringify(snap) : '';
    if (key === d.key) return;
    d.key = key; d.snap = snap;`],
[R`      const res = this.flEdPlace(ed, part, d.idx); d.parts = res.parts; d.w = res.w; d.l = res.l;
    } else {`, R`      const res = this.flEdPlace(ed, part, d.idx); d.parts = res.parts; d.w = res.w; d.l = res.l; if (!res.parts) { d.why = res.err || ''; d.snap = null; snap = null; }
    } else {`],
[R`    if (!d.snap || !d.parts) { this.flEdMsg(d.from === 'tray' ? 'Drop it on the pen' : 'Dropped off the pen: it stays where it was');`,
 R`    if (!d.snap || !d.parts) { this.flEdMsg(d.why || (d.from === 'tray' ? 'Drop it on the pen' : 'Dropped off the pen: it stays where it was'));`],
// ghost: replaces the lamp
[R`g.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2E7D57" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (p ? p.ic : '') + '"/></svg>' + (p ? p.name : '');`,
 R`const ed0 = this.FL && this.FL.ed, rep = d.kind === 'box' && ed0 ? (ed0.parts.some((q) => q.kind === 'lamp') ? 'lamp' : ed0.parts.some((q) => q.kind === 'mat') ? 'mat' : '') : '';
    g.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2E7D57" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (p ? p.ic : '') + '"/></svg>' + (p ? p.name : '') + (rep ? '<span style="font-size:12px; font-weight:400; color:#6B7566; margin-left:2px">replaces the ' + rep + '</span>' : '');`],
// ---- place: banks never overlap, fittings step off a bank's wall, the pen grows across ----
[R`    if (kind === 'stalls') {
      const mid = part.at === 'middle', across = (part.at === 'left' || part.at === 'right' || mid), n = part.n || 1;
      // the pen grows to hold the bank (210 cm deep, or two rows)
      const needAcross = mid ? 2 * FL_SL + 16 + 120 : FL_SL + 70, along = n * FL_SW + 12;
      if (across) { w = Math.max(w, needAcross); l = Math.max(l, along); } else { l = Math.max(l, needAcross); w = Math.max(w, along); }
    }
    return { parts: parts, w: w, l: l };
  },`,
R`    if (kind === 'stalls') {
      // fittings on the wall the bank takes step to a wall that is free
      const bankWalls = parts.filter((p) => p.kind === 'stalls' && p.at !== 'middle').map((p) => p.at);
      parts.forEach((p) => { if ((p.kind === 'feeder' || p.kind === 'drinker' || p.kind === 'gate') && bankWalls.indexOf(p.at) >= 0) { const free = ['back', 'front', 'right', 'left'].find((wl) => bankWalls.indexOf(wl) < 0); if (free) p.at = free; } });
    }
    const need = this.flEdNeed(parts); w = Math.max(w, need.w); l = Math.max(l, need.l);
    const rects = parts.filter((p) => p.kind === 'stalls').map((p) => this.flEdBankRect(p, w, l));
    for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) if (rects[a].x0 < rects[b].x1 + 6 && rects[a].x1 > rects[b].x0 - 6 && rects[a].z0 < rects[b].z1 + 6 && rects[a].z1 > rects[b].z0 - 6) return { parts: null, w: ed.w, l: ed.l, err: 'The stalls would stand on each other' };
    return { parts: parts, w: w, l: l };
  },
  // the pen's smallest size for what stands in it: banks across need a depth and an alley, a crate its width
  flEdNeed(parts) {
    let w = 50, l = 80;
    const banks = parts.filter((p) => p.kind === 'stalls'), has = (a) => banks.some((p) => p.at === a);
    const across = banks.filter((p) => p.at === 'left' || p.at === 'right' || p.at === 'middle'), ends = banks.filter((p) => p.at === 'back' || p.at === 'front');
    if (across.length) { const sum = (has('left') ? FL_SL + 3 : 0) + (has('right') ? FL_SL + 3 : 0) + (has('middle') ? 2 * FL_SL + 16 : 0); w = Math.max(w, sum + (across.length > 1 || has('middle') ? 120 : 70)); across.forEach((p) => { l = Math.max(l, (p.n || 1) * FL_SW + 12); }); }
    if (ends.length) { const sum = (has('back') ? FL_SL + 3 : 0) + (has('front') ? FL_SL + 3 : 0); l = Math.max(l, sum + (ends.length > 1 ? 120 : 70)); ends.forEach((p) => { w = Math.max(w, (p.n || 1) * FL_SW + 12); }); }
    const cr = parts.find((p) => p.kind === 'crate');
    if (cr) { w = Math.max(w, cr.opt && cr.opt.twin ? 300 : (cr.turn ? 230 : 160)); l = Math.max(l, 220); }
    return { w: w, l: l };
  },
  flEdBankRect(p, W, L) {
    const n = Math.max(1, p.n || 1), SL = FL_SL, mid = p.at === 'middle', side = p.at === 'left' || p.at === 'right' || mid, along = side ? L : W, avail = Math.max(0, along - n * FL_SW - 12);
    const t = (p.pos == null ? 50 : p.pos) / 100 - 0.5, c = ((mid || p.at === 'left' || p.at === 'front') ? -t : t) * avail, h = n * FL_SW / 2;
    if (p.at === 'left') return { x0: -W / 2, x1: -W / 2 + 3 + SL, z0: c - h, z1: c + h };
    if (p.at === 'right') return { x0: W / 2 - 3 - SL, x1: W / 2, z0: c - h, z1: c + h };
    if (p.at === 'back') return { x0: c - h, x1: c + h, z0: -L / 2, z1: -L / 2 + 3 + SL };
    if (p.at === 'front') return { x0: c - h, x1: c + h, z0: L / 2 - 3 - SL, z1: L / 2 };
    return { x0: -(SL + 8), x1: SL + 8, z0: c - h, z1: c + h };
  },`],
// turn: heat spot goes to the other side; guards
[R`const at = FL_CORNER_CW[(FL_CORNER_CW.indexOf(p.at) + 1) % 4]; parts.forEach((x) => { if (x.kind === 'lamp' || x.kind === 'mat' || x.kind === 'box') x.at = at; }); const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at }), i); parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; }
    else if (p.kind === 'crate') { if (q.turn) delete q.turn; else q.turn = 45; }
    else if (p.kind === 'stalls') { const at = FL_BANK_ORDER[(FL_BANK_ORDER.indexOf(p.at) + 1) % 5]; const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at, pos: 50 }), i); parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; }`,
R`const at = p.at[0] + (p.at[1] === 'l' ? 'r' : 'l'); parts.forEach((x) => { if (x.kind === 'lamp' || x.kind === 'mat' || x.kind === 'box') x.at = at; }); const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at }), i); parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; }
    else if (p.kind === 'crate') { if (q.turn) delete q.turn; else { q.turn = 45; const nd = this.flEdNeed(parts); w = Math.max(w, nd.w); l = Math.max(l, 270); } }
    else if (p.kind === 'stalls') { const at = FL_BANK_ORDER[(FL_BANK_ORDER.indexOf(p.at) + 1) % 5]; const res = this.flEdPlace(Object.assign({}, ed, { parts: parts }), Object.assign({}, q, { at: at, pos: 50 }), i); if (!res.parts) { this.flEdMsg(res.err); return; } parts.splice(0, parts.length, ...res.parts); w = res.w; l = res.l; }`],
// bank +/-: through place
[R`    const parts = ed.parts.map((q) => Object.assign({}, q)); parts[i].n = n;
    this.flEdCommit(parts, ed.w, ed.l, i);`,
R`    const res = this.flEdPlace(ed, Object.assign({}, p, { n: n }), i);
    if (!res.parts) { this.flEdMsg(res.err); return; }
    this.flEdCommit(res.parts, res.w, res.l, res.parts.length - 1);`],
// size: never below what stands in the pen
[R`    const ed = this.FL.ed, v = Math.max(k === 'w' ? 50 : 80, Math.min(1500, (k === 'w' ? ed.w : ed.l) + d)); if (v === (k === 'w' ? ed.w : ed.l)) return;`,
R`    const ed = this.FL.ed, nd = this.flEdNeed(ed.parts), mn = k === 'w' ? nd.w : nd.l, want = Math.min(1500, (k === 'w' ? ed.w : ed.l) + d), v = Math.max(mn, want);
    if (v > want) { const cr = ed.parts.some((p) => p.kind === 'crate'), bk = ed.parts.some((p) => p.kind === 'stalls'); this.flEdMsg('The ' + (cr && !bk ? 'crate' : 'stalls') + ' need ' + v + ' cm'); }
    if (v === (k === 'w' ? ed.w : ed.l)) return;`],
[R`this.flEdSize(k, Math.max(k === 'w' ? 50 : 80, Math.min(1500, n)) - (k === 'w' ? ed.w : ed.l));`, R`this.flEdSize(k, Math.min(1500, n) - (k === 'w' ? ed.w : ed.l));`],
// enter in name = primary button
[R`this.flEdApplyTo(ed.ask.scope || 'one');`, R`this.flEdApplyTo('all');`],
// save: ask clears the pick; name error on the field
[R`      if (!nm) { ed.err = 'Name this pen type'; this.flEdBump(); return; }
      if (this.M().types.some((t) => !t.hidden && t.name.toLowerCase() === nm.toLowerCase())) { ed.err = 'There is a pen type with that name'; this.flEdBump(); return; }
      const id = this.flEdSlug(nm);`,
R`      if (!nm) { ed.nameErr = true; ed.err = ''; F.focusReq = 'edname'; this.flEdBump(); return; }
      if (this.M().types.some((t) => !t.hidden && t.name.toLowerCase() === nm.toLowerCase())) { ed.err = 'There is a pen type with that name'; this.flEdBump(); return; }
      const id = this.flEdSlug(nm);`],
[R`    if (ru && ru.n > 1) { ed.ask = { n: ru.n, code: ed.code, other: ru.n - 1 }; ed.err = ''; this.flEdBump(); return; }`,
R`    if (ru && ru.n > 1) { const oc = ru.n === 2 ? this.flCodeAt(this.flRoom(), L.ln, ed.lane, ed.run, 1 - ed.jr) : ''; ed.ask = { n: ru.n, code: ed.code, other: ru.n - 1, otherCode: oc }; ed.err = ''; ed.sel = null; this.flEdHlUpdate(); this.flEdBump(); return; }`],
[R`F.ed = null; F.selBack = null; F.newType = keep ? id : null;`, R`F.ed = null; F.selBack = null; F.newType = null;`],
[R`if (k === 'edname') { ed.nameTxt = t.value.slice(0, 28); ed.err = ''; }`, R`if (k === 'edname') { ed.nameTxt = t.value.slice(0, 28); ed.err = ''; if (ed.nameErr) { ed.nameErr = false; this.flEdBump(); } }`],
[R`padding:6px 8px"><input data-fl-in="edname"`, R`padding:6px 8px' + (ed.nameErr ? '; outline:2px solid #B3382C' : '') + '"><input data-fl-in="edname"`],
// right panel: no title (the top bar says it); pigs per pen: one label
[R`<div style="padding:14px 14px 0; font-size:17px; font-weight:600; letter-spacing:-.01em">' + (ed.mode === 'new' ? 'New pen type' : 'This pen') + '</div><div data-scroll="1"`, R`<div data-scroll="1"`],
[R`if (kind === 'group') side += lab('Pigs per pen') + '<div style="background:#fff; border-radius:14px; overflow:hidden">' + row('Pigs', `, R`if (kind === 'group') side += lab('Pigs') + '<div style="background:#fff; border-radius:14px; overflow:hidden">' + row('Pigs per pen', `],
// part bar label
[R`btn('ed:turn', ico(IC.turn, 17) + 'Turn', {`, R`btn('ed:turn', ico(IC.turn, 17) + (heat ? 'Other side' : 'Turn'), {`],
// the question: veil goes back, tick above the buttons, two pens say it plainly
[R`      out.push('<div style="position:absolute; inset:0; pointer-events:auto; background:rgba(236,238,229,.55)"></div>' + card(`, R`      out.push('<div data-fl="ed:cancel" style="position:absolute; inset:0; pointer-events:auto; background:rgba(236,238,229,.55)"></div>' + card(`],
[R`        '<div style="font-size:17px; font-weight:600; letter-spacing:-.01em; margin-bottom:12px">Apply to the other ' + a.other + ' in this run?</div>' +
        '<div style="display:flex; gap:10px; margin-bottom:8px">' + btn('ed:all', 'Apply to all ' + a.n, { bg: ink, color: '#fff', fw: 600, st: '; flex:1' }) + btn('ed:one', 'Only ' + esc(a.code), { bg: tint, fw: 600, st: '; flex:1' }) + '</div>' +
        tick + nm + (ed.err ? '<div style="font-size:13px; color:#B3382C; padding:2px 4px 4px">' + esc(ed.err) + '</div>' : '') + '<div style="margin-top:2px">' + btn('ed:cancel', 'Back to the pen', { pad: '0 8px', color: mut }) + '</div>'));`,
R`        '<div style="font-size:17px; font-weight:600; letter-spacing:-.01em; margin-bottom:8px">' + (a.n === 2 && a.otherCode ? 'Apply to ' + esc(a.otherCode) + ' too?' : 'Apply to the other ' + a.other + ' in this run?') + '</div>' +
        tick + nm + (ed.err ? '<div style="font-size:13px; color:#B3382C; padding:2px 4px 4px">' + esc(ed.err) + '</div>' : '') +
        '<div style="display:flex; gap:10px; margin-top:8px">' + btn('ed:all', a.n === 2 ? 'Apply to both' : 'Apply to all ' + a.n, { bg: ink, color: '#fff', fw: 600, st: '; flex:1' }) + btn('ed:one', 'Only ' + esc(a.code), { bg: tint, fw: 600, st: '; flex:1' }) + '</div>'));`],
]);
