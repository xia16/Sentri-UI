// Round 9, merge agent: the integration fixes, applied after r9_room_patch, r9_pen_patch and r9_farm_patch and the owned
// flow files. Exact-string replacements (each old string must occur exactly once, or it throws and writes nothing).
// usage (from F): node tools/r9_merge_fix.cjs r9/merged/next r9/merged/one
// Then it rebuilds the FLOW-UI block and the inlined engine in <next> and copies ActLayout3JS.dc.html and layout.engine.js to <one>.
//   M0 flow.ui.js: LF line endings like every other file (it came with CRLF; JS reads both the same)
//   M1 engine runsOf: a run says pair only when its type is a pair (pen agent wrote pair: false on every run, so old documents
//      no longer derived byte-identically: the farm agent's E2-1 test failed)
//   M2 engine applyOps: the door links are worked out again after an op whose push moved rooms aside (room agent's push moved
//      a room away from its neighbour and left both sides of their doorway pointing at each other)
//   M3 flow.ui.js door card: the 'Leads to' choices come from the farm agent's flDoorOptions (the room agent asked for
//      flDoorChoices, which does not exist, so it fell back to "Outside + 4 nearest rooms", and a room that is not across the
//      wall is refused by set_door_to)
//   M4 flow.ui.js / flow.drag3d.js: the room's 3D pens, the type pictures and the held pen are cached by wall height and pair
//      too (the pen agent's new type fields; a wall height changed in the editor left the old model in the room)
//   M5 flow.ui.js room models: a pair type's shared two-sided feeder or drinker is drawn once per pair, astride the shared wall
//      (the pen editor's rule), not once by each pen
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [next, one] = process.argv.slice(2);
if (!next || !one) { console.error('usage: node tools/r9_merge_fix.cjs <next dir> <one dir>'); process.exit(2); }

function patch(file, pairs) {
  // M0: one line ending, as the base files have (the room agent's flow.ui.js came with CRLF, so the FLOW-UI block was mixed)
  let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  pairs.forEach(([a, b, what]) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(path.basename(file) + ' ' + what + ': the old text is there ' + n + ' times: ' + JSON.stringify(a.slice(0, 90)));
    s = s.replace(a, () => b);
  });
  return s;
}

