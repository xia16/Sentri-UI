// part B: stall banks, gates, a tagged crate, the "Group pen with stalls" preset, parts <-> spec (run once; guarded)
const fs=require('fs');const f='ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
if(s.includes('/* KIT-B */')){console.log('already');process.exit(0);}
const rep=(a,b)=>{ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,80)); s=s.replace(a,b); };
// crate tag
rep("            cg.position.set(c.angle ? 0 : crateX(sp), 0, 0);","            cg.position.set(c.angle ? 0 : crateX(sp), 0, 0); tag(cg, 'crate', 'Crate');");
// banks + gates, after the old stalls block
rep("          tag(sg, 'stalls', 'Stalls'); inner.add(sg);\n        }\n      }\n","          tag(sg, 'stalls', 'Stalls'); inner.add(sg);\n        }\n"+
`        /* KIT-B */
        // banks of free-access stalls: along a wall (troughs to the wall), in a corner (pos 0 or 100), or two rows back to back in the middle
        (sp.banks || []).forEach((bk, bi) => {
          const SW = 65, SL = 210, n = Math.max(1, bk.n || 1), mid = bk.wall === 'mid', along = (bk.wall === 'left' || bk.wall === 'right' || mid) ? L : W, avail = Math.max(0, along - n * SW - 12);
          const c = uOf(mid ? 'left' : bk.wall, bk.pos == null ? 50 : bk.pos, avail), sg = new T.Group();
          const row = (cx, cz, ry, k) => { const s2 = stallGroup(SW, SL, !!bk.lock, { type: 'trough' }, { type: 'nipple' }, k > 0); s2.rotation.y = ry; s2.position.set(cx, 0, cz); sg.add(s2); };
          for (let i = 0; i < n; i++) {
            const a = c + (i + 0.5 - n / 2) * SW;
            if (bk.wall === 'left') row(-W / 2 + 3 + SL / 2, a, -PI / 2, i);
            else if (bk.wall === 'right') row(W / 2 - 3 - SL / 2, a, PI / 2, i);
            else if (bk.wall === 'back') row(a, -L / 2 + 3 + SL / 2, PI, i);
            else if (bk.wall === 'front') row(a, L / 2 - 3 - SL / 2, 0, i);
            else { row(-(SL / 2 + 8), a, -PI / 2, i); row(SL / 2 + 8, a, PI / 2, i); }
          }
          tag(sg, 'p' + (bk.pi != null ? bk.pi : 'b' + bi), 'Stalls'); inner.add(sg);
        });
        // a gate in a wall
        (sp.gates || []).forEach((gt, gi) => {
          const wl = (gt.slot === 'left' || gt.slot === 'right') ? L : W, GW = Math.min(90, wl * 0.55), GH = Math.max(40, Math.min(90, (sp.wallH || 90) - 6)), g = new T.Group();
          const c = uOf(gt.slot, gt.pos == null ? 50 : gt.pos, Math.max(0, wl - GW - 12));
          cyl(g, 2.2, GH, M.galv, -GW / 2, 0, 0); cyl(g, 2.2, GH, M.galv, GW / 2, 0, 0);
          [8, GH / 2, GH - 4].forEach((y) => tube(g, [-GW / 2, y, 0], [GW / 2, y, 0], 1.7, M.galv));
          bars(g, -GW / 2, GW / 2, 8, GH - 4, 0, 10, M.galv, 0.9);
          box(g, 6, 5, 6, M.red, GW / 2 - 8, GH / 2 - 2.5, 3.4); box(g, 4, 9, 4, M.dark, -GW / 2 + 2, 14, -2); box(g, 4, 9, 4, M.dark, -GW / 2 + 2, GH - 24, -2);
          if (gt.slot === 'back') { g.position.set(c, 0, -L / 2 + 3.2); }
          else if (gt.slot === 'front') { g.rotation.y = PI; g.position.set(c, 0, L / 2 - 3.2); }
          else if (gt.slot === 'left') { g.rotation.y = PI / 2; g.position.set(-W / 2 + 3.2, 0, c); }
          else { g.rotation.y = -PI / 2; g.position.set(W / 2 - 3.2, 0, c); }
          tag(g, 'p' + (gt.pi != null ? gt.pi : 'g' + gi), 'Gate'); inner.add(g);
        });
      }
`);
// the preset
rep("  { id: 'custom', group: 'Custom'","  { id: 'gstalls', group: 'Group gestation', name: 'Group pen with stalls', w: 520, l: 650, inside: '6 stalls on the wall · loafing area', who: ['Sows'], per: 12, row: Object.assign({}, ROWD, { n: 2 }),\n    spec: grp({ wallH: 100, banks: [{ wall: 'left', n: 6, pos: 50 }], drinkers: [{ type: 'bowl', slot: 'right', n: 2, pos: null }] }) },\n  { id: 'custom', group: 'Custom'");
// parts <-> spec, and a spec for a type of the document
rep("return { PenKit: PenKit, PRESETS: PRESETS, mkSpec: mkSpec };",`const CORNER = (cr) => (cr.end === 'back' ? 'b' : 'f') + (cr.side === 'left' ? 'l' : 'r');
// what is fitted in a pen, as the list of parts a pen type keeps
function partsOfSpec(sp) {
  const parts = [];
  (sp.feeders || []).forEach((f) => { const o = { type: f.type, n: f.n || 1 }; if (f.shared) o.shared = true; const p = { kind: 'feeder', at: f.slot, opt: o }; if (f.pos != null) p.pos = f.pos; parts.push(p); });
  (sp.drinkers || []).forEach((d) => { const o = { type: d.type, n: d.n || 1 }; if (d.shared) o.shared = true; const p = { kind: 'drinker', at: d.slot, opt: o }; if (d.pos != null) p.pos = d.pos; parts.push(p); });
  const cr = sp.creep;
  if (cr && cr.kind && cr.kind !== 'none') {
    const at = CORNER(cr), o = { shared: !!cr.shared, both: !!cr.both, outside: !!cr.outside };
    if (cr.kind === 'box') parts.push({ kind: 'box', at: at, opt: o });
    else { if (cr.kind === 'lamp' || cr.kind === 'lampmat') parts.push({ kind: 'lamp', at: at, opt: o }); if (cr.kind === 'mat' || cr.kind === 'lampmat') parts.push({ kind: 'mat', at: at, opt: o }); }
  }
  if (sp.crate) { const c = sp.crate, p = { kind: 'crate', at: c.pos || 'center', opt: { swing: !!c.swing, open: !!c.open, twin: !!c.twin } }; if (c.angle) p.turn = c.angle; parts.push(p); }
  if (sp.stalls && sp.stalls.row) parts.push({ kind: 'stalls', at: 'left', pos: 50, n: sp.stalls.n, opt: { lock: !!sp.stalls.lock } });
  (sp.banks || []).forEach((b) => parts.push({ kind: 'stalls', at: b.wall === 'mid' ? 'middle' : b.wall, pos: b.pos == null ? 50 : b.pos, n: b.n, opt: { lock: !!b.lock } }));
  (sp.gates || []).forEach((g) => parts.push({ kind: 'gate', at: g.slot, pos: g.pos == null ? 50 : g.pos }));
  return parts;
}
// the model's spec for a list of parts on a base spec (walls, floor and the rest stay as the base has them)
function specFromParts(base, parts, w, l) {
  const sp = JSON.parse(JSON.stringify(base));
  if (w) sp.w = w; if (l) sp.l = l;
  sp.feeders = []; sp.drinkers = []; sp.banks = []; sp.gates = []; sp.stalls = null;
  const heat = []; let crate = null;
  parts.forEach((p, i) => {
    const o = p.opt || {};
    if (p.kind === 'feeder') sp.feeders.push({ id: 'p' + i, type: o.type || 'trough', slot: p.at, n: o.n || 1, pos: p.pos == null ? 50 : p.pos, shared: !!o.shared });
    else if (p.kind === 'drinker') sp.drinkers.push({ id: 'p' + i, type: o.type || (sp.kind === 'farrow' ? 'nipple' : 'bowl'), slot: p.at, n: o.n || 1, pos: p.pos == null ? null : p.pos, shared: !!o.shared });
    else if (p.kind === 'lamp' || p.kind === 'mat' || p.kind === 'box') heat.push(p);
    else if (p.kind === 'crate') crate = p;
    else if (p.kind === 'stalls') sp.banks.push({ wall: p.at === 'middle' ? 'mid' : p.at, n: p.n || 4, pos: p.pos == null ? 50 : p.pos, lock: !!o.lock, pi: i });
    else if (p.kind === 'gate') sp.gates.push({ slot: p.at, pos: p.pos == null ? 50 : p.pos, pi: i });
  });
  if (heat.length) {
    const at = heat[0].at, has = (k) => heat.some((h) => h.kind === k), o = Object.assign({}, heat[0].opt || {});
    sp.creep = { kind: has('box') ? 'box' : has('lamp') && has('mat') ? 'lampmat' : has('lamp') ? 'lamp' : 'mat', side: at[1] === 'l' ? 'left' : 'right', end: at[0] === 'b' ? 'back' : 'front', shared: !!o.shared, both: !!o.both, outside: !!o.outside };
  } else sp.creep = null;
  if (crate) { const o = crate.opt || {}; sp.crate = { swing: !!o.swing, open: !!o.open, angle: crate.turn || 0, pos: crate.at }; if (o.twin) sp.crate.twin = true; } else sp.crate = null;
  return sp;
}
const BASE_OF_USE = { Gestation: 'gest', Farrowing: 'crate', Nursery: 'nursery', Finishing: 'grow', Boars: 'boar', Gilts: 'gilt', Sick: 'sick' };
// the preset a document type starts from (its base, its preset, its id, or a guess from what it is used for)
function baseOf(t) {
  const ids = [t.base, t.preset, t.id]; for (let i = 0; i < ids.length; i++) if (ids[i] && PRESETS.some((p) => p.id === ids[i])) return ids[i];
  return BASE_OF_USE[(t.uses || [])[0]] || 'gest';
}
// the spec of a type of the document: its preset, with its parts and size when it has them
function specForType(t) {
  const id = baseOf(t), pre = PRESETS.find((p) => p.id === id), ms = mkSpec(id, 1).spec;
  if (t.parts) return specFromParts(ms, t.parts, t.w || pre.w, t.l || pre.l);
  return ms;
}
return { PenKit: PenKit, PRESETS: PRESETS, mkSpec: mkSpec, partsOfSpec: partsOfSpec, specFromParts: specFromParts, specForType: specForType, baseOf: baseOf };`);
fs.writeFileSync(f,s);console.log('kit patched');
