// Round 2 (18 Dec): Edit pen keeps the room round the pen, greyed; the room is moved so the pen being edited lies under the editor's pen
const fs = require('fs'), path = require('path'); const p = path.join(process.argv[2], 'flow.ed.js'); let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { const c = s.split(a).length - 1; if (c !== 1) throw new Error('expected one of ' + JSON.stringify(a.slice(0, 90)) + ', found ' + c); s = s.replace(a, b); };
// enter: after hiding the scene, bring the room back as greyed context (edit mode only), then build the pen
rep("    this.renderer.setClearColor(0xECEEE5, 1);\n    this.flEdBuild();", "    this.renderer.setClearColor(0xECEEE5, 1);\n    this.flEdContext(true);\n    this.flEdBuild();");
// leave: the room back where it was, in its own colours
rep("    const E = this.flE; if (!E) return;\n    this.flEdDisposePen(); this.flEdSpotsClear(); this.flEdHlClear();", "    const E = this.flE; if (!E) return;\n    this.flEdContext(false);\n    this.flEdDisposePen(); this.flEdSpotsClear(); this.flEdHlClear();");
// in the room the pad is the pen's own floor, not a plinth that spills onto the neighbours
rep("pg = new T.BoxGeometry((W + 70) * 0.01, 0.09, (L + 70) * 0.01)", "pg = new T.BoxGeometry((W + (E.ctx ? 4 : 70)) * 0.01, 0.09, (L + (E.ctx ? 4 : 70)) * 0.01)");
// a saved edit rebuilds the room under the veil: keep the rebuilt room out of sight until the editor has gone
rep("    if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }\n    const info = res.info || {}, lane = ed.lane;", "    if (res.problems.length) { ed.err = res.problems[0]; this.flEdBump(); return; }\n    this.flEdContextHide();\n    const info = res.info || {}, lane = ed.lane;");
const fn = `
  // ======================= the room round the pen: greyed context =======================
  flEdContext(on) {
    const E = this.flE, T = this.T; if (!E || !T) return false;
    if (!on) {
      const c = E.ctx; if (!c) return false;
      c.mats.forEach((q) => { q[0].material = q[1]; });
      c.vis.forEach((q) => { q[0].visible = q[1]; });
      c.saved.forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });
      c.g.position.copy(c.pos); c.g.quaternion.copy(c.quat); c.g.scale.copy(c.scl); c.g.updateMatrixWorld(true);
      E.ctx = null; this.dirty = true; return true;
    }
    const ed = this.FL && this.FL.ed, rm = this.flRm();
    if (!ed || ed.mode !== 'edit' || !rm || !rm.g || !rm.g.parent) return false;
    const pp = (rm.pens || []).find((q) => q.code === ed.code); if (!pp) return false;
    const g = rm.g, c = E.ctx = { g: g, pos: g.position.clone(), quat: g.quaternion.clone(), scl: g.scale.clone(), mats: [], vis: [], saved: [] };
    // the room shows again, and only the room: its ancestors are shown, their other children (other rooms, the site) stay hidden
    const chain = []; for (let o = g; o && o !== this.scene; o = o.parent) chain.push(o);
    chain.forEach((o) => { if (!o.visible) { c.vis.push([o, false]); o.visible = true; } const par = o.parent; if (par && par !== this.scene) par.children.forEach((sb) => { if (sb !== o && chain.indexOf(sb) < 0 && sb.visible) { c.vis.push([sb, true]); sb.visible = false; } }); });
    // the room is moved so the pen being edited lands on the editor's pen (the editor keeps its own square frame)
    const fr = pp.front || [0, 1], th = Math.atan2(fr[0], -fr[1]);
    const pose = new T.Matrix4().compose(new T.Vector3(pp.x, this.Y.YF + 0.12, pp.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), th), new T.Vector3(1, 1, 1));
    const want = new T.Matrix4().makeTranslation(E.group.position.x, 0, E.group.position.z).multiply(pose.invert());
    g.parent.updateMatrixWorld(true);
    new T.Matrix4().copy(g.parent.matrixWorld).invert().multiply(want).decompose(g.position, g.quaternion, g.scale);
    g.updateMatrixWorld(true);
    // the pen being edited steps aside (the editor draws it); see-through bits go, the rest turns a quiet grey
    const zero = new T.Matrix4().makeScale(0, 0, 0), mt = new T.Matrix4();
    (rm.marks || []).forEach((m) => { (m.userData.codes || []).forEach((code, i) => { if (code === ed.code) { m.getMatrixAt(i, mt); c.saved.push({ m: m, i: i, mt: mt.clone() }); m.setMatrixAt(i, zero); } }); m.instanceMatrix.needsUpdate = true; });
    const grey = this.flEdGreyM || (this.flEdGreyM = new T.MeshLambertMaterial({ color: 0xDCDDD5 })), greyL = this.flEdGreyL || (this.flEdGreyL = new T.LineBasicMaterial({ color: 0xC9CBC2 }));
    g.traverse((o) => {
      if (!o.material || !(o.isMesh || o.isInstancedMesh || o.isLine || o.isLineSegments || o.isPoints || o.isSprite)) return;
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (o.isSprite || o.isPoints || (m0 && m0.transparent && (m0.opacity == null || m0.opacity < 0.6))) { if (o.visible) { c.vis.push([o, true]); o.visible = false; } return; }
      c.mats.push([o, o.material]); o.material = (o.isLine || o.isLineSegments) ? greyL : grey;
    });
    this.dirty = true; return true;
  },
  // after a save the document rebuilds the room; it stays out of sight until the veil has swapped the views
  flEdContextHide() { const rm = this.flRm(); if (!rm || !rm.g) return; let o = rm.g; while (o.parent && o.parent !== this.scene) o = o.parent; if (o.parent === this.scene && this.flE && this.flE.hidden && !this.flE.hidden.some((h) => h.o === o)) this.flE.hidden.push({ o: o, v: o.visible }); o.visible = false; this.dirty = true; },
`;
rep("  flEdDisposePen() {", fn.trimStart().replace(/^/, '  ').replace(/^  \/\/ =/, '  // =') + "  flEdDisposePen() {");
fs.writeFileSync(p, s); console.log('round 2 context applied');
