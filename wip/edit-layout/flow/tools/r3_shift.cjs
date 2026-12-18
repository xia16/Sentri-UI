// round 3: in Edit pen, the grey neighbours in the same lane slide aside as the pen gets wider or narrower, so nothing overlaps before Save
const fs = require('fs'), p = process.argv[2] + '/flow.ed.js'; let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { const c = s.split(a).length - 1; if (c !== 1) throw new Error('expected one: ' + a.slice(0, 80) + ' found ' + c); s = s.replace(a, b); };
// remember, before greying, which instances belong to the other pens of this lane and on which side of the pen they are
rep("    const grey = this.flEdGreyM || (this.flEdGreyM",
"    { const al = pp.along || [1, 0], ax = al[0], az = -al[1], side = {};\n      (rm.pens || []).forEach((q) => { if (q.lane !== pp.lane || q.code === ed.code || q.shape != null) return; const d = (q.x - pp.x) * ax + (q.z - pp.z) * az; if (Math.abs(d) > 0.01) side[q.code] = d < 0 ? -1 : 1; });\n      c.w0 = ed.w; c.ax = ax; c.az = az; c.lane = [];\n      if (rm.im && rm.im.isInstancedMesh) (rm.pens || []).forEach((q, i) => { if (side[q.code] && i < rm.im.count) { rm.im.getMatrixAt(i, mt); c.lane.push({ m: rm.im, i: i, mt: mt.clone(), s: side[q.code] }); } });\n      (rm.marks || []).forEach((m) => { (m.userData.codes || []).forEach((code, i) => { if (side[code]) { m.getMatrixAt(i, mt); c.lane.push({ m: m, i: i, mt: mt.clone(), s: side[code] }); } }); }); }\n    const grey = this.flEdGreyM || (this.flEdGreyM");
// leave: the lane's pens back where they were
rep("      c.saved.forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });",
"      c.saved.forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });\n      (c.lane || []).forEach((q) => { q.m.setMatrixAt(q.i, q.mt); q.m.instanceMatrix.needsUpdate = true; });");
// the slide itself, run each time the pen is rebuilt
rep("  // after a save the document rebuilds the room;",
"  // half the change in width goes to each side: the pens before the pen move back, the pens after it move on\n  flEdContextShift(W) {\n    const c = this.flE && this.flE.ctx, T = this.T; if (!c || !c.lane || !c.lane.length) return;\n    const d = (W - c.w0) * 0.01 / 2, mt = new T.Matrix4(), seen = new Set();\n    c.lane.forEach((q) => { mt.makeTranslation(c.ax * q.s * d, 0, c.az * q.s * d).multiply(q.mt); q.m.setMatrixAt(q.i, mt); seen.add(q.m); });\n    seen.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.boundingSphere) m.computeBoundingSphere(); });\n    this.dirty = true;\n  },\n  // after a save the document rebuilds the room;");
rep("    E.group.add(pad); E.group.add(pen); E.pad = pad; E.pen = pen; E.b = b; E.geos = b.geos.slice(); E.sp = sp;",
"    E.group.add(pad); E.group.add(pen); E.pad = pad; E.pen = pen; E.b = b; E.geos = b.geos.slice(); E.sp = sp;\n    if (E.ctx) this.flEdContextShift(W);");
fs.writeFileSync(p, s); console.log('lane slides aside');
