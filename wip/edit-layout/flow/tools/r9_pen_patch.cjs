// Round 9, pen agent: the shared edits (pen kit heights and part sizes, a pen in a room built at its own size, pair types,
// the wall height on a pen type). Exact-string replacements; every old string must occur exactly once or nothing is written.
// usage: node tools/r9_pen_patch.cjs <next dir> [<one dir> ...]
// ActLayout3JS.dc.html is patched outside its FLOW-UI block only (that block is rebuilt from the flow files). The engine's
// replacements go to layout.engine.js and to the copy inlined in ActLayout3JS.dc.html, so the two stay in sync.
const fs = require('fs'), path = require('path');
const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('usage: node tools/r9_pen_patch.cjs <next dir> [<one dir> ...]'); process.exit(2); }

// ---------------- the engine (layout.engine.js and its inlined copy) ----------------
const ENGINE = [
  // a wall height and a pair flag on a pen type
  ['const OPS = {\n',
    "// a pen type's wall height in cm (the stall's own height for a stall)\nconst wallHOf = (v) => { if (!num(v) || v < 30 || v > 250) fail('A wall is 30 to 250 cm high, not ' + v); return round(v); };\n// a pair type: two pens built together, the second the mirror of the first, so the wall between them carries the shared parts.\n// s is the sign of (pen 1's right-hand side) . (the way the lane counts): when it is negative the first pen is the mirrored one\nconst pairMirror = (j, s) => (s < 0 ? j % 2 === 0 : j % 2 === 1);\nconst OPS = {\n"],
  ['    if (o.base) nt.base = o.base;\n',
    '    if (o.base) nt.base = o.base;\n    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);\n    if (o.pair) nt.pair = true;\n'],
  ['    if (o.base) t.base = o.base;\n',
    '    if (o.base) t.base = o.base;\n    if (o.wallH != null) t.wallH = wallHOf(o.wallH);\n    if (o.pair !== undefined) { if (o.pair) t.pair = true; else delete t.pair; }\n'],
  ['    if (o.l > 0) nt.l = o.l;\n',
    '    if (o.l > 0) nt.l = o.l;\n    if (o.wallH != null) nt.wallH = wallHOf(o.wallH);\n    if (o.pair !== undefined) { if (o.pair) nt.pair = true; else delete nt.pair; }\n'],
  // a run knows it holds a pair type; its pens go mirrored in pairs, the first pair from the run's first pen
  ['pattern: u.pattern, phase: u.phase || 0 };', 'pattern: u.pattern, phase: u.phase || 0, pair: !!t.pair };'],
  ["mirror: ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : L.pattern === MIRROR && jj % 2 === 1, h: ru.h,",
    "mirror: ru.pair ? pairMirror(j, pf * along) : ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : L.pattern === MIRROR && jj % 2 === 1, h: ru.h,"],
  ["mirror: ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : E.pattern === MIRROR && jj % 2 === 1, u: gm.rev",
    "mirror: ru.pair ? pairMirror(j, ((ov.flip ? -fv : fv) > 0 ? -1 : 1) * (gm.rev ? -1 : 1)) : ru.pattern ? ru.pattern === MIRROR && (j + (ru.phase || 0)) % 2 === 1 : E.pattern === MIRROR && jj % 2 === 1, u: gm.rev"]
];

