// ---------- the flat pen tile at room zoom: what a farrowing pen or a group pen with stalls looks like from above ----------
// A farrowing pen reads as a farrowing pen: a sow crate in the pen, piglet floor beside it, a warm creep spot. Pieces are in the pen's own
// frame (cm): x across the pen, z toward its front (the trough side), origin the middle.
Object.assign(Component.prototype, {
  // a list of coloured flat pieces for a pen of this type and size, or null when the plain tile with its trough bar says it all
  flDeco(typeId, W, D) {
    const t = this.M().types.find((x) => x.id === typeId); if (!t) return null;
    const key = typeId + '|' + (t.parts ? JSON.stringify(t.parts) : '') + '|' + Math.round(W) + '|' + Math.round(D);
    this.flDecoC = this.flDecoC || {};
    if (this.flDecoC[key] !== undefined) return this.flDecoC[key];
    let sp; try { sp = PEN_KIT.specForType(t); } catch (e) { return (this.flDecoC[key] = null); }
    const P = [], rectP = (x, z, w, d, c, y, h) => P.push({ x: x, z: z, w: w, d: d, c: c, y: y || 0, h: h == null ? 0.02 : h });
    // what stands slanted is turned about its own middle, with everything drawn for it since piece number k
    const slantP = (k, x, z, deg) => { if (!deg) return; const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); for (let i = k; i < P.length; i++) { const q = P[i], dx = q.x - x, dz = q.z - z; q.x = x + c * dx + n * dz; q.z = z + c * dz - n * dx; q.r = a; } };
    const GALV = '#AEB8B2', DARK = '#59625C', TROUGH = '#6F7A72', LIGHT = '#F2EFDF', WARM = '#F2CF93', LAMP = '#F2A23A';
    const crateAt = (cx, cw, len) => {
      // a sow crate: a pale galvanised frame round a dark slatted floor, a trough at the front
      rectP(cx, 0, cw, len, '#D4DAD6', 0.004, 0.05);
      rectP(cx, 0, cw - 20, len - 20, '#5C665F', 0.054, 0.012);
      [-1, 1].forEach((s) => rectP(cx, s * (len / 2 - 28), cw - 20, 5, '#C4CBC6', 0.066, 0.02));
      rectP(cx, len / 2 + 12, cw - 24, 14, '#8A958D', 0.004, 0.04);
    };
    const heat = (cr, cxClear) => {
      if (!cr || cr.kind === 'none') return;
      const sd = cr.side === 'left' ? -1 : 1, fr = cr.end === 'back' ? -1 : 1, cw = Math.max(34, Math.min(90, cxClear)), cl = Math.min(100, D * 0.36);
      const x = sd * (W / 2 - cw / 2 - 3), z = fr * (D / 2 - cl / 2 - 3);
      const bwMax = sp.crate ? cxClear + 2 : W * 0.6;
      if (cr.kind === 'box' && cr.shape === 'tri') { // a triangle: steps of lid narrowing away from the corner
        const tw = cr.bw ? Math.min(cr.bw, bwMax) : Math.min(cw, 90), tl = cr.bl ? Math.min(cr.bl, D - 40) : Math.min(150, D * 0.5), k = 5;
        for (let i = 0; i < k; i++) { const ww = tw * (1 - (i + 0.5) / k), zz = fr * (D / 2 - 3 - (i + 0.5) * tl / k), xx = sd * (W / 2 - 3 - ww / 2); rectP(xx, zz, ww, tl / k, '#E4E0D4', 0.004, 0.05); rectP(xx, zz, Math.max(2, ww - 4), tl / k - 1, '#C9BFA8', 0.056, 0.01); }
      } else if (cr.kind === 'box') { const lw = cr.bw ? Math.min(cr.bw, bwMax) : cw, ll = cr.bl ? Math.min(cr.bl, D - 40) : cl, lx = sd * (W / 2 - lw / 2 - 3), lz = fr * (D / 2 - ll / 2 - 3);
        rectP(lx, lz, lw, ll, '#E4E0D4', 0.004, 0.05); rectP(lx - sd * (lw / 2 - 2), lz, 4, ll, '#8C887C', 0.004, 0.08); rectP(lx, lz, lw - 4, ll - 4, '#C9BFA8', 0.056, 0.01); } /* the box has the lid colour of the model */
      else if (cr.kind === 'mat') { rectP(sd * (W / 2 - (cr.mw > 0 ? cr.mw : Math.min(cw, 56)) / 2 - 3), z, cr.mw > 0 ? Math.min(cr.mw, W / 2) : Math.min(cw, 56), cr.ml > 0 ? Math.min(cr.ml, D - 20) : Math.min(cl + 20, 120), '#D9A46A', 0.004, 0.02); }
      else { rectP(x, z, cw, cl, WARM, 0.004, 0.02); rectP(x, z, 16, 16, LAMP, 0.024, 0.04); }
    };
    // (the slatted part of a group pen, whatever else stands in it: without it an edited pen looks empty beside the others)
    let p0 = 0; const slats = () => {
      const at = sp.slatAt || sp.end || 'back', side = at === 'left' || at === 'right', S = side ? W : D, d = Math.max(20, Math.min(sp.slatD != null ? sp.slatD : S * 0.34, S - 20)), SLAT = '#C9C9BE';
      if (sp.floor === 'part') (at === 'ends' ? ['back', 'front'] : at === 'middle' ? ['mid'] : [at]).forEach((k) => { if (side) rectP((k === 'left' ? -1 : 1) * (W - d) / 2, 0, d - 6, D - 10, SLAT, 0.0015, 0.003); else rectP(0, k === 'mid' ? 0 : (k === 'back' ? -1 : 1) * (D - d) / 2, W - 10, d - 6, SLAT, 0.0015, 0.003); });
      p0 = P.length;
    };
    if (sp.kind === 'group' && sp.floor === 'solid') { rectP(0, 0, W - 10, D - 10, '#E4D592', 0.0015, 0.004); if (!((sp.banks && sp.banks.length) || (sp.stalls && sp.stalls.row) || (sp.areas && sp.areas.length)) && (sp.feeders || []).some((f) => f.slot === 'front')) rectP(0, D / 2 - 8, W - 10, 9, TROUGH, 0.004, 0.03); } // straw stays yellow from far away too
    if (sp.crate && sp.crate.twin) {
      rectP(0, 0, W - 10, D - 10, LIGHT, 0.0015, 0.004);
      [-1, 1].forEach((s) => crateAt(s * W * 0.27, Math.min(70, W * 0.2), Math.min(D * 0.78, 210)));
      rectP(0, -D * 0.25, 70, 60, '#E4E0D4', 0.004, 0.05); rectP(0, -D * 0.25, 66, 56, '#C9BFA8', 0.056, 0.01);
    } else if (sp.crate) {
      const cw = Math.min(sp.crate.w > 0 ? sp.crate.w + 10 : 70, W * 0.4), len = Math.min(D * (sp.crate.l > 0 ? 0.86 : 0.78), sp.crate.l > 0 ? sp.crate.l + 5 : 215), pos = sp.crate.pos || 'center', cx = sp.crate.x != null ? sp.crate.x : sp.crate.angle ? 0 : (pos === 'left' ? -(W / 2 - 75) : pos === 'right' ? (W / 2 - 75) : 0);
      const cxx = Math.max(-W / 2 + cw / 2 + 6, Math.min(W / 2 - cw / 2 - 6, cx * Math.min(1, (W / 2 - cw / 2 - 6) / Math.max(1, Math.abs(cx)))));
      rectP(0, 0, W - 10, D - 10, LIGHT, 0.0015, 0.004);
      if (sp.crate.angle) { /* a crate set across: drawn straight, the creep gets the big corner */ crateAt(cxx, cw, len * 0.9); } else crateAt(cxx, cw, len);
      const side = sp.creep && sp.creep.side === 'left' ? -1 : 1, free = side > 0 ? W / 2 - 3 - (cxx + cw / 2) : (cxx - cw / 2) + W / 2 - 3;
      heat(sp.creep, free); (sp.creepMore || []).forEach((c) => { const s2 = c.side === 'left' ? -1 : 1; heat(c, s2 > 0 ? W / 2 - 3 - (cxx + cw / 2) : (cxx - cw / 2) + W / 2 - 3); });
    } else if (sp.kind === 'farrow') {
      rectP(0, 0, W - 10, D - 10, LIGHT, 0.0015, 0.004);
      rectP(0, -D * 0.28, W * 0.5, D * 0.3, '#9DA79F', 0.004, 0.02);
      rectP(0, D / 2 - 14, W * 0.5, 9, TROUGH, 0.004, 0.03);
      heat(sp.creep, 90); (sp.creepMore || []).forEach((c) => heat(c, 90));
    } else if ((sp.banks && sp.banks.length) || (sp.stalls && sp.stalls.row)) {
      const banks = (sp.banks || []).slice();
      if (sp.stalls && sp.stalls.row) banks.push({ wall: 'left', n: sp.stalls.n, pos: 50 });
      banks.forEach((bk) => PEN_KIT.bankRows(bk, W, D).forEach((r) => {
        const SW = r.SW, SL = r.SL, n = r.n;
        const one = (cxw, czw, vertical, sgn) => {
          // a bank: the stalls as one block with a divider between each, the troughs against the wall
          const w2 = vertical ? SL : n * SW, d2 = vertical ? n * SW : SL;
          rectP(cxw, czw, w2, d2, '#C6CDBC', 0.004, 0.015);
          for (let i = 1; i < n; i++) { const o = (i - n / 2) * SW; rectP(vertical ? cxw : cxw + o, vertical ? czw + o : czw, vertical ? SL - 12 : 3, vertical ? 3 : SL - 12, '#8F9A93', 0.004, 0.06); }
          if (vertical) rectP(cxw + sgn * (SL / 2 - 5), czw, 9, n * SW - 6, TROUGH, 0.004, 0.03); else rectP(cxw, czw + sgn * (SL / 2 - 5), n * SW - 6, 9, TROUGH, 0.004, 0.03);
        };
        one(r.x, r.z, r.v, r.sg);
      }));
      if (!P.length) return (this.flDecoC[key] = null);
    } else if ((sp.feeders || []).some((f) => f.type === 'esf' && f.fx == null)) {
      // the usual feeding stations of a station pen: a lane with the feeder at its head, side by side in the middle
      const n = (sp.feeders.find((f) => f.type === 'esf').n) || 1; for (let i = 0; i < n; i++) { const x = -((i + 1) / (n + 1) - 0.5) * W * 0.8; rectP(x, -88, 66, 236, '#C6CDBC', 0.004, 0.06); rectP(x, -192, 70, 44, '#7FA08C', 0.004, 0.12); }
    } else if (!(sp.inner && sp.inner.length) && !(sp.things && sp.things.length) && !(sp.areas && sp.areas.length) && !(sp.feeders || []).some((f) => f.fx != null) && !P.length) {
      // a plain group pen: its slatted part. The trough bar along its front is drawn for it, unless it eats from a hopper in the wall
      if (sp.kind !== 'group') return (this.flDecoC[key] = null);
      slats();
      if ((sp.feeders || []).some((f) => f.slot === 'front' && (f.type === 'trough' || f.type === 'liquid' || f.type === 'spaces'))) rectP(0, D / 2 - 8, W - 10, 9, TROUGH, 0.004, 0.03);
    } else if (sp.kind === 'group' && sp.floor === 'part' && !P.length && !(sp.banks && sp.banks.length) && !(sp.stalls && sp.stalls.row)) slats();
    // a feeder in a wall of the pen: a dark block where it stands, a little larger than life, so it is seen when the whole barn is on the screen
    (sp.feeders || []).forEach((f) => {
      if (f.fx != null || !(sp.kind === 'group') || (sp.banks && sp.banks.length) || (sp.stalls && sp.stalls.row)) return; const side = f.slot === 'left' || f.slot === 'right', S = side ? D : W, long = f.type === 'liquid' || f.type === 'trough' || f.type === 'spaces';
      if (f.type === 'esf' || (f.slot === 'front' && long) || ['left', 'right', 'front', 'back'].indexOf(f.slot) < 0) return;
      const n = f.type === 'drop' ? f.n || 1 : 1, wd = long ? Math.min(S - 20, f.len > 0 ? f.len : f.type === 'liquid' ? S - 20 : 200) : f.type === 'drop' ? 34 : Math.max(Math.min(S * 0.3, 90), Math.min(S - 20, f.len || 0)), th = long ? 30 : f.type === 'drop' ? 34 : Math.min(56, (side ? W : D) * 0.22);
      for (let i = 0; i < n; i++) { const u = (n > 1 ? (i + 1) / (n + 1) - 0.5 : (f.pos == null ? 50 : f.pos) / 100 - 0.5) * S, a = Math.max(-S / 2 + wd / 2, Math.min(S / 2 - wd / 2, u)), w = f.slot === 'left' || f.slot === 'back' ? -1 : 1, shared = f.shared && side ? 0 : th / 2 + 4;
        if (side) rectP(w * (W / 2 - shared), a, th, wd, long ? TROUGH : DARK, 0.006, long ? 0.05 : 0.16); else rectP(a, w * (D / 2 - shared), wd, th, long ? TROUGH : DARK, 0.006, long ? 0.05 : 0.16); }
    });
    // the areas of its floor, with their fences; the pen keeps its trough bar
    if (sp.things && sp.things.length) sp.things.forEach((a) => { const q = PEN_KIT.areaParts(Object.assign({}, a, { fence: 'none' }), W, D); rectP(q.x, q.z, q.w, q.l, a.shape === 'rack' || a.shape === 'basket' ? '#D9C67A' : a.shape === 'rail' ? '#AEB8B2' : a.shape === 'slope' ? '#E0DCD0' : '#8FA197', 0.004, Math.min(0.12, (a.h || PEN_KIT.THING_H[a.shape || 'box']) / 800)); slantP(P.length - 1, q.x, q.z, a.slant); });
    if (sp.inner && sp.inner.length) sp.inner.forEach((a) => { const q = PEN_KIT.areaParts(Object.assign({}, a, { fence: 'none' }), W, D); rectP(q.x, q.z, Math.max(6, q.w), Math.max(6, q.l), '#7D8982', 0.004, 0.06); slantP(P.length - 1, q.x, q.z, a.slant); });
    if (sp.areas && sp.areas.length) {
      if ((P.length === p0 || sp.floor === 'solid') && (sp.feeders || []).some((f) => f.slot === 'front')) rectP(0, D / 2 - 8, W - 10, 9, TROUGH, 0.004, 0.03);
      // (one laid on another lies a little higher, else the two flicker through each other)
      const AQ = sp.areas.map((a) => PEN_KIT.areaParts(a, W, D)), over = (i) => AQ.filter((n, j) => { const q = AQ[i], sa = q.w * q.l, sb = n.w * n.l; return j !== i && (sb > sa || (sb === sa && j < i)) && sp.areas[j].floor !== 'out' && Math.abs(n.x - q.x) < (n.w + q.w) / 2 - 4 && Math.abs(n.z - q.z) < (n.l + q.l) / 2 - 4; }).length;
      sp.areas.forEach((a, ai) => { const q = AQ[ai], yA = 0.003 + 0.012 * over(ai); if (a.floor === 'out') { rectP(q.x, q.z, q.w, q.l, '#DAD8CE', 0.012, 0.07); return; } rectP(q.x, q.z, q.w - 2, q.l - 2, a.floor === 'bed' ? '#E0CF8E' : a.floor === 'mat' ? '#8B989C' : a.floor === 'slats' || a.floor === 'mesh' ? '#B4B7AF' : a.floor === 'solid' ? '#D6D6CC' : '#C3CDBD', yA, a.up > 60 ? 0.05 : 0.012); q.fences.forEach((f) => rectP(f.x, f.z, Math.max(6, f.w), Math.max(6, f.d), '#7D8982', 0.004, 0.06)); });
    }
    // what stands free on the floor: a feeding station (its lane, the feeder at its head), a trough, a hopper
    const fr = (sp.feeders || []).filter((f) => f.fx != null);
    if (fr.length && !(sp.areas && sp.areas.length) && !(sp.banks && sp.banks.length) && sp.floor !== 'solid' && (sp.feeders || []).some((f) => f.slot === 'front')) rectP(0, D / 2 - 8, W - 10, 9, TROUGH, 0.004, 0.03);
    fr.forEach((f) => {
      const k0 = P.length;
      const v = f.side !== 'left' && f.side !== 'right', sg = f.side === 'back' || f.side === 'left' ? -1 : 1, n = f.type === 'esf' || f.type === 'drop' ? f.n || 1 : 1, eL = f.len > 0 ? f.len : 250, eW = f.d > 0 ? f.d : 60, put = (a, b, w, d, c, y, h) => rectP(v ? f.fx + a : f.fx + b, v ? f.fz + b : f.fz + a, v ? w : d, v ? d : w, c, y, h);
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * Math.max(110, eW + 50);
        if (f.type === 'esf') { put(o, 0, eW + 6, eL, '#C6CDBC', 0.004, 0.06); put(o, sg * (eL / 2 - 23), eW + 10, 44, '#7FA08C', 0.004, 0.12); }
        else if (f.type === 'trough' || f.type === 'liquid' || f.type === 'spaces') put(0, 0, f.len || 216, f.d || 30, TROUGH, 0.004, 0.05);
        else put((i - (n - 1) / 2) * 60, 0, f.type === 'drop' ? 20 : 60, f.type === 'drop' ? 20 : 60, '#8A958D', 0.004, 0.1); }
      slantP(k0, f.fx, f.fz || 0, f.slant);
    });
    return (this.flDecoC[key] = P);
  },
  // the picked lane or run: its pens' floors take the selection green (the tile colour is under the decals)
  flDecoPaint(rm) {
    const im = (rm.marks || []).find((m) => m.userData && m.userData.base); if (!im) return;
    const F = this.FL, sel = F && F.sel, col = new this.T.Color();
    im.userData.base.forEach((b) => { const on = sel && sel.lane === b.lane && sel.run == null; im.setColorAt(b.k, col.set(on ? '#CBD8AE' : b.c)); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  },
  // the same pieces in View: only their light and dark laid over the pen, so its own colour (how the pen is doing) stays as it is
  flDecoQuiet(g, pens, Y) {
    const T = this.T, list = [];
    pens.forEach((p) => { if (!p.front || p.lane == null || p.shape != null) return; const fx = p.front[0], pcs = this.flDeco(p.t, (fx ? p.sz : p.sx) * 100, (fx ? p.sx : p.sz) * 100); if (pcs) list.push({ p: p, pcs: pcs, th: Math.atan2(fx, -p.front[1]) }); });
    const n = list.reduce((a, q) => a + q.pcs.length, 0); if (!n) return null;
    const im = new T.InstancedMesh(this.unitBox.clone(), new T.MeshBasicMaterial({ color: '#FFFFFF', blending: T.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false }), n);
    const M = new T.Matrix4(), Pm = new T.Matrix4(), Lm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3(), col = new T.Color(), hs = []; let k = 0;
    list.forEach((it) => {
      const p = it.p, m = p.mirror ? -1 : 1; e.set(0, it.th, 0); q.setFromEuler(e); ps.set(p.x, Y.YF + p.h, p.z); sc.set(1, 1, 1); Pm.compose(ps, q, sc);
      it.pcs.forEach((pc) => {
        ps.set(pc.x * 0.01 * m, pc.y, pc.z * 0.01); if (pc.r) q.setFromEuler(e.set(0, pc.r * m, 0)); else q.identity(); sc.set(Math.max(0.01, pc.w * 0.01), 0.004, Math.max(0.01, pc.d * 0.01));
        Lm.compose(ps, q, sc); M.multiplyMatrices(Pm, Lm); im.setMatrixAt(k, M);
        const c = parseInt(pc.c.slice(1), 16), L = (0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255, v = Math.min(1, 0.3 + 0.74 * L); im.setColorAt(k, col.setRGB(v, v, v)); hs.push({ h: p.h, y: pc.y + 0.006 }); k++;
      });
    });
    im.castShadow = false; im.receiveShadow = false; im.renderOrder = 2; im.userData.hs = hs; im.userData.ownMat = true; g.add(im); return im;
  },
  // called from the room builder (Edit layout only): the decorated pens swap their trough bar for these pieces
  flDecoBuild(g, pens, marks, Y) {
    const T = this.T, list = [], codes = [];
    pens.forEach((p) => {
      if (!p.front || p.lane == null || p.shape != null) return;
      const fx = p.front[0], fz = -p.front[1], depth = fx ? p.sx : p.sz, wide = fx ? p.sz : p.sx;
      const pcs = this.flDeco(p.t, wide * 100, depth * 100);
      if (pcs) list.push({ p: p, pcs: pcs, fx: fx, fz: fz });
    });
    if (!list.length) return;
    const n = list.reduce((a, q) => a + q.pcs.length, 0);
    const geo = this.unitBox.clone(), mat = new T.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, metalness: 0 });
    const im = new T.InstancedMesh(geo, mat, n); im.castShadow = false; im.receiveShadow = true;
    const M = new T.Matrix4(), Pm = new T.Matrix4(), Lm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3(), col = new T.Color();
    let k = 0; const base = [], LIGHTC = '#F2EFDF';
    list.forEach((it) => {
      const p = it.p, th = Math.atan2(it.fx, it.fz), m = p.mirror ? -1 : 1, top = Y.YF + p.h;
      e.set(0, th, 0); q.setFromEuler(e); ps.set(p.x, top, p.z); sc.set(1, 1, 1); Pm.compose(ps, q, sc);
      it.pcs.forEach((pc) => {
        ps.set(pc.x * 0.01 * m, pc.y, pc.z * 0.01); if (pc.r) q.setFromEuler(e.set(0, pc.r * m, 0)); else q.identity(); sc.set(Math.max(0.01, pc.w * 0.01), Math.max(0.002, pc.h), Math.max(0.01, pc.d * 0.01));
        Lm.compose(ps, q, sc); M.multiplyMatrices(Pm, Lm); im.setMatrixAt(k, M); im.setColorAt(k, col.set(pc.c)); codes.push(p.code); if (pc.c === LIGHTC) base.push({ k: k, lane: p.lane, run: p.run, c: pc.c }); k++;
      });
    });
    im.userData.marks = true; im.userData.codes = codes; im.userData.base = base; this.flDecoIm = im; im.visible = this.ui().vm !== 'view';
    g.add(im); marks.push(im);
    // the plain trough bar and drinker of those pens step aside
    const hide = {}; list.forEach((it) => { hide[it.p.code] = 1; });
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    marks.forEach((mk) => { if (mk === im) return; const cs = mk.userData.codes || []; cs.forEach((c, i) => { if (hide[c]) mk.setMatrixAt(i, zero); }); mk.instanceMatrix.needsUpdate = true; });
  }
});

