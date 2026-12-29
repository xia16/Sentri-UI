// ======================= dragging a pen type: you hold the pen itself =======================
// Over the panel the pen type shows as its 3D icon (no card); over the room it is the pen's 3D model, held a little above the
// floor, turned the way the lane under it faces. Over a drop spot it glides to where the first new pen will stand.
Object.assign(Component.prototype, {
  // the type's model, parts flattened (geometry and materials shared with the room's 3D pens), cached by type and size
  flGhTpl(pre) {
    const T = this.T, t = this.M().types.find((x) => x.id === pre.id) || null;
    const w = Math.round((t && t.w) || pre.w || 100), l = Math.round((t && t.l) || pre.l || 200);
    const key = 'gh:' + pre.id + ':' + JSON.stringify([(t && t.parts) || null, (t && t.wallH) || 0, (t && t.floor) || 0]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      this.kit2 = this.kit2 || PEN_KIT.PenKit(T);
      const sp = t ? PEN_KIT.specForType(t) : PEN_KIT.mkSpec(PEN_KIT.baseOf({ id: pre.id }), 1).spec; sp.w = w; sp.l = l;
      const b = this.kit2.buildPen(sp), by = new Map(), mt = new T.Matrix4();
      b.root.updateMatrixWorld(true);
      b.root.traverse((o) => {
        if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
        const k = o.geometry.uuid + '|' + o.material.uuid;
        let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [] }; by.set(k, q); }
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(o.matrixWorld.clone().multiply(mt)); } } else q.ms.push(o.matrixWorld.clone());
      });
      tp = { parts: Array.from(by.values()), geos: b.geos, w: w, l: l };
    } catch (e) { console.error(e); }
    C.set(key, tp); return tp;
  },
  flGhMake(tp) {
    const T = this.T, g = new T.Group(), inner = new T.Group();
    tp.parts.forEach((pt) => {
      const im = new T.InstancedMesh(pt.geo, pt.mat, pt.ms.length);
      pt.ms.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {};
      inner.add(im);
    });
    inner.scale.set(0.01, 0.01, 0.01); g.add(inner);
    return g;
  },
  // a point of the lane (u across, v along, cm) in the room's own space (metres), where its pens are placed
  flLocal(rm, u, v) { const g = rm.gm; return { x: -g.W / 2 + g.ou + u * 0.01, z: g.L / 2 - g.ov - (g.vflip ? g.dL - v * 0.01 : v * 0.01) }; },
  // which way a lane's pens face (+1 / -1 across): the wider corridor beside it, as the engine lays them out
  flLaneFront(g, i) {
    const ln = g.lanes[i], r = this.flRoom(); if (!ln) return 1;
    const byX = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), k = byX.indexOf(ln.inline ? g.lanes[ln.root] : ln);
    const left = k > 0 ? ln.x0 - byX[k - 1].x1 : ln.x0, right = k >= 0 && k < byX.length - 1 ? byX[k + 1].x0 - ln.x1 : g.dW - ln.x1;
    let f = right > left + 1 ? 1 : left > right + 1 ? -1 : ((ln.x0 + ln.x1) / 2 <= g.dW / 2 ? 1 : -1);
    if ((((r && r.lanes) || [])[i] || {}).flip) f = -f;
    return f;
  },
  // where the held pen goes: over a drop spot, the first new pen's place (raised); elsewhere under the pointer, turned like the nearest lane
  flGhPose(d, t, cx, cy) {
    const rm = this.flRm(), g = this.flGeom(); if (!rm || !g || !rm.gm) return null;
    const tp = this.flGhTpl(d.pre); if (!tp) return null;
    const w = tp.w, l = tp.l, base = this.Y.YF + 0.12;
    const rot = (f) => (f > 0 ? Math.PI / 2 : -Math.PI / 2);
    if (t) {
      const L = this.flLane(g, t.lane); if (!L) return null;
      if (L.row) { const q = this.flUV(g, L, L.um, L.end + w / 2), p = this.flLocal(rm, q[0], q[1]); return { x: p.x, y: base + 0.22, z: p.z, r: L.ln.at === 'door' ? Math.PI : 0, snap: true }; }
      const f = (L.ln && L.ln.hold) || this.flLaneFront(g, t.lane), u = f > 0 ? L.u1 - l / 2 : L.u0 + l / 2;
      let v, lift = 0.22;
      const k = String(t.key || '')[0];
      if (k === 'l') v = L.s + w / 2;
      else if (k === 'c' && L.cont) v = L.cont.v0 + w / 2;
      else if (t.at != null && t.at < L.runs.length) { v = L.runs[t.at].v0; lift = 0.6; }
      else v = L.end + (L.cont ? L.cont.gap : 0) + w / 2;
      const p = this.flLocal(rm, u, v);
      return { x: p.x, y: base + lift, z: p.z, r: rot(f), snap: true };
    }
    // the floor under the pointer, in the room's space
    const T = this.T, c = this.renderer.domElement, b = c.getBoundingClientRect();
    const rc = this.flRay || (this.flRay = new T.Raycaster());
    rc.setFromCamera(new T.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1), this.camera);
    rm.g.updateMatrixWorld();
    const o = new T.Vector3(0, base, 0).applyMatrix4(rm.g.matrixWorld), pl = new T.Plane(new T.Vector3(0, 1, 0), -o.y), hit = new T.Vector3();
    if (!rc.ray.intersectPlane(pl, hit)) return null;
    const loc = rm.g.worldToLocal(hit.clone());
    const u = (loc.x - (-rm.gm.W / 2 + rm.gm.ou)) * 100;
    let best = -1, bd = 1e9; g.lanes.forEach((ln, i) => { const dd = Math.abs(u - (ln.x0 + ln.x1) / 2); if (dd < bd) { bd = dd; best = i; } });
    return { x: loc.x, y: base + 0.45, z: loc.z, r: rot(best >= 0 ? this.flLaneFront(g, best) : 1), snap: false };
  },
  // each frame while a pen type is held: the model glides to where it should be (no jumps)
  flGhTick() {
    const F = this.FL, d = F && F.drag, rm = this.flRm();
    const want = !!(d && d.on && d.scene && d.pose && rm && this.T);
    let G = this.flGh;
    if (!want) { if (G) { G.rm.g.remove(G.g); G.g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); this.flGh = null; this.dirty = true; } return; }
    if (!G || G.rm !== rm || G.id !== d.pre.id) {
      if (G) { G.rm.g.remove(G.g); G.g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); }
      const tp = this.flGhTpl(d.pre); if (!tp) return;
      G = this.flGh = { rm: rm, id: d.pre.id, g: this.flGhMake(tp), at: null, t: 0 };
      rm.g.add(G.g);
    }
    const goal = d.pose, now = performance.now(), dt = G.t ? Math.min(0.05, (now - G.t) / 1000) : 0; G.t = now;
    if (!G.at || d.enter) { G.at = { x: goal.x, y: goal.y, z: goal.z, r: goal.r }; d.enter = false; }
    const a = G.at, kk = 1 - Math.exp(-dt * 18);
    let dr = goal.r - a.r; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    a.x += (goal.x - a.x) * kk; a.y += (goal.y - a.y) * kk; a.z += (goal.z - a.z) * kk; a.r += dr * kk;
    G.g.position.set(a.x, a.y, a.z); G.g.rotation.y = a.r;
    if (Math.abs(goal.x - a.x) + Math.abs(goal.y - a.y) + Math.abs(goal.z - a.z) + Math.abs(dr) > 0.003) this.dirty = true;
  },
  // the icon held over the panel: the type's 3D picture with its background taken out
  flIconUrl(pre) {
    const I = this.flIcons || (this.flIcons = {}), id = pre.id;
    if (I[id] !== undefined) return I[id];
    I[id] = null;
    const src = this.flThumbUrl(pre); if (!src) { delete I[id]; return null; }
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
        const px = cx.getImageData(0, 0, cv.width, cv.height), a = px.data;
        // the background (the clear colour and the pad under the pen) is taken out from the edges in: the pen itself keeps its light parts
        const W = cv.width, H = cv.height, bgs = [[238, 240, 230], [224, 221, 211]], seen = new Uint8Array(W * H), st = [];
        const dist = (i) => { let dm = 1e9; bgs.forEach((c) => { const dd = Math.abs(a[i] - c[0]) + Math.abs(a[i + 1] - c[1]) + Math.abs(a[i + 2] - c[2]); if (dd < dm) dm = dd; }); return dm; };
        for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); } for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
        while (st.length) {
          const p = st.pop(); if (seen[p]) continue; seen[p] = 1;
          const dm = dist(p * 4); if (dm >= 40) continue;
          a[p * 4 + 3] = dm < 12 ? 0 : Math.round(255 * (dm - 12) / 28);
          const x = p % W, y = (p - x) / W;
          if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (y > 0) st.push(p - W); if (y < H - 1) st.push(p + W);
        }
        cx.putImageData(px, 0, 0); I[id] = cv.toDataURL('image/png');
        const gh = this.flEl && this.flEl.querySelector('[data-ghost] [data-gico]'); if (gh) gh.style.backgroundImage = 'url(' + I[id] + ')';
      } catch (e) { I[id] = src; }
    };
    img.src = src;
    return null;
  }
});