// ---------------- the pen kit (ActLayout3JS.dc.html, before class Component) ----------------
const KIT = [
  // the crate's own width and length (half of each, held to what the pen's other parts expect)
  ['  const crateX = (sp) => {',
    "  const cwOf = (sp) => (sp.crate && sp.crate.w > 0 ? Math.max(25, Math.min(35, sp.crate.w / 2)) : 30);\n  const crHalf = (sp) => (sp.crate && sp.crate.l > 0 ? Math.max(90, Math.min(125, sp.crate.l / 2)) : 105);\n  // a pen standing in a room: the caller set the spec to the room's tile (the pen less the gap the plan leaves between pens).\n  // It is built at the pen's own size (stalls in a row touch, as they do), its solid walls cut low so the farmer sees in.\n  const inRoom = (sp) => {\n    const o = sp.own; if (!o || (sp.w === o.w && sp.l === o.l)) return sp;\n    let w = sp.w >= 52.5 ? sp.w + 10 : sp.w / 0.84, l = sp.l + 14;\n    if (Math.abs(w - o.w) <= 3) w = o.w; if (Math.abs(l - o.l) <= 3) l = o.l;\n    return Object.assign({}, sp, { w: Math.round(w), l: Math.round(l), own: null });\n  };\n  const crateX = (sp) => {"],
  ['free = side > 0 ? W / 2 - 3 - (cxx + 36) : (cxx - 36) + W / 2 - 3; cw = Math.max(24',
    'free = side > 0 ? W / 2 - 3 - (cxx + cwOf(sp) + 6) : (cxx - cwOf(sp) - 6) + W / 2 - 3; cw = Math.max(24'],
  ['  function buildPen(sp, opts) {\n    opts = opts || {};\n',
    '  function buildPen(sp0, opts) {\n    opts = opts || {};\n    const sp = inRoom(sp0); if (sp !== sp0) opts = Object.assign({ room: true }, opts);\n'],
  // feeders: a trough's length along the wall, its width out from it and its height; a hopper's width and height
  ["      if (type === 'trough') return troughUnit(w, 30, 17);\n      if (type === 'dry') return dryUnit(w);",
    "      if (type === 'trough') return troughUnit(w, f.d > 0 ? f.d : 30, f.h > 0 ? f.h : 17);\n      if (type === 'dry') return dryUnit(w, f.len > 0, f.h);"],
  ["      if (type === 'spaces') return spacesUnit(Math.max(1, Math.min(f.sp || 6, Math.floor(w / 46))));",
    "      if (type === 'spaces') return spacesUnit(Math.max(1, Math.min(f.len > 0 ? 40 : (f.sp || 6), Math.floor(w / 46))));"],
  ['    const dryUnit = (w0) => {\n      const w = Math.min(w0, 56), HT = hopTop(), g',
    '    const dryUnit = (w0, own, ht) => {\n      const w = Math.min(w0, own ? 150 : 56), HT = ht > 0 ? Math.max(40, Math.min(200, ht)) : hopTop(), g'],
  ['    const feedW = (f, len, U) => {\n      const type = f.type;\n',
    "    const feedW = (f, len, U) => {\n      const type = f.type;\n      if (f.len > 0 && (type === 'trough' || type === 'liquid' || type === 'spaces' || type === 'dry')) return Math.max(24, Math.min(f.len, len - 10));\n"],
  // a stall's height (a bank's stalls, or the stall a stall pen is)
  ['    const stallGroup = (sw, sl, lock, feed, drink, shareLeft) => {\n      const g = new T.Group(), H = 100;',
    '    const stallGroup = (sw, sl, lock, feed, drink, shareLeft, sh) => {\n      const g = new T.Group(), H = sh > 0 ? Math.max(60, Math.min(160, sh)) : 100;'],
  ["const dd = drinkerUnit(drink.type === 'swing' ? 'nipple' : drink.type, 46, H - 3)",
    "const dd = drinkerUnit(drink.type === 'swing' ? 'nipple' : drink.type, drink.h > 0 ? drink.h : 46, H - 3)"],
  ['slot: drinks[0].slot, pos: drinks[0].pos }, false));',
    'slot: drinks[0].slot, pos: drinks[0].pos, h: drinks[0].h }, false, sp.wallH));'],
  // the crate: its width, length and height
  ['const g = new T.Group(), half = 105, cwid = 30; H = H || 100;',
    'const g = new T.Group(), half = crHalf(sp), cwid = cwOf(sp); H = H || c.h || 100;'],
  ["du = drinkerUnit(dk, dk === 'bowl' ? 52 : 46,", "du = drinkerUnit(dk, drink.h > 0 ? drink.h : (dk === 'bowl' ? 52 : 46),"],
  ['cd ? { type: cd.type, id: cd.id } : null);', 'cd ? { type: cd.type, id: cd.id, h: cd.h } : null);'],
  ["const v = new T.Vector3(0, 0, cf.type === 'liquid' ? 93 : 86).applyMatrix4(cg.matrix);",
    "const v = new T.Vector3(0, 0, (cf.type === 'liquid' ? 93 : 86) + crHalf(sp) - 105).applyMatrix4(cg.matrix);"],
  // drinkers: the drinking height
  ['const fg = new T.Group(), n = d.n || 1, hh = Math.max(26, Math.min(55, sp.wallH * 0.45));',
    'const fg = new T.Group(), n = d.n || 1, hh = d.h > 0 ? Math.max(10, Math.min(120, d.h)) : Math.max(26, Math.min(55, sp.wallH * 0.45));'],
  ['hs = Math.max(26, Math.min(55, sp.wallH * 0.45));', 'hs = d.h > 0 ? Math.max(10, Math.min(120, d.h)) : Math.max(26, Math.min(55, sp.wallH * 0.45));'],
  // the heat lamp's height, the mat's size, the creep box's height
  ['    const lampUnit = (p, x, z, hang, o) => {',
    '    const lampUnit = (p, x, z, hang0, o) => { const hang = sp.creep && sp.creep.hang > 0 ? Math.max(30, Math.min(150, sp.creep.hang)) : hang0;'],
  ['const ml = Math.min(120, L - 20), pz', 'const ml = cr.ml > 0 ? Math.max(30, Math.min(cr.ml, L - 20)) : Math.min(120, L - 20), pz'],
  ['freeW = sp.crate && !sp.crate.angle ? (sd > 0 ? W / 2 - 3 - (cxx + 36) : (cxx - 36) + W / 2 - 3) : 56, mw = Math.max(24, Math.min(50, freeW - 5));',
    'freeW = sp.crate && !sp.crate.angle ? (sd > 0 ? W / 2 - 3 - (cxx + cwOf(sp) + 6) : (cxx - cwOf(sp) - 6) + W / 2 - 3) : 56, mw = cr.mw > 0 ? Math.max(24, Math.min(cr.mw, sp.crate && !sp.crate.angle ? Math.max(24, freeW - 5) : W / 2 - 6)) : Math.max(24, Math.min(50, freeW - 5));'],
  ['bz = zs * (L / 2 - bl / 2 - 3), bh = 46;', 'bz = zs * (L / 2 - bl / 2 - 3), bh = cr.bh > 0 ? cr.bh : 46;'],
  ['bh = 44, ix = bx - side * (bw / 2 - 1.5);', 'bh = cr.bh > 0 ? cr.bh : 44, ix = bx - side * (bw / 2 - 1.5);'],
  ["bd.bw, bd.bl, !sp.crate && sp.kind === 'farrow' ? 46 : 44);", "bd.bw, bd.bl, cr.bh > 0 ? cr.bh : (!sp.crate && sp.kind === 'farrow' ? 46 : 44));"],
  // banks of stalls: each bank's stall width, length and height
  ["const SW = 65, SL = 210, n = Math.max(1, bk.n || 1), mid = bk.wall === 'mid', along = (bk.wall",
    "const SW = bk.sw > 0 ? bk.sw : 65, SL = bk.sl > 0 ? bk.sl : 210, n = Math.max(1, bk.n || 1), mid = bk.wall === 'mid', along = (bk.wall"],
  ["const s2 = stallGroup(SW, SL, !!bk.lock, { type: 'trough' }, { type: 'nipple' }, k > 0);",
    "const s2 = stallGroup(SW, SL, !!bk.lock, { type: 'trough' }, { type: 'nipple' }, k > 0, bk.sh);"],
  // a gate's width and height
  ['GW = Math.min(90, wl * 0.55), GH = Math.max(40, Math.min(90, (sp.wallH || 90) - 6)), g = new T.Group();',
    'GW = gt.w > 0 ? Math.max(40, Math.min(gt.w, wl - 12)) : Math.min(90, wl * 0.55), GH = gt.h > 0 ? Math.max(40, Math.min(gt.h, 200)) : Math.max(40, Math.min(200, (sp.wallH || 90) - 6)), g = new T.Group();'], /* a gate stands as high as its wall */
  // real heights: the boar pen's solid walls 1.1 m (were 1.2), the straw yard's 1.0 m (were 1.1)
  ["spec: grp({ walls: 'solid', wallH: 120, feeders:", "spec: grp({ walls: 'solid', wallH: 110, feeders:"],
  ["spec: grp({ floor: 'solid', walls: 'solid', wallH: 110, feeders:", "spec: grp({ floor: 'solid', walls: 'solid', wallH: 100, feeders:"],
  // the parts' sizes reach the model
  ["if (p.at !== 'front' && p.at !== 'middle' && (fo.type === 'trough' || fo.type === 'liquid')) fo.cap = base.kind === 'farrow' ? 80 : 110; sp.feeders.push(fo); }",
    "if (p.at !== 'front' && p.at !== 'middle' && (fo.type === 'trough' || fo.type === 'liquid')) fo.cap = base.kind === 'farrow' ? 80 : 110; if (o.l > 0) fo.len = o.l; if (o.w > 0) fo.d = o.w; if (o.h > 0) fo.h = o.h; sp.feeders.push(fo); }"],
  ["slot: p.at, n: o.n || 1, pos: p.pos == null ? null : p.pos, shared: !!o.shared });",
    "slot: p.at, n: o.n || 1, pos: p.pos == null ? null : p.pos, shared: !!o.shared, h: o.h > 0 ? o.h : undefined });"],
  ["sp.banks.push({ wall: p.at === 'middle' ? 'mid' : p.at, n: p.n || 4, pos: p.pos == null ? 50 : p.pos, lock: !!o.lock, pi: i });",
    "sp.banks.push({ wall: p.at === 'middle' ? 'mid' : p.at, n: p.n || 4, pos: p.pos == null ? 50 : p.pos, lock: !!o.lock, pi: i, sw: o.w > 0 ? o.w : undefined, sl: o.l > 0 ? o.l : undefined, sh: o.h > 0 ? o.h : undefined });"],
  ["sp.gates.push({ slot: p.at, pos: p.pos == null ? 50 : p.pos, pi: i });",
    "sp.gates.push({ slot: p.at, pos: p.pos == null ? 50 : p.pos, pi: i, w: o.w > 0 ? o.w : undefined, h: o.h > 0 ? o.h : undefined });"],
  ["    if (has('box')) { if (o.shape === 'tri') sp.creep.shape = 'tri'; if (o.bw > 0) sp.creep.bw = Math.round(o.bw); if (o.bl > 0) sp.creep.bl = Math.round(o.bl); }\n",
    "    if (has('box')) { if (o.shape === 'tri') sp.creep.shape = 'tri'; if (o.bw > 0) sp.creep.bw = Math.round(o.bw); if (o.bl > 0) sp.creep.bl = Math.round(o.bl); }\n    const oo = (k) => ((heat.find((h) => h.kind === k) || {}).opt || {});\n    if (has('lamp') && oo('lamp').h > 0) sp.creep.hang = oo('lamp').h; if (has('mat') && oo('mat').w > 0) sp.creep.mw = oo('mat').w; if (has('mat') && oo('mat').l > 0) sp.creep.ml = oo('mat').l; if (has('box') && oo('box').h > 0) sp.creep.bh = oo('box').h;\n"],
  ["sp.crate = { swing: !!o.swing, open: !!o.open, angle: crate.turn || 0, pos: crate.at }; if (o.twin) sp.crate.twin = true; }",
    "sp.crate = { swing: !!o.swing, open: !!o.open, angle: crate.turn || 0, pos: crate.at }; if (o.twin) sp.crate.twin = true; else { if (o.w > 0) sp.crate.w = o.w; if (o.l > 0) sp.crate.l = o.l; if (o.h > 0) sp.crate.h = o.h; } }"],
  // the type's own wall height, its pair flag and its own size (a caller that sets another size is drawing it in a room)
  ["  if (t.parts) return specFromParts(ms, t.parts, t.w || pre.w, t.l || pre.l);\n  return ms;\n}",
    "  const sp = t.parts ? specFromParts(ms, t.parts, t.w || pre.w, t.l || pre.l) : ms;\n  if (t.wallH > 0) sp.wallH = t.wallH;\n  if (t.pair) sp.pair = true;\n  sp.own = { w: sp.w, l: sp.l };\n  return sp;\n}"]
];

