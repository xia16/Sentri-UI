const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (a instanceof RegExp) { if (!a.test(s)) throw new Error(file + ' no match ' + a); s = s.replace(a, b); return; } const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('ActLayout3JS.dc.html', [
  [/  \/\/ the creep box's size for its shape[\s\S]*?\n  const isShared = /, `  // the creep box's size: a rectangle or a triangle (legs along both walls), its width across the pen and length along the
  // side wall as the farmer set them or the shape's own; never wider than the floor beside the crate, nor longer than the pen allows
  const creepBoxDims = (sp, a) => {
    const W = sp.w, L = sp.l, cr = sp.creep || {}, tri = cr.shape === 'tri', free = !sp.crate && sp.kind === 'farrow';
    const d = free ? (tri ? { bw: Math.min(130, W * 0.55), bl: Math.min(130, L * 0.5) } : { bw: Math.min(100, W / 2 - 10), bl: Math.min(90, L / 2 - 10) })
      : (tri ? { bw: Math.min(a.cw + 2, 80), bl: Math.max(96, Math.min(150, L - 90)) } : { bw: Math.min(a.cw + 2, 80), bl: Math.min(a.cl + 10, 96) });
    const mxW = Math.round(free ? W * 0.6 : a.cw + 2), mxL = Math.round(L - 40);
    if (cr.bw > 0) d.bw = Math.max(30, Math.min(mxW, cr.bw)); if (cr.bl > 0) d.bl = Math.max(30, Math.min(mxL, cr.bl));
    d.mxW = mxW; d.mxL = mxL; return d;
  };
  // a box drawn other than the plain default (its shape or size set): the rack and the piglets' bowl make room for it
  const boxOwn = (cr) => !!cr && cr.kind === 'box' && !!(cr.shape || cr.bw || cr.bl);
  const isShared = `],
  [`sp.creep.kind === 'box' && sp.creep.shape ? Math.max(a.cl, creepBoxDims(sp, a).bl) : a.cl;`, `boxOwn(sp.creep) ? Math.max(a.cl, creepBoxDims(sp, a).bl) : a.cl;`],
  [`cl0 = sp.creep && sp.creep.kind === 'box' && sp.creep.shape ? Math.max(a0.cl, creepBoxDims(sp, a0).bl) : a0.cl,`, `cl0 = boxOwn(sp.creep) ? Math.max(a0.cl, creepBoxDims(sp, a0).bl) : a0.cl,`],
  [`          if (cr0.kind === 'box' && cr0.shape) { const bl = creepBoxDims(sp, creepAnchor(sp)).bl;`, `          if (boxOwn(cr0)) { const bl = creepBoxDims(sp, creepAnchor(sp)).bl;`],
  [`          // the rack hangs on the creep's wall past the box: a long or triangle box pushes it along`, `          // the rack hangs on the creep's wall past the box: a box made longer, or a triangle, pushes it along`],
  [`    if (has('box') && (o.shape === 'long' || o.shape === 'tri')) sp.creep.shape = o.shape;`, `    if (has('box')) { if (o.shape === 'tri') sp.creep.shape = 'tri'; if (o.bw > 0) sp.creep.bw = Math.round(o.bw); if (o.bl > 0) sp.creep.bl = Math.round(o.bl); }`],
  [`if (cr.kind === 'box' && cr.shape) o.shape = cr.shape;`, `if (cr.kind === 'box') { if (cr.shape) o.shape = cr.shape; if (cr.bw) o.bw = cr.bw; if (cr.bl) o.bl = cr.bl; }`],
  [`  return { buildPen, M, isShared, hasShared, creepAnchor, OUTW };`, `  return { buildPen, M, isShared, hasShared, creepAnchor, creepBoxDims, OUTW };`]
]);
edit('flow.deco.js', [
  [/      if \(cr\.kind === 'box' && cr\.shape === 'tri'\) \{[\s\S]*?\/\* the box has the lid colour of the model \*\//, `      const bwMax = sp.crate ? cxClear + 2 : W * 0.6;
      if (cr.kind === 'box' && cr.shape === 'tri') { // a triangle: steps of lid narrowing away from the corner
        const tw = cr.bw ? Math.min(cr.bw, bwMax) : Math.min(cw, 90), tl = cr.bl ? Math.min(cr.bl, D - 40) : Math.min(150, D * 0.5), k = 5;
        for (let i = 0; i < k; i++) { const ww = tw * (1 - (i + 0.5) / k), zz = fr * (D / 2 - 3 - (i + 0.5) * tl / k), xx = sd * (W / 2 - 3 - ww / 2); rectP(xx, zz, ww, tl / k, '#E4E0D4', 0.004, 0.05); rectP(xx, zz, Math.max(2, ww - 4), tl / k - 1, '#A9BFD1', 0.056, 0.01); }
      } else if (cr.kind === 'box') { const lw = cr.bw ? Math.min(cr.bw, bwMax) : cw, ll = cr.bl ? Math.min(cr.bl, D - 40) : cl, lx = sd * (W / 2 - lw / 2 - 3), lz = fr * (D / 2 - ll / 2 - 3);
        rectP(lx, lz, lw, ll, '#E4E0D4', 0.004, 0.05); rectP(lx - sd * (lw / 2 - 2), lz, 4, ll, '#8C887C', 0.004, 0.08); rectP(lx, lz, lw - 4, ll - 4, '#A9BFD1', 0.056, 0.01); } /* the box has the lid colour of the model */`]
]);
edit('flow.ed.js', [
  [`const FL_BOX_SHAPES = [['sq', 'Square', 'M10 4h10v10H10z'], ['long', 'Long', 'M14 3h6v18h-6z'], ['tri', 'Triangle', 'M20 4v14L6 4z']];`,
   `const FL_BOX_SHAPES = [['sq', 'Rectangle', 'M9 4h11v14H9z'], ['tri', 'Triangle', 'M20 4v14L6 4z']];`],
  // the size rows under the shape
  [`        side += lab('Creep box') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:6px">' + kc + '</div>';`,
   `        const bd = this.flEdBoxDims(ed) || {}, tri = cur === 'tri';
        side += lab('Creep box') + '<div style="background:#fff; border-radius:14px; overflow:hidden"><div style="padding:10px; display:flex; flex-wrap:wrap; gap:6px">' + kc + '</div>'
          + '<div style="border-top:1px solid ' + line + '"></div>' + row(tri ? 'Along the end, cm' : 'Width, cm', '<span style="display:inline-flex; align-items:center">' + step('bw', ed.tedbw != null ? ed.tedbw : Math.round(bd.bw || 0), 'Box width in cm', 'edbw') + '</span>')
          + '<div style="border-top:1px solid ' + line + '"></div>' + row(tri ? 'Along the side, cm' : 'Length, cm', '<span style="display:inline-flex; align-items:center">' + step('bl', ed.tedbl != null ? ed.tedbl : Math.round(bd.bl || 0), 'Box length in cm', 'edbl') + '</span>') + '</div>';`],
  [`    if (v === 'shape') {`, `    if (v === 'bw' || v === 'bl') { this.flEdBoxDim(v, +w); return; }
    if (v === 'shape') {`],
  [`  flEdSizeSet(k, v) {`, `  // the creep box's size as the pen's model draws it (the farmer's own, held to what fits)
  flEdBoxDims(ed) { try { const sp = this.flEdSpec(ed); return sp.creep && sp.creep.kind === 'box' ? this.kit2.creepBoxDims(sp, this.kit2.creepAnchor(sp)) : null; } catch (e) { return null; } },
  flEdBoxDim(k, d) {
    const ed = this.FL.ed, i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'box') return;
    const bd = this.flEdBoxDims(ed); if (!bd) return;
    const cur = Math.round(bd[k]), mx = k === 'bw' ? bd.mxW : bd.mxL, want = cur + d, v = Math.max(30, Math.min(mx, want));
    if (v < want) this.flEdMsg('There is room for ' + mx + ' cm here'); else if (v > want) this.flEdMsg('A creep box is at least 30 cm');
    if (v === cur) { this.flEdBump(); return; }
    const parts = ed.parts.map((q) => Object.assign({}, q)); parts[i].opt = Object.assign({}, p.opt || {}, { [k]: v }); this.flEdCommit(parts, ed.w, ed.l, i);
  },
  flEdBoxDimSet(k, v) { const ed = this.FL.ed, n = parseInt(v, 10); ed['ted' + k] = null; const bd = this.flEdBoxDims(ed); if (!(n > 0) || !bd) { this.flEdBump(); return; } this.flEdBoxDim(k, n - Math.round(bd[k])); this.flEdBump(); },
  flEdSizeSet(k, v) {`],
  [`      if (k === 'edw' || k === 'edl') { ed['t' + k] = t.value.replace(/\\D/g, '').slice(0, 4); }
    });`, `      if (k === 'edw' || k === 'edl' || k === 'edbw' || k === 'edbl') { ed['t' + k] = t.value.replace(/\\D/g, '').slice(0, 4); }
    });`],
  [`if (e.key === 'Enter') { e.preventDefault(); if (k === 'edw' || k === 'edl') this.flEdSizeSet(k === 'edw' ? 'w' : 'l', t.value); else`, `if (e.key === 'Enter') { e.preventDefault(); if (k === 'edw' || k === 'edl') this.flEdSizeSet(k === 'edw' ? 'w' : 'l', t.value); else if (k === 'edbw' || k === 'edbl') this.flEdBoxDimSet(k.slice(2), t.value); else`],
  [`if (ed && !this.flRebuilding && (k === 'edw' || k === 'edl')) this.flEdSizeSet(k === 'edw' ? 'w' : 'l', t.value); });`, `if (ed && !this.flRebuilding && (k === 'edw' || k === 'edl')) this.flEdSizeSet(k === 'edw' ? 'w' : 'l', t.value); if (ed && !this.flRebuilding && (k === 'edbw' || k === 'edbl')) this.flEdBoxDimSet(k.slice(2), t.value); });`]
]);
console.log('ok');