// ---------- stall numbers: in a group pen with stalls, each stall is numbered 1..X within its pen (the pen keeps its code) ----------
// The numbers run from the lane's first-pen end along the feeding side; a second row carries on from the same end. They are
// small quiet tags on the stalls, toward the trough end, in the room view only; zoomed out only every fifth one shows.
Object.assign(Component.prototype, {
  // the stalls of a pen type, in the pen's own frame (cm, x across, z toward the front): each its head point, its row, along
  flSnStalls(t) {
    const key = t.id + '|' + JSON.stringify([t.parts || null, t.w, t.l, t.base]), C = this.flSnC || (this.flSnC = new Map());
    if (C.has(key)) return C.get(key);
    let out = [];
    try {
      const sp = PEN_KIT.specForType(t), W = t.w || sp.w, L = t.l || sp.l, banks = (sp.banks || []).slice();
      if (sp.kind !== 'stall' && sp.stalls && sp.stalls.row) banks.push({ wall: 'left', n: sp.stalls.n, pos: 50 });
      banks.forEach((bk, bi) => {
        PEN_KIT.bankRows(bk, W, L).forEach((r, ri) => { const hd = r.sg * (r.SL / 2 - 72); /* (far enough in that two rows head to head keep their numbers apart) */ for (let i = 0; i < r.n; i++) { const a = (i + 0.5 - r.n / 2) * r.SW; out.push(r.v ? { x: r.x + hd, z: r.z + a, row: bi * 20 + ri, sw: r.SW } : { x: r.x + a, z: r.z + hd, row: bi * 20 + ri, sw: r.SW }); } });
      });
    } catch (e) { out = []; }
    C.set(key, out); return out;
  },
  // the room's stall tags: built when the room's pens change, placed when the camera moves
  flSnBuild(rm) {
    const T = this.T, types = this.M().types || [], out = [];
    (rm.pens || []).forEach((p) => {
      if (p.shape != null || !p.t || !p.front) return;
      const t = types.find((x) => x.id === p.t); if (!t) return;
      const st = this.flSnStalls(t); if (!st.length) return;
      const fr = p.front, th = Math.atan2(fr[0], -fr[1]), cs = Math.cos(th), sn = Math.sin(th), m = p.mirror ? -1 : 1;
      const al = p.along || [1, 0], ax = al[0], az = -al[1], fx = fr[0], fz = -fr[1];
      const pts = st.map((s) => { const x = s.x * m * 0.01, z = s.z * 0.01, X = p.x + x * cs + z * sn, Z = p.z - x * sn + z * cs; return { X: X, Z: Z, row: s.row, sw: s.sw, a: (X - p.x) * ax + (Z - p.z) * az, f: -((X - p.x) * fx + (Z - p.z) * fz) }; });
      // rows in order: the one nearest the feeding side first (then from the first-pen end); in a row, from the first-pen end
      // for a row that runs along the lane, from the feeding side for one that runs across it
      const rows = new Map(); pts.forEach((q) => { if (!rows.has(q.row)) rows.set(q.row, []); rows.get(q.row).push(q); });
      const R = Array.from(rows.values()).map((qs) => { const ma = qs.reduce((s, q) => s + q.a, 0) / qs.length, mf = qs.reduce((s, q) => s + q.f, 0) / qs.length, sa = Math.max.apply(null, qs.map((q) => q.a)) - Math.min.apply(null, qs.map((q) => q.a)), sf = Math.max.apply(null, qs.map((q) => q.f)) - Math.min.apply(null, qs.map((q) => q.f)); return { qs: qs, ma: ma, mf: mf, alongLane: sa >= sf }; });
      R.sort((a, b) => (Math.abs(a.mf - b.mf) > 0.3 ? a.mf - b.mf : a.ma - b.ma));
      let k = 0; R.forEach((r) => { r.qs.sort((a, b) => (r.alongLane ? a.a - b.a : a.f - b.f)); const k0 = k, nr = r.qs.length; r.qs.forEach((q) => { k++; out.push({ code: p.code, n: k, x: q.X, z: q.Z, sw: q.sw, end: k === k0 + 1 || k === k0 + nr, near: k0 + nr - k < 3 || k - k0 < 3 }); }); });
    });
    return out;
  },
  flSnHide() { const S = this.flSn; if (S && S.el && S.el.style.display !== 'none') S.el.style.display = 'none'; if (S) S.sig = ''; },
  flSnTick() {
    const u = this.ui(), rm = this.flRm && this.flRm(), on = !!(this.flowOn && this.flowOn(u) && rm && rm.g && !this.flE && this.T && this.labelsEl && this.labelsEl.style.visibility !== 'hidden');
    if (!on) { this.flSnHide(); return; }
    let S = this.flSn;
    if (!S || !S.el || !S.el.isConnected) {
      const st = this.labelsEl.parentNode; if (!st) return;
      const el = document.createElement('div'); el.setAttribute('data-noreserve', '1'); el.setAttribute('data-stallnums', '1'); el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:' + (getComputedStyle(this.labelsEl).zIndex || 'auto');
      st.insertBefore(el, this.labelsEl.nextSibling); S = this.flSn = { el: el, rm: null, pens: null, rev: -1, tags: [], sig: '' };
    }
    const typesKey = (this.M().types || []).length + ':' + (this.hist ? this.hist.cur.length + '|' + this.hist.past.length : '');
    if (S.rm !== rm || S.pens !== rm.pens || S.types !== typesKey) {
      S.rm = rm; S.pens = rm.pens; S.types = typesKey; S.sig = '';
      const list = this.flSnBuild(rm);
      while (S.tags.length < list.length) { const d = document.createElement('span'); d.style.cssText = "position:absolute; left:0; top:0; min-width:15px; height:15px; padding:0 3px; box-sizing:border-box; border-radius:4px; background:rgba(255,255,255,0.78); color:#56615A; font:500 11px/15px Geist, Inter, system-ui, sans-serif; font-variant-numeric:tabular-nums; text-align:center; white-space:nowrap; will-change:transform; display:none"; S.el.appendChild(d); S.tags.push({ el: d }); }
      S.tags.forEach((g, i) => { const q = list[i]; g.q = q || null; if (q) { if (g.el.textContent !== String(q.n)) g.el.textContent = String(q.n); } else g.el.style.display = 'none'; });
      S.n = list.length;
    }
    if (!S.n) { if (S.el.style.display !== 'none') S.el.style.display = 'none'; return; }
    const cam = this.cam, k = this.flDtK || 0, sig = [this.W, this.H, Math.round(cam.tx * 200), Math.round(cam.tz * 200), Math.round(cam.dist * 200), Math.round(cam.yaw * 2000), Math.round(cam.pitch * 2000), Math.round(k * 20), this.flSig].join('|');
    if (sig === S.sig) return;
    S.sig = sig; S.el.style.display = '';
    const T = this.T, v = this.flSnV || (this.flSnV = new T.Vector3()), ppm = this.ppm ? this.ppm() : 30, y = this.Y.YF + 0.15 + 0.12 * k;
    rm.g.updateWorldMatrix(true, false); // the room and its parents only (not its thousands of children)
    // where the panels and bars are, and the pen codes: a tag there stays hidden
    // (the panels do not move with the camera: read once per screen change, or every half second)
    const now = performance.now(), rk = this.W + '|' + this.H + '|' + (this.FL ? this.FL.rev : 0);
    if (!S.rsv || S.rk !== rk || now - S.rt > 500) {
      const stage = this.labelsEl.parentNode, sb = stage.getBoundingClientRect(), rsv = [];
      Array.prototype.forEach.call(stage.children, (el) => { if (el === this.mountEl || el === this.labelsEl || el === S.el || el.getAttribute('data-noreserve')) return; const cs = getComputedStyle(el); if (cs.position !== 'absolute' || cs.visibility === 'hidden' || cs.display === 'none') return; const b = el.getBoundingClientRect(); if (b.width > 0 && b.width < this.W * 0.995) rsv.push([b.left - sb.left, b.top - sb.top, b.right - sb.left, b.bottom - sb.top]); });
      if (this.flEl) Array.prototype.forEach.call(this.flEl.querySelectorAll('[data-rsv]'), (el) => { const b = el.getBoundingClientRect(); if (b.width > 0) rsv.push([b.left - sb.left, b.top - sb.top, b.right - sb.left, b.bottom - sb.top]); });
      S.rsv = rsv; S.rk = rk; S.rt = now;
    }
    const rsv = S.rsv;
    const codes = []; this.labels.forEach((L) => { if (L.kind !== 'ground' && L.kind !== 'ghost' && L.shown && L.el.style.display !== 'none' && L.w) codes.push([L.sx - L.w / 2 - 3, L.sy - L.h / 2 - 3, L.sx + L.w / 2 + 3, L.sy + L.h / 2 + 3]); });
    const hit = (x0, y0, x1, y1, list) => list.some((b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]);
    const put = [];
    S.tags.forEach((g) => {
      const q = g.q; if (!q) return;
      const px = (q.sw || 65) * 0.01 * ppm, every = px >= 19 ? 1 : px >= 9 ? 5 : 0;
      let show = every > 0 && (every === 1 || q.end || (q.n % 5 === 0 && !q.near)); // (far away: the first and the last of each row, and every fifth between them)
      let sx = 0, sy = 0;
      if (show) { v.set(q.x, y, q.z); rm.g.localToWorld(v); const s = this.flS(v); sx = s.x; sy = s.y; const hw = 9; show = sx > 0 && sy > 0 && sx < this.W && sy < this.H && !hit(sx - hw, sy - 8, sx + hw, sy + 8, rsv) && !hit(sx - hw, sy - 8, sx + hw, sy + 8, codes); }
      if (!show) { if (g.el.style.display !== 'none') g.el.style.display = 'none'; return; }
      // (a number never lies on another)
      if (hit(sx - 8, sy - 7, sx + 8, sy + 7, put)) { if (g.el.style.display !== 'none') g.el.style.display = 'none'; return; }
      put.push([sx - 8, sy - 7, sx + 8, sy + 7]);
      if (g.el.style.display === 'none') g.el.style.display = '';
      g.el.style.transform = 'translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px) translate(-50%,-50%)';
    });
  }
});