const SCHEMA = [
  ['- A heat spot is one spot: lamp, mat and box all share one `at`. A box replaces the lamp and the mat.\n',
    '- A heat spot is one spot: lamp, mat and box all share one `at`. A box replaces the lamp and the mat.\n' +
    '- Round 9: `wallH` (cm, 30..250) is the pen\'s wall height; for a stall pen it is the stall\'s height. Missing = the preset\'s.\n' +
    '- Round 9: `pair: true` makes a pair type: two pens built together, the second the mirror of the first, so the wall between them carries the shared parts (a two-sided feeder or drinker on pen 1\'s right wall). A run of a pair type mirrors its pens in pairs from its first pen (the run\'s `pattern` does not apply); a lane adds and takes them two at a time. Pens are still counted one by one (12 pens = A1..A12).\n' +
    '- Round 9: part sizes live in `opt` (cm): `w`, `l`, `h`. Stalls: each stall\'s width, length, height. Crate: width, length, height. Feeder: trough length along its wall (`l`), width out from it (`w`), height (`h`); a dry hopper `l` and `h`. Drinker: drinking height `h`. Lamp: hanging height `h`. Mat: `w`, `l`. Box: `bw`, `bl` and height `h`. Gate: `w`, `h`. Missing = the model\'s own; the model holds each to what fits the pen.\n']
];

