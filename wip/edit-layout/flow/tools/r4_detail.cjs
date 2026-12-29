const fs = require('fs'), f = process.argv[2] + '/flow.ui.js';
let s = fs.readFileSync(f, 'utf8');
const a = s.indexOf('  // ----- close up: the real pen models'), b = s.indexOf('  // the pen type of the document a tray item stands for');
if (a < 0 || b < 0) throw new Error('markers');
const NEW = `  // ----- close up: past one zoom step every pen of the room turns into its real model at once (never a mix of tiles and models);
  // the models rise out of the floor and sink back, one instanced set per pen size so a whole barn stays light -----
  flSpecFor(typeId) { const t = this.M().types.find((x) => x.id === typeId) || {}; return PEN_KIT.specForType(t); },
  flDtWant() { if (!this.cam || !this.ppm) return false; const k = this.ppm(), was = (this.flDtK || 0) > 0.5; return k >= (was ? 23 : 27); },
  // one pen size of one pen type, built once: its meshes flattened to (geometry, material, local matrices)
  flDtTemplate(p) {
    const T = this.T, t = this.M().types.find((x) => x.id === p.t) || {}, fr = p.front || [0, 1];
    const depth = fr[0] ? p.sx : p.sz, wide = fr[0] ? p.sz : p.sx, w = Math.max(40, Math.round(wide * 100)), l = Math.max(80, Math.round(depth * 100));
    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());
    if (C.has(key)) return C.get(key);
    let tp = null;
    try {
      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;
      const b = this.kit2.buildPen(sp), by = new Map(), mt = new T.Matrix4();
      b.root.updateMatrixWorld(true);
      b.root.traverse((o) => {
        if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
        const k = o.geometry.uuid + '|' + o.material.uuid;
        let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], cast: o.castShadow, recv: o.receiveShadow }; by.set(k, q); }
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(o.matrixWorld.clone().multiply(mt)); } } else q.ms.push(o.matrixWorld.clone());
      });
      tp = { parts: Array.from(by.values()), geos: b.geos };
    } catch (e) { console.error(e); }
    if (C.size > 80) { C.forEach((v) => { if (v) (v.geos || []).forEach((g) => { try { g.dispose(); } catch (x) { /* ignore */ } }); }); C.clear(); }
    C.set(key, tp); return tp;
  },
  flDtBuild(rm) {
    const T = this.T, dg = new T.Group(), sets = new Map(), pose = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), sc = new T.Vector3();
    rm.pens.forEach((p) => {
      if (p.shape != null || !p.t) return;
      const tp = this.flDtTemplate(p); if (!tp) return;
      const fr = p.front || [0, 1], key = (sets.size, tp) ;
      let s = sets.get(tp); if (!s) { s = { tp: tp, n: [], m: [] }; sets.set(tp, s); }
      pos.set(p.x, 0, p.z); q.setFromAxisAngle(up, Math.atan2(fr[0], -fr[1])); sc.set(p.mirror ? -0.01 : 0.01, 0.01, 0.01);
      pose.compose(pos, q, sc);
      (p.mirror ? s.m : s.n).push(pose.clone());
    });
    const mx = new T.Matrix4().makeScale(-1, 1, 1), mt = new T.Matrix4();
    sets.forEach((s) => [[s.n, false], [s.m, true]].forEach((pair) => {
      const poses = pair[0], mir = pair[1]; if (!poses.length) return;
      // a mirrored set: the mesh carries the mirror (so faces still face out) and each pen undoes it
      s.tp.parts.forEach((pt) => {
        const im = new T.InstancedMesh(pt.geo, pt.mat, poses.length * pt.ms.length);
        let i = 0; poses.forEach((P) => pt.ms.forEach((L) => { mt.multiplyMatrices(P, L); if (mir) mt.premultiply(mx); im.setMatrixAt(i++, mt); }));
        if (mir) im.scale.set(-1, 1, 1);
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = !!pt.cast; im.receiveShadow = !!pt.recv; im.raycast = () => {};
        dg.add(im);
      });
    }));
    dg.position.y = this.Y.YF + 0.12; dg.scale.y = 0.001; dg.visible = false;
    return dg;
  },
  flDetail() {
    const rm = this.flRm(), on = !!(this.flowOn() && rm && this.T && this.kit2 && this.cam && !this.flE);
    const want = on && this.flDtWant();
    let d = this.flDt;
    if (d && (d.rm !== rm || d.pens !== (rm && rm.pens) || d.rev !== (this.flDtRev || 0))) { const k = this.flDtK; this.flDetailClear(); this.flDtK = d.rm === rm ? k : 0; d = null; }
    if (!d && want) { d = this.flDt = { rm: rm, pens: rm.pens, rev: this.flDtRev || 0, group: this.flDtBuild(rm), hid: null }; rm.g.add(d.group); }
    const now = performance.now(), dt = Math.min(0.06, (now - (this.flDtT || now)) / 1000); this.flDtT = now;
    const k0 = this.flDtK || 0, k = want ? Math.min(1, k0 + dt / 0.36) : Math.max(0, k0 - dt / 0.28);
    this.flDtK = k;
    if (!d) return;
    if (k !== k0 || d.k == null) {
      const e = want ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
      d.group.visible = k > 0.002; d.group.scale.y = Math.max(0.001, e); d.k = k; this.dirty = true;
    }
    // the flat marks (a bar for the trough, a cube for the drinker) step aside once the models are half up
    if (k > 0.5 && !d.hid) {
      const zero = new this.T.Matrix4().makeScale(0, 0, 0), mt = new this.T.Matrix4(); d.hid = [];
      (rm.marks || []).forEach((m) => { const n = (m.userData.codes || []).length; for (let i = 0; i < n; i++) { m.getMatrixAt(i, mt); d.hid.push({ m: m, i: i, mt: mt.clone() }); m.setMatrixAt(i, zero); } m.instanceMatrix.needsUpdate = true; });
    } else if (k <= 0.5 && d.hid) { d.hid.forEach((s) => { s.m.setMatrixAt(s.i, s.mt); s.m.instanceMatrix.needsUpdate = true; }); d.hid = null; }
  },
  flDetailClear() {
    const d = this.flDt; this.flDtK = 0; if (!d) return;
    if (d.hid) d.hid.forEach((s) => { s.m.setMatrixAt(s.i, s.mt); s.m.instanceMatrix.needsUpdate = true; });
    if (d.group) { if (d.group.parent) d.group.parent.remove(d.group); d.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    this.flDt = null; this.dirty = true;
  },
`;
s = s.slice(0, a) + NEW + s.slice(b);
fs.writeFileSync(f, s);
console.log('ok');