// ======================= dragging a part in Edit these pens: you hold the part itself =======================
// Over the panels it shows as its 3D picture; over the pen it is its 3D model, held up under the pointer and turned to the
// nearest wall. Over a drop spot it glides to where the part will stand, held a little above it until you let go (what it
// moves aside shows as before); let go and it is the part.
const FL_WALL_RY = { front: Math.PI, back: 0, left: Math.PI / 2, right: -Math.PI / 2 };
Object.assign(Component.prototype, {
  // the model group of part i of a build
  flEdFitOf(b, parts, i) {
    const p = parts && parts[i]; if (!b || !p) return null; const f = b.fits;
    if (FL_HEAT(p.kind)) return this.flEdHeatFit(f, parts, p);
    if (p.kind === 'crate') return f.crate || null;
    return f['p' + i] || null;
  },
  flEdWallRy(at) { const a = String(at || ''); if (FL_WALL_RY[a] != null) return FL_WALL_RY[a]; return /^b/.test(a) ? 0 : Math.PI; },
  // how a held part is turned where it stands: by its wall, or on the open floor by the side it is used from
  flEdSnapRy(s) { return s.at === 'middle' ? this.flEdWallRy(FL_OPP[(s.opt && s.opt.side) || 'front']) : this.flEdWallRy(s.at); },
  flEdTurns(kind) { return kind === 'feeder' || kind === 'drinker' || kind === 'gate' || kind === 'stalls'; },
  // the held model: the part as it stands (a placed one) or put on its first drop spot (one from the tray), built on its own
  // and flattened like the held pen of the room (centred on itself, in the pen's centimetres)
  flEdGhTplMake(d) {
    const T = this.T, E = this.flE, ed = this.FL.ed; this.flEdGhFree();
    if (!E || !ed || !this.kit2 || d.kind === 'area') return;
    let parts = ed.parts, w = ed.w, l = ed.l, i = d.idx, at = d.idx >= 0 && ed.parts[d.idx] ? (ed.parts[d.idx].at === 'middle' ? FL_OPP[(ed.parts[d.idx].opt && ed.parts[d.idx].opt.side) || 'front'] : ed.parts[d.idx].at) : null;
    try {
      if (!(d.idx >= 0)) {
        const e0 = Object.assign({}, ed, { parts: [] }), ms = E.spots ? E.spots.children : []; let res = null;
        for (let k = 0; k < ms.length && !res; k++) {
          const s = this.flEdSnap(d.kind, ms[k].position.x * 100, ms[k].position.z * 100, e0, -1, []); if (!s || s.full) continue;
          const part = Object.assign({ kind: d.kind }, this.flEdDefaults(ed, d.kind), s);
          if (d.kind === 'stalls' && s.n == null) part.n = this.flEdBankN(e0, s.at, -1);
          const r = this.flEdPlace(e0, part, -1); if (r.parts) { res = r; at = s.at; }
        }
        if (!res) return;
        parts = res.parts; w = res.w; l = res.l; i = -1;
        for (let k = parts.length - 1; k >= 0; k--) if (parts[k].kind === d.kind) { i = k; break; }
      }
      const b = this.kit2.buildPen(this.flEdSpec(ed, parts, w, l)), fit = this.flEdFitOf(b, parts, i);
      if (!fit) { b.geos.forEach((g) => { try { g.dispose(); } catch (e) { /* ignore */ } }); return; }
      b.root.updateMatrixWorld(true);
      const bx = new T.Box3().setFromObject(fit), c = bx.getCenter(new T.Vector3()), off = new T.Matrix4().makeTranslation(-c.x, 0, -c.z), by = new Map(), mt = new T.Matrix4();
      fit.traverse((o) => {
        if (!o.isMesh || !o.visible || Array.isArray(o.material) || (o.userData && o.userData.ghost)) return;
        const k = o.geometry.uuid + '|' + o.material.uuid; let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [] }; by.set(k, q); }
        if (o.isInstancedMesh) { for (let n = 0; n < o.count; n++) { o.getMatrixAt(n, mt); q.ms.push(off.clone().multiply(o.matrixWorld).multiply(mt)); } } else q.ms.push(off.clone().multiply(o.matrixWorld));
      });
      const tp = { parts: Array.from(by.values()), geos: b.geos, at: at, kind: d.kind, size: bx.getSize(new T.Vector3()) };
      tp.icon = this.flEdGhIcon(tp);
      this.flEdGhT = tp;
    } catch (e) { console.error(e); }
  },
  // its 3D picture for over the panels: the held model drawn on a clear background
  flEdGhIcon(tp) {
    const T = this.T, mr = this.renderer, W = 160, H = 128; if (!T || !mr || !tp.parts.length) return null;
    if (!this.flEdIS) {
      const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0xd8dccb, 1.7));
      const dl = new T.DirectionalLight(0xfff3e2, 1.6); dl.position.set(-300, 600, 400); sc.add(dl);
      this.flEdIS = { sc: sc, cam: new T.PerspectiveCamera(30, W / H, 1, 20000) };
    }
    const S = this.flEdIS, g = this.flGhMake(tp); g.children[0].scale.set(1, 1, 1);
    const ps = mr.getPixelRatio(), sz = mr.getSize(new T.Vector2()), cc = mr.getClearColor(new T.Color()), ca = mr.getClearAlpha();
    let url = null;
    try {
      S.sc.add(g); g.updateMatrixWorld(true);
      const bx = new T.Box3().setFromObject(g), ctr = bx.getCenter(new T.Vector3()), rad = Math.max(20, bx.getSize(new T.Vector3()).length() / 2), dd = rad / Math.tan(0.2618) * 1.02;
      S.cam.position.set(ctr.x + dd * Math.sin(0.95) * Math.sin(0.62), ctr.y + dd * Math.cos(0.95), ctr.z + dd * Math.sin(0.95) * Math.cos(0.62)); S.cam.lookAt(ctr);
      mr.setPixelRatio(1); mr.setSize(W, H, false); mr.setClearColor(0x000000, 0);
      mr.render(S.sc, S.cam); url = mr.domElement.toDataURL('image/png');
    } catch (e) { console.error(e); }
    try { mr.setPixelRatio(ps); mr.setSize(sz.x, sz.y, false); mr.setClearColor(cc, ca); } catch (e) { /* ignore */ }
    S.sc.remove(g); g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); });
    this.dirty = true;
    return url;
  },
  flEdGhFree() { const tp = this.flEdGhT; if (tp) { tp.geos.forEach((g) => { try { g.dispose(); } catch (e) { /* ignore */ } }); this.flEdGhT = null; } },
  // where the held part goes: on a drop spot, where the part now stands in the pen; elsewhere under the pointer, held up
  flEdGhGoal(d, x, y) {
    const E = this.flE, ed = this.FL.ed, T = this.T, tp = this.flEdGhT; d.gh3 = null; this.dirty = true;
    { const c = this.renderer.domElement.getBoundingClientRect(); if (!E || !tp || !(x - c.left > 250 && x - c.left < this.W - 366 && y > 80)) return; }
    const turn = this.flEdTurns(d.kind), r0 = this.flEdWallRy(tp.at);
    if (d.snap && d.join) {
      // across the wall the new stall stands where the row's model does (its open rear gates included); along it, at the row's end
      const jn = d.join, jp = d.parts[jn.j], fit = E.b && this.flEdRowsOf(jp) === 1 ? this.flEdFitOf(E.b, d.parts, jn.j) : null, rw = this.flEdBankRects(jp, d.w || ed.w, d.l || ed.l)[jn.ri || 0], jw = PEN_KIT.bankRows(PEN_KIT.bankOf(jp, 0), d.w || ed.w, d.l || ed.l)[jn.ri || 0]; if (!rw) return;
      const jat = jw.v ? (jw.sg < 0 ? 'left' : 'right') : (jw.sg < 0 ? 'back' : 'front'); let x = jn.x / 100, z = jn.z / 100;
      if (fit) { E.group.updateMatrixWorld(true); const c = E.group.worldToLocal(new T.Box3().setFromObject(fit).getCenter(new T.Vector3())); if (jn.side) x = c.x; else z = c.z; }
      d.gh3 = { x: x, z: z, y: 0.06, r: turn ? this.flEdWallRy(jat) - r0 : 0, snap: true, i: -1 }; return;
    }
    if (d.snap && d.parts && E.b) {
      let i = d.parts.length - 1; for (let k = d.parts.length - 1; k >= 0; k--) if (d.parts[k].kind === d.kind) { i = k; break; }
      // a row back to back is shown as it will stand; the held stall steps aside
      d.asIs = d.kind === 'stalls' && d.parts[i].at === 'middle' && !(d.parts[i].opt && d.parts[i].opt.single) && !(d.idx >= 0); if (d.asIs) return;
      const fit = this.flEdFitOf(E.b, d.parts, i);
      if (fit) { E.group.updateMatrixWorld(true); const c = E.group.worldToLocal(new T.Box3().setFromObject(fit).getCenter(new T.Vector3())); fit.visible = false; this.dirty = true; d.gh3 = { x: c.x, z: c.z, y: 0.06, r: turn ? this.flEdSnapRy(d.snap) - r0 : 0, snap: true, i: i }; return; }
    }
    const pt = this.flEdPt(x, y); if (!pt) return;
    const hw = ed.w / 2, hl = ed.l / 2, dd = { left: pt.x + hw, right: hw - pt.x, back: pt.z + hl, front: hl - pt.z }, near = Object.keys(dd).sort((a, b) => dd[a] - dd[b])[0];
    d.gh3 = { x: pt.x / 100, z: pt.z / 100, y: 0.2, r: turn ? this.flEdWallRy(near) - r0 : 0, snap: false };
  },
  // each frame while a part is held: the model glides to where it should be (the part's own model in the pen stays hidden)
  flEdGhTick() {
    const E = this.flE, ed = this.FL && this.FL.ed, d = ed && ed.drag, live = !!(E && d && d.on);
    let G = this.flEdGh;
    const drop = () => { if (G) { G.p.remove(G.g); G.g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); this.flEdGh = G = null; this.dirty = true; } };
    if (!live) { drop(); this.flEdGhFree(); return; }
    const tp = this.flEdGhT; if (!tp) { drop(); return; }
    if (G && (G.p !== E.group || G.tp !== tp)) drop();
    if (!G) { G = this.flEdGh = { p: E.group, tp: tp, g: this.flGhMake(tp), at: null, t: 0 }; G.g.visible = false; E.group.add(G.g); }
    const goal = d.gh3;
    if (!goal) { if (G.g.visible) { G.g.visible = false; this.dirty = true; } G.at = null; return; }
    const now = performance.now(), dt = G.t ? Math.min(0.05, (now - G.t) / 1000) : 0; G.t = now;
    if (!G.at) G.at = { x: goal.x, y: goal.y, z: goal.z, r: goal.r };
    const a = G.at, kk = 1 - Math.exp(-dt * 18);
    let dr = goal.r - a.r; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    a.x += (goal.x - a.x) * kk; a.y += (goal.y - a.y) * kk; a.z += (goal.z - a.z) * kk; a.r += dr * kk;
    G.g.position.set(a.x, a.y, a.z); G.g.rotation.y = a.r;
    if (Math.abs(goal.x - a.x) + Math.abs(goal.z - a.z) + Math.abs(goal.y - a.y) + Math.abs(dr) > 0.002) this.dirty = true;
    if (goal.snap && E.b) { const fit = this.flEdFitOf(E.b, d.parts, goal.i); if (fit && fit.visible) { fit.visible = false; this.dirty = true; } }
    if (!G.g.visible) { G.g.visible = true; this.dirty = true; }
  }
});