function apply(src, list, what, ranges) {
  let s = src;
  list.forEach((pr) => {
    const old = pr[0], nw = pr[1];
    const r = ranges ? ranges(s) : [[0, s.length]];
    let hits = [];
    r.forEach((rg) => { let i = s.indexOf(old, rg[0]); while (i >= 0 && i + old.length <= rg[1]) { hits.push(i); i = s.indexOf(old, i + 1); } });
    if (hits.length !== 1) throw new Error(what + ': expected 1 of ' + JSON.stringify(old.slice(0, 90)) + ', found ' + hits.length);
    s = s.slice(0, hits[0]) + nw + s.slice(hits[0] + old.length);
  });
  return s;
}
// outside the FLOW-UI block
const outside = (s) => { const a = s.indexOf('// FLOW-UI-BEGIN\n'); if (a < 0) return [[0, s.length]]; const b = s.indexOf('\n// FLOW-UI-END\n', a); return [[0, a], [b < 0 ? s.length : b, s.length]]; };

const out = [];
dirs.forEach((dir) => {
  const pe = path.join(dir, 'layout.engine.js'), ph = path.join(dir, 'ActLayout3JS.dc.html'), ps = path.join(dir, 'layout.schema.md');
  if (fs.existsSync(pe)) out.push([pe, apply(fs.readFileSync(pe, 'utf8'), ENGINE, pe)]);
  if (fs.existsSync(ph)) { const h = fs.readFileSync(ph, 'utf8'); out.push([ph, apply(apply(h, ENGINE, ph + ' (engine)', outside), KIT, ph + ' (kit)', outside)]); }
  if (fs.existsSync(ps)) out.push([ps, apply(fs.readFileSync(ps, 'utf8'), SCHEMA, ps)]);
});
out.forEach((o) => fs.writeFileSync(o[0], o[1]));
console.log('r9 pen patch: ' + out.length + ' files (' + ENGINE.length + ' engine, ' + KIT.length + ' kit, ' + SCHEMA.length + ' schema edits)');
