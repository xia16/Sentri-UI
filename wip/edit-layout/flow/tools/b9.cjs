const P=require('./pp.cjs');const R=String.raw;
P('ActLayout3JS.dc.html',[
[R`    if (rm.im.instanceColor) rm.im.instanceColor.needsUpdate = true;
    (rm.spens || []).forEach((sp) => {`, R`    if (rm.im.instanceColor) rm.im.instanceColor.needsUpdate = true;
    if (this.flowOn(u) && rm.id === u.roomId && this.flDecoPaint) this.flDecoPaint(rm);
    (rm.spens || []).forEach((sp) => {`],
// labels: reserved rects from the flow overlay; thin out colliding pen codes
[R`    const under = (a) => reserved.some((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);`, R`    if (this.flEl && this.flowOn(u)) this.flEl.querySelectorAll('[data-rsv]').forEach((el) => { const b = el.getBoundingClientRect(); if (b.width > 0) reserved.push({ l: b.left - sb.left - 6, t: b.top - sb.top - 6, r: b.right - sb.left + 6, b: b.bottom - sb.top + 6 }); });
    const under = (a) => reserved.some((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);`],
[R`    if (this.tkNudge) this.tkNudge(cands, rectOf);`, R`    if (this.tkNudge) this.tkNudge(cands, rectOf);
    if (!this.IP && this.flowOn(u)) { const pr = []; const rank = (L) => { const st = stride[L.roomId + ':' + L.pen.lane + ':' + L.pen.run]; return L.pen.jr === 0 || (st && L.pen.jr === st.n - 1) ? 0 : 1; }; cands.filter((L) => L.vis && L.kind === 'pen' && L.pen).sort((x, y) => rank(x) - rank(y)).forEach((L) => { const r = rectOf(L); if (pr.some((b) => r.l < b.r + 4 && r.r > b.l - 4 && r.t < b.b + 2 && r.b > b.t - 2)) L.vis = false; else pr.push(r); }); }`],
[R`want = L.pen.shape == null && (jr === 0 || jr === n - 1 || ((L.pen.j + 1) % 5 === 0 && jr >= 2 && jr <= n - 3));`, R`want = L.pen.shape == null && (jr === 0 || jr === n - 1 || ((L.pen.j + 1) % 5 === 0 && jr >= 2 && jr <= n - 3)); if (want && st && st.s > 1 && !st.keep[jr + 1]) want = false;`],
]);
P('flow.deco.js',[
[R`im.setColorAt(k, col.set(pc.c)); codes.push(p.code); k++;`, R`im.setColorAt(k, col.set(pc.c)); codes.push(p.code); if (pc.c === LIGHTC) base.push({ k: k, lane: p.lane, run: p.run, c: pc.c }); k++;`],
[R`    let k = 0;
    list.forEach((it) => {`, R`    let k = 0; const base = [], LIGHTC = '#F2EFDF';
    list.forEach((it) => {`],
[R`    im.userData.marks = true; im.userData.codes = codes;`, R`    im.userData.marks = true; im.userData.codes = codes; im.userData.base = base; this.flDecoIm = im;`],
[R`  // called from the room builder (Edit layout only)`, R`  // the picked lane or run: its pens' floors take the selection green (the tile colour is under the decals)
  flDecoPaint(rm) {
    const im = (rm.marks || []).find((m) => m.userData && m.userData.base); if (!im) return;
    const F = this.FL, sel = F && F.sel, col = new this.T.Color();
    im.userData.base.forEach((b) => { const on = sel && sel.lane === b.lane && (sel.run == null || sel.run === b.run); im.setColorAt(b.k, col.set(on ? '#CBD8AE' : b.c)); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  },
  // called from the room builder (Edit layout only)`],
]);
// reserve flags on overlay pieces
P('flow.ui.js',[
[R`const card = (st, inner) => '<div style="position:absolute; pointer-events:auto;`, R`const card = (st, inner) => '<div data-rsv="1" style="position:absolute; pointer-events:auto;`],
[R`out.push('<div style="position:absolute; right:12px; top:12px; bottom:12px; width:352px;`, R`out.push('<div data-rsv="1" style="position:absolute; right:12px; top:12px; bottom:12px; width:352px;`],
[R`'<div data-gap="1" data-lane="'`, R`'<div data-gap="1" data-rsv="1" data-lane="'`],
[R`<div style="pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px; display:flex; align-items:center; gap:2px; white-space:nowrap">`, R`<div data-rsv="1" style="pointer-events:auto; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px; display:flex; align-items:center; gap:2px; white-space:nowrap">`, 2],
]);
