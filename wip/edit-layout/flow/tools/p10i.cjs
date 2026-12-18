const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
// ---------- the pen kit: a creep box comes square, long (along the side wall) or as a triangle in the corner ----------
edit('ActLayout3JS.dc.html', [
  [`  const isShared = (f) => !!f.shared && (f.slot === 'left' || f.slot === 'right') && f.type !== 'swing';`,
   `  // the creep box's size for its shape: square (the default), long down the side wall, or a triangle whose legs run along both walls
  const creepBoxDims = (sp, a) => {
    const W = sp.w, L = sp.l, sh = sp.creep && sp.creep.shape, free = !sp.crate && sp.kind === 'farrow';
    if (free) { if (sh === 'long') return { bw: Math.min(70, W / 2 - 10), bl: Math.min(180, L - 80) }; if (sh === 'tri') return { bw: Math.min(130, W * 0.55), bl: Math.min(130, L * 0.5) }; return { bw: Math.min(100, W / 2 - 10), bl: Math.min(90, L / 2 - 10) }; }
    if (sh === 'long') return { bw: Math.min(a.cw + 2, 70), bl: Math.max(96, Math.min(170, L - 70)) };
    if (sh === 'tri') return { bw: Math.min(a.cw + 2, 80), bl: Math.max(96, Math.min(150, L - 90)) };
    return { bw: Math.min(a.cw + 2, 80), bl: Math.min(a.cl + 10, 96) };
  };
  const isShared = (f) => !!f.shared && (f.slot === 'left' || f.slot === 'right') && f.type !== 'swing';`],
  [`      if (cr.kind === 'box') {
        if (!sp.crate && sp.kind === 'farrow') {
          const bw = Math.min(100, W / 2 - 10), bl = Math.min(90, L / 2 - 10), bx = side * (W / 2 - bw / 2 - 3), bz = zs * (L / 2 - bl / 2 - 3), bh = 46;`,
   `      // a triangle in the corner: its legs along the two walls, the slanted wall facing the pen with the piglets' doorway in it
      const triBox = (ex, bw, bl, bh) => {
        const qx = side * (W / 2 - ex), qz = zs * (L / 2 - ex), p1 = [qx - side * bw, qz], p2 = [qx, qz - zs * bl];
        const flat = (h, m, y, grow) => { const g0 = grow || 0, cx0 = qx + side * g0, cz0 = qz + zs * g0, a1 = [cx0 - side * (bw + 2 * g0), cz0], a2 = [cx0, cz0 - zs * (bl + 2 * g0)];
          const geo = G('tri' + R(cx0) + '_' + R(cz0) + '_' + R(a1[0]) + '_' + R(a2[1]) + '_' + R(h), () => { const s = new T.Shape(); s.moveTo(cx0, -cz0); s.lineTo(a1[0], -a1[1]); s.lineTo(a2[0], -a2[1]); s.closePath(); return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); });
          const me = new T.Mesh(geo, m); me.rotation.x = -PI / 2; me.position.y = y; g.add(me); return me; };
        flat(1.6, M.pad, 0);
        box(g, 3, bh, bl, M.pvc, qx - side * 1.5, 0, qz - zs * bl / 2); box(g, bw, bh, 3, M.pvc, qx - side * bw / 2, 0, qz - zs * 1.5);
        const dx = p2[0] - p1[0], dz = p2[1] - p1[1], D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D, ry = Math.atan2(-dz, dx);
        let nx = uz, nz = -ux; const mx = (p1[0] + p2[0]) / 2, mz = (p1[1] + p2[1]) / 2; if (nx * (qx - mx) + nz * (qz - mz) < 0) { nx = -nx; nz = -nz; }
        const cx1 = mx + nx * 1.5, cz1 = mz + nz * 1.5, gap = 32, seg = (D - gap) / 2;
        [-1, 1].forEach((k) => box(g, seg, bh, 3, M.pvc, cx1 + k * ux * (gap / 2 + seg / 2), 0, cz1 + k * uz * (gap / 2 + seg / 2), ry));
        box(g, gap, bh - 26, 3, M.pvc, cx1, 26, cz1, ry);
        box(g, gap - 4, 24, 1, M.dark, mx + nx * 3.6, 1.6, mz + nz * 3.6, ry);
        flat(3.4, M.plastic, bh, 1.5);
      };
      if (cr.kind === 'box') {
        const bd = creepBoxDims(sp, a);
        if (cr.shape === 'tri') triBox(!sp.crate && sp.kind === 'farrow' ? 3 : 6, bd.bw, bd.bl, !sp.crate && sp.kind === 'farrow' ? 46 : 44);
        else if (!sp.crate && sp.kind === 'farrow') {
          const bw = bd.bw, bl = bd.bl, bx = side * (W / 2 - bw / 2 - 3), bz = zs * (L / 2 - bl / 2 - 3), bh = 46;`],
  [`          const bw = Math.min(cw + 2, 80), bl = Math.min(cl + 10, 96), bx = side * (W / 2 - bw / 2 - 6), bz = zs * (L / 2 - bl / 2 - 6), bh = 44, ix = bx - side * (bw / 2 - 1.5);`,
   `          const bw = bd.bw, bl = bd.bl, bx = side * (W / 2 - bw / 2 - 6), bz = zs * (L / 2 - bl / 2 - 6), bh = 44, ix = bx - side * (bw / 2 - 1.5);`],
  // the piglets' bowl stands past the box, whatever its length
  [`const clE = sp.creep.kind === 'mat' || sp.creep.kind === 'lampmat' ? Math.max(a.cl, Math.min(120, L - 20)) : a.cl;`,
   `const clE = sp.creep.kind === 'mat' || sp.creep.kind === 'lampmat' ? Math.max(a.cl, Math.min(120, L - 20)) : sp.creep.kind === 'box' && sp.creep.shape ? Math.max(a.cl, creepBoxDims(sp, a).bl) : a.cl;`],
  // the shape rides on the box part's options
  [`shared: !!o.shared, both: !!o.both, outside: !!o.outside };
  } else sp.creep = null;`,
   `shared: !!o.shared, both: !!o.both, outside: !!o.outside };
    if (has('box') && (o.shape === 'long' || o.shape === 'tri')) sp.creep.shape = o.shape;
  } else sp.creep = null;`],
  [`    const at = CORNER(cr), o = { shared: !!cr.shared, both: !!cr.both, outside: !!cr.outside };`,
   `    const at = CORNER(cr), o = { shared: !!cr.shared, both: !!cr.both, outside: !!cr.outside }; if (cr.kind === 'box' && cr.shape) o.shape = cr.shape;`]
]);
// ---------- the far view: the box's outline follows its shape ----------
edit('flow.deco.js', [
  [`      if (cr.kind === 'box') { rectP(x, z, cw, cl, '#E4E0D4', 0.004, 0.05); rectP(x - sd * (cw / 2 - 2), z, 4, cl, '#8C887C', 0.004, 0.08); rectP(x, z, cw - 4, cl - 4, '#A9BFD1', 0.056, 0.01); } /* the box has the lid colour of the model */`,
   `      if (cr.kind === 'box' && cr.shape === 'tri') { // a triangle: steps of lid narrowing away from the corner
        const tw = Math.min(cw, 90), tl = Math.min(150, D * 0.5), k = 5;
        for (let i = 0; i < k; i++) { const ww = tw * (1 - (i + 0.5) / k), zz = fr * (D / 2 - 3 - (i + 0.5) * tl / k), xx = sd * (W / 2 - 3 - ww / 2); rectP(xx, zz, ww, tl / k, '#E4E0D4', 0.004, 0.05); rectP(xx, zz, Math.max(2, ww - 4), tl / k - 1, '#A9BFD1', 0.056, 0.01); }
      } else if (cr.kind === 'box') { const lw = cr.shape === 'long' ? Math.min(cw, 66) : cw, ll = cr.shape === 'long' ? Math.min(170, D * 0.6) : cl, lx = sd * (W / 2 - lw / 2 - 3), lz = fr * (D / 2 - ll / 2 - 3);
        rectP(lx, lz, lw, ll, '#E4E0D4', 0.004, 0.05); rectP(lx - sd * (lw / 2 - 2), lz, 4, ll, '#8C887C', 0.004, 0.08); rectP(lx, lz, lw - 4, ll - 4, '#A9BFD1', 0.056, 0.01); } /* the box has the lid colour of the model */`]
]);
// ---------- the editor: pick the box, choose its shape ----------
edit('flow.ed.js', [
  [`    if (v === 'kind' || v === 'share') {`,
   `    if (v === 'shape') {
      const i = ed.sel, p = ed.parts[i]; if (!p || p.kind !== 'box') return;
      const cur = (p.opt && p.opt.shape) || 'sq'; if (cur === w) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), o = Object.assign({}, p.opt || {}); if (w === 'sq') delete o.shape; else o.shape = w;
      parts[i].opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }
    if (v === 'kind' || v === 'share') {`],
  [`        side += '</div>';
      }
    }`,
   `        side += '</div>';
      }
      if (pk && pk.kind === 'box' && !(ed.drag && ed.drag.on)) {
        const cur = (pk.opt && pk.opt.shape) || 'sq';
        const kc = FL_BOX_SHAPES.map((q) => { const on = q[0] === cur; return '<button type="button" data-fl="ed:shape:' + q[0] + '" aria-pressed="' + on + '" style="pointer-events:auto; height:44px; padding:0 14px 0 10px; display:inline-flex; align-items:center; gap:8px; border-radius:22px; border:1.5px solid ' + (on ? green : line) + '; background:' + (on ? '#E4F0E8' : '#fff') + '; color:' + (on ? '#1F5D3E' : ink) + '; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 500) + '; cursor:pointer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="' + q[2] + '"/></svg>' + q[1] + '</button>'; }).join('');
        side += lab('Creep box') + '<div style="background:#fff; border-radius:14px; padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + kc + '</div>';
      }
    }`],
  [`const FL_BANK_ORDER = ['left', 'back', 'right', 'front', 'middle'];`,
   `const FL_BANK_ORDER = ['left', 'back', 'right', 'front', 'middle'];
// the creep box's shapes, each drawn as it sits in the pen's back-right corner
const FL_BOX_SHAPES = [['sq', 'Square', 'M10 4h10v10H10z'], ['long', 'Long', 'M14 3h6v18h-6z'], ['tri', 'Triangle', 'M20 4v14L6 4z']];`]
]);
console.log('ok');