const ENGINE = [
  ["pattern: u.pattern, phase: u.phase || 0, pair: !!t.pair };\n      nn += u.n;",
    "pattern: u.pattern, phase: u.phase || 0 };\n      if (t.pair) o.pair = true;\n      nn += u.n;", 'M1'],
  ["  if ((ops || []).some((o) => o && LINK_OPS.has(o.op))) {",
    "  if ((ops || []).some((o) => o && LINK_OPS.has(o.op)) || res.changes.some((c) => / moved over to make room$/.test(c))) {", 'M2']
];
const UI = [
  ["    if (this.flDoorChoices) { const c = this.flDoorChoices(r.id, i); if (Array.isArray(c) && c.length) return c; }",
    "    const fc = this.flDoorChoices || this.flDoorOptions;\n    if (fc) { const c = fc.call(this, r.id, i); if (Array.isArray(c) && c.length) return c; }", 'M3'],
  // M4: the room's 3D pens and the type pictures are cached by what shapes them; the pen agent's wall height and pair flag
  // shape them too (a wall height changed in the editor kept the old model in the room)
  ["    const key = 'T:' + t.id + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base]);",
    "    const key = 'T:' + t.id + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair]);", 'M4 picture'],
  ["    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());",
    "    const key = p.t + ':' + JSON.stringify([t.parts || null, t.w, t.l, t.base, t.wallH || 0, !!t.pair]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());", 'M4 room model'],
  // M5: a pair type in the room: the two-sided feeder or drinker on the wall the two pens share is one unit, drawn once astride
  // that wall with the unmirrored pen of the pair; the mirrored pen is built without it (the pen editor's rule). Each pen drew
  // its own before, so two hoppers stood back to back on every shared wall
  ["      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;\n      const b = this.kit2.buildPen(sp), by = new Map(), mt = new T.Matrix4();\n      b.root.updateMatrixWorld(true);\n      b.root.traverse((o) => {\n        if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;\n        const k = o.geometry.uuid + '|' + o.material.uuid;\n        let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], cast: o.castShadow, recv: o.receiveShadow }; by.set(k, q); }\n        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(o.matrixWorld.clone().multiply(mt)); } } else q.ms.push(o.matrixWorld.clone());\n      });\n      tp = { parts: Array.from(by.values()), geos: b.geos };",
    "      const sp = PEN_KIT.specForType(t); sp.w = w; sp.l = l;\n      const mid = (q) => !!sp.pair && !!q.shared && q.slot === 'right' && q.type !== 'swing', shF = (sp.feeders || []).filter(mid), shD = (sp.drinkers || []).filter(mid);\n      const sp2 = shF.length || shD.length ? Object.assign({}, sp, { feeders: (sp.feeders || []).filter((q) => !mid(q)), drinkers: (sp.drinkers || []).filter((q) => !mid(q)) }) : sp;\n      const flat = (list) => {\n        const by = new Map(), mt = new T.Matrix4();\n        list.forEach(([b, off]) => {\n          b.root.updateMatrixWorld(true);\n          b.root.traverse((o) => {\n            if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;\n            const k = o.geometry.uuid + '|' + o.material.uuid, mw = off ? off.clone().multiply(o.matrixWorld) : o.matrixWorld;\n            let q = by.get(k); if (!q) { q = { geo: o.geometry, mat: o.material, ms: [], cast: o.castShadow, recv: o.receiveShadow }; by.set(k, q); }\n            if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); q.ms.push(mw.clone().multiply(mt)); } } else q.ms.push(mw.clone());\n          });\n        });\n        return { parts: Array.from(by.values()), geos: [].concat(...list.map((x) => x[0].geos)) };\n      };\n      const b = this.kit2.buildPen(sp2);\n      if (sp2 === sp) tp = flat([[b]]);\n      else {\n        const b3 = this.kit2.buildPen(Object.assign({}, sp, { feeders: shF, drinkers: shD, creep: null }), { sharedOnly: true });\n        tp = flat([[b], [b3, new T.Matrix4().makeTranslation(b.w / 2, 0, 0)]]);\n        tp.pairM = flat([[b]]); tp.pairM.geos = [];\n      }", 'M5 template'],
  ["      const tp = this.flDtTemplate(p); if (!tp) return;\n      const fr = p.front || [0, 1];\n      let s = sets.get(tp);",
    "      const tp0 = this.flDtTemplate(p); if (!tp0) return;\n      const tp = p.mirror && tp0.pairM ? tp0.pairM : tp0, fr = p.front || [0, 1];\n      let s = sets.get(tp);", 'M5 build']
];
const DRAG = [
  ["    const key = 'gh:' + pre.id + ':' + JSON.stringify((t && t.parts) || null) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());",
    "    const key = 'gh:' + pre.id + ':' + JSON.stringify([(t && t.parts) || null, (t && t.wallH) || 0]) + ':' + w + 'x' + l, C = this.flDtCache || (this.flDtCache = new Map());", 'M4 held pen']
];

const out = [[path.join(next, 'layout.engine.js'), ENGINE], [path.join(next, 'flow.ui.js'), UI], [path.join(next, 'flow.drag3d.js'), DRAG]].map(([f, p]) => [f, patch(f, p)]);
out.forEach(([f, s]) => { fs.writeFileSync(f, s); console.log('patched', f); });
const T = __dirname;
console.log(cp.execFileSync('node', [path.join(T, 'flowui.cjs'), next]).toString().trim());
console.log(cp.execFileSync('node', [path.join(T, 'inline.cjs'), next]).toString().trim());
['ActLayout3JS.dc.html', 'layout.engine.js'].forEach((f) => fs.copyFileSync(path.join(next, f), path.join(one, f)));
console.log('copied ActLayout3JS.dc.html and layout.engine.js to', one);