// ======================= a pen type's picture, hovered: a bigger look at it, turning slowly =======================
// Rest the pointer on a pen type's row (Add pens, the type picker, New pen type, a lane's pens) and a card opens beside the
// list with that pen in 3D, spinning; leave the row, or press to drag, and it goes. A mouse only: a touch has no hover.
const FL_HOV_W = 360, FL_HOV_H = 270;
Object.assign(Component.prototype, {
  flHovBind() {
    const el = this.flEl; if (!el || this.flHovB === el) return; this.flHovB = el;
    const H0 = this.flHov || (this.flHov = {}), rowAt = (t) => (t && t.closest ? t.closest('[data-hov]') : null);
    el.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch' || H0.quiet) return; this.flHovAt(rowAt(e.target)); });
    el.addEventListener('pointermove', (e) => { if (!H0.quiet || e.pointerType === 'touch') return; if (Math.hypot(e.clientX - H0.qx, e.clientY - H0.qy) < 8) return; H0.quiet = false; this.flHovAt(rowAt(e.target)); });
    el.addEventListener('pointerout', (e) => { const t = e.target.closest ? e.target.closest('[data-hov]') : null; if (!t) return; const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-hov]') : null; if (to !== t) this.flHovAt(H0.quiet ? null : to); });
    el.addEventListener('pointerdown', (e) => { H0.quiet = true; H0.qx = e.clientX; H0.qy = e.clientY; this.flHovAt(null); }, true);
  },
  flHovAt(t) {
    const H = this.flHov || (this.flHov = {}); clearTimeout(H.tm);
    if (!t) { this.flHovHide(); return; }
    const id = t.getAttribute('data-hov'); if (H.on && H.id === id) { H.el = t; return; }
    // the panel may redraw meanwhile: the row is found again by its pen type
    H.tm = setTimeout(() => { const r = t.isConnected ? t : this.flEl && this.flEl.querySelector('[data-hov="' + id + '"]'); if (r && !H.quiet) this.flHovShow(id, r); }, H.on ? 80 : 300);
  },
  // the pen as the list means it: one of your types, or a pen type from the library
  flHovPre(id) { return this.flPreFor(id); },
  flHovShow(id, t) {
    const T = this.T, H = this.flHov; if (!T || !this.renderer || !this.ovEl) return;
    if (this.FL && (this.FL.drag || (this.FL.ed && this.FL.ed.drag))) return;
    const pre = this.flHovPre(id), tp = pre ? this.flGhTpl(pre) : null; if (!tp) return;
    if (!H.r) {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true }), mr = this.renderer;
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(FL_HOV_W, FL_HOV_H, false); r.setClearColor(0xffffff, 0);
      r.outputColorSpace = mr.outputColorSpace; r.toneMapping = mr.toneMapping; r.toneMappingExposure = mr.toneMappingExposure;
      const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0xd8dccb, 1.7)); const dl = new T.DirectionalLight(0xfff3e2, 1.6); dl.position.set(-3, 6, 4); sc.add(dl);
      const card = document.createElement('div'); card.setAttribute('data-hovcard', '1'); card.setAttribute('data-noreserve', '1'); card.setAttribute('aria-hidden', 'true');
      card.style.cssText = 'position:absolute; left:0; top:0; width:' + FL_HOV_W + 'px; height:' + FL_HOV_H + 'px; z-index:34; pointer-events:none; background:#fff; border-radius:16px; box-shadow:0 12px 32px rgba(17,21,17,.22); overflow:hidden; opacity:0; transition:opacity .14s';
      r.domElement.style.cssText = 'display:block; width:' + FL_HOV_W + 'px; height:' + FL_HOV_H + 'px';
      card.appendChild(r.domElement);
      const nm = document.createElement('div'); nm.style.cssText = 'position:absolute; left:14px; top:12px; right:14px; font-size:14px; line-height:18px; font-weight:600; color:#1E2A22; white-space:nowrap; overflow:hidden; text-overflow:ellipsis'; card.appendChild(nm); H.nm = nm;
      Object.assign(H, { r: r, sc: sc, card: card, cam: new T.PerspectiveCamera(30, FL_HOV_W / FL_HOV_H, 0.05, 200), padM: new T.MeshStandardMaterial({ color: 0xE0DDD3, roughness: 1 }) });
    }
    if (!H.card.isConnected) this.ovEl.appendChild(H.card);
    H.nm.textContent = pre.name || '';
    this.flHovDrop();
    const g = new T.Group(), m = this.flGhMake(tp), pad = new T.Mesh(new T.BoxGeometry(tp.w * 0.01 + 0.5, 0.05, tp.l * 0.01 + 0.5), H.padM);
    pad.position.y = -0.025; g.add(pad); g.add(m); H.sc.add(g);
    const bx = new T.Box3().setFromObject(m), ctr = bx.getCenter(new T.Vector3()), rad = Math.max(0.5, bx.getSize(new T.Vector3()).length() / 2), d = rad / Math.sin(15 * Math.PI / 180) * 0.98, el = 0.62;
    H.cam.position.set(ctr.x, ctr.y + d * Math.sin(el), ctr.z + d * Math.cos(el)); H.cam.lookAt(ctr.x, ctr.y * 0.8, ctr.z);
    Object.assign(H, { on: true, id: id, el: t, g: g, pad: pad, a: 0.6, t0: 0 }); g.rotation.y = H.a;
    this.flHovPlace(); H.card.style.opacity = '1';
    if (!H.raf) { const step = (now) => { H.raf = 0; if (!H.on) return; this.flHovTick(now); H.raf = requestAnimationFrame(step); }; H.raf = requestAnimationFrame(step); }
  },
  // beside the row it stands for, outside the list: to its left, or to its right where the left has no room
  flHovPlace() {
    const H = this.flHov, b = this.ovEl.getBoundingClientRect(), r = H.el.getBoundingClientRect(); let pn = H.el; while (pn.parentElement && pn.parentElement !== this.flEl) pn = pn.parentElement; const lr = pn.getBoundingClientRect(); // the panel the row sits in
    let x = Math.min(r.left, lr.left) - b.left - 14 - FL_HOV_W; if (x < 8) x = Math.max(r.right, lr.right) - b.left + 14;
    const y = Math.max(84, Math.min(b.height - 16 - FL_HOV_H, r.top - b.top + r.height / 2 - FL_HOV_H / 2));
    H.card.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  },
  flHovTick(now) {
    const H = this.flHov;
    if (!H.el || !H.el.isConnected) { const again = this.flEl && this.flEl.querySelector('[data-hov="' + H.id + '"]'); if (!again) { this.flHovHide(); return; } H.el = again; }
    if (this.FL && (this.FL.drag || (this.FL.ed && this.FL.ed.drag))) { this.flHovHide(); return; }
    const dt = H.t0 ? Math.min(0.05, (now - H.t0) / 1000) : 0; H.t0 = now; H.a += dt * 0.5; H.g.rotation.y = H.a;
    this.flHovPlace(); H.r.render(H.sc, H.cam);
  },
  flHovDrop() { const H = this.flHov; if (H && H.g) { H.sc.remove(H.g); H.g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); if (H.pad) H.pad.geometry.dispose(); H.g = null; H.pad = null; } },
  flHovHide() {
    const H = this.flHov; if (!H) return; clearTimeout(H.tm); if (!H.on) return;
    H.on = false; H.id = null; if (H.raf) { cancelAnimationFrame(H.raf); H.raf = 0; }
    if (H.card) H.card.style.opacity = '0';
    clearTimeout(H.tg); H.tg = setTimeout(() => { if (!H.on) this.flHovDrop(); }, 160);
  }
});
