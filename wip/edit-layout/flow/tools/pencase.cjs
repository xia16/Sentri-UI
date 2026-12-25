// pencase.cjs: a real pen, as it was collected (flow/cases/pens.*.json), turned into what a farmer would do in the pen editor (a plan for
// tools/pen.cjs), and what came out held against the real pen.
//   node tools/pencase.cjs plan <cases.json...> > plans.json      node tools/pencase.cjs score <cases.json,...> <dir with pens_*.json>
// A case: { id, title, stage, w, l (cm), floor?, things: [{ what, kind, n, w, l, x, y (middle, cm from the back left corner), faces, against }] }
const fs = require('fs');
const OPP = { left: 'right', right: 'left', back: 'front', front: 'back' }, SIDES = ['left', 'right', 'back', 'front'];
const dir = (t) => { const m = /\b(back|front|left|right)\b/.exec(String(t || '').toLowerCase()); return m ? m[1] : null; };
const M = (cm) => +(cm / 100).toFixed(2);
const words = (t) => String(t || '').toLowerCase();
// where a thing stands: metres from the pen's middle; the walls it is close to
function place(c, t) {
  const w = +t.w || 0, l = +t.l || 0, x = t.x != null ? +t.x : c.w / 2, y = t.y != null ? +t.y : c.l / 2;
  return { x: x - c.w / 2, z: y - c.l / 2, d: { left: x - w / 2, right: c.w - x - w / 2, back: y - l / 2, front: c.l - y - l / 2 } };
}
const nearest = (d) => SIDES.slice().sort((a, b) => d[a] - d[b])[0];
const corner = (p) => (p.z < 0 ? 'b' : 'f') + (p.x < 0 ? 'l' : 'r');
const isTurned = (t) => /left|right/.test(words(t.faces)) && !/diag|angle|\d/.test(words(t.faces));
const stage = (c) => words([c.stage, c.type, c.title].join(' '));
function kindOf(t, c) { // what this thing is in the editor's own terms
  const s = words(t.what), k = t.kind;
  if (k === 'station') return 'station'; if (k === 'stalls' || k === 'crate' || k === 'gate' || k === 'lamp' || k === 'mat' || k === 'drinker' || k === 'feeder') return k;
  if (k === 'creepbox') { if (Math.min(+t.w || 0, +t.l || 0) > 130 || (+t.w || 0) * (+t.l || 0) > 25000) return 'kennel'; return 'creepbox'; }
  if (k === 'partition') return /rail|bar|fence|post/.test(s) ? 'bars' : 'wall'; if (k === 'kennel') return 'kennel';
  if (k === 'rack' || k === 'step' || k === 'other') return 'thing'; return 'area';
}
// What a case calls "outside" is not the pen: a pen or stalls next door are pens of their own in the lane. An outdoor run is the pen's: the pen is
// built as big as both, with the house wall between them.
function norm(c0) {
  const c = JSON.parse(JSON.stringify(c0)), out = (t) => /outside/.test(words(t.against)); c.outside = [];
  c.things.filter((t) => out(t) && kindOf(t, c) === 'area' && /run|yard|outdoor|veranda|patio/.test(words(t.what)) && t.x != null && t.w && t.l).forEach((t) => {
    const p = place(c, t), d = nearest(p.d); if (p.d[d] > -20) return; t.against = '';
    const add = Math.round(d === 'left' || d === 'right' ? t.w : t.l), wall = { kind: 'partition', what: 'house wall', n: 1, extra: true };
    if (d === 'left') { c.things.forEach((q) => { if (q.x != null) q.x += add; }); Object.assign(wall, { w: 5, l: c.l, x: add, y: c.l / 2 }); c.w += add; } else if (d === 'right') { Object.assign(wall, { w: 5, l: c.l, x: c.w, y: c.l / 2 }); c.w += add; }
    else if (d === 'back') { c.things.forEach((q) => { if (q.y != null) q.y += add; }); Object.assign(wall, { w: c.w, l: 5, x: c.w / 2, y: add }); c.l += add; } else { Object.assign(wall, { w: c.w, l: 5, x: c.w / 2, y: c.l }); c.l += add; }
    c.things.push(wall);
  });
  // a row that is said to face the wall it stands against has its heads there: what a row faces is the side its sows come in from
  c.things.forEach((t) => { if (t.kind === 'stalls' && dir(t.faces) && dir(t.against) === dir(t.faces) && !/free/.test(words(t.against))) t.faces = OPP[dir(t.faces)]; });
  c.outside = c.things.filter(out); c.things = c.things.filter((t) => !out(t)); return c;
}
// the way a crate is turned: 0 the sow's head to the front, then in steps of 45 degrees, away from the creep first
function headOf(c, t, ks) {
  const f = dir(t.faces), s = words(t.what), h = /head[^,;]*? to (?:the )?(back|front|left|right)(?: (left|right))?/.exec(s); let x = 0, z = 0; const put = (d) => { if (d === 'left') x = -1; if (d === 'right') x = 1; if (d === 'back') z = -1; if (d === 'front') z = 1; };
  if (/angle|diag|slant/.test(words(t.faces) + s)) { if (h) { put(h[1]); if (h[2]) put(h[2]); } const tr = c.things.find((q, i) => ks[i] === 'feeder' && q.x != null); if (tr && !(x && z)) { x = Math.sign(tr.x - t.x) || x; z = Math.sign(tr.y - t.y) || z; } if (!x) x = -1; if (!z) z = 1; }
  else { if (f) put(OPP[f]); else z = 1; const tr = c.things.find((q, i) => ks[i] === 'feeder' && q.x != null && /trough|sow/.test(words(q.what))), e = (sg) => Math.hypot(tr.x - (t.x + sg * x * t.l / 2), tr.y - (t.y + sg * z * t.l / 2)); if (tr && t.x != null && t.l && e(-1) < 60 && e(1) > 60) { x = -x; z = -z; } }
  const w = c.things.map((q, i) => (/lamp|mat|creepbox/.test(ks[i]) && q.x != null ? corner(place(c, q)) : null)).filter(Boolean)[0], cs = w && w[1] === 'l' ? -1 : 1;
  const turn = (Math.round(Math.atan2(-cs * x, z) * 4 / Math.PI) * 45 + 360) % 360, away = cs < 0 ? 'right' : 'left';
  return { turn, wall: turn === 90 ? away : turn === 270 ? OPP[away] : turn > 90 && turn < 270 ? 'back' : 'front', x, z };
}
function floorOf(c) {
  const F = c.floor, t = words(typeof F === 'string' ? F : F && (F.kind || F.what)), all = words([c.title, c.target, (c.checks || []).join(' '), t].join(' '));
  const strips = c.things.filter((q) => kindOf(q, c) === 'area' && /slat|dung|grid|grate|mesh|woven wire|wire floor/.test(words(q.what)) && !/solid/.test(words(q.what)));
  const full = strips.filter((q) => { const p = place(c, q); return (p.d.left < 40 && p.d.right < 40) || (p.d.back < 40 && p.d.front < 40); }), used = [];
  let f = null;
  const at = (q) => { const p = place(c, q); if (p.d.left < 40 && p.d.right < 40) return p.d.back < 25 ? 'back' : p.d.front < 25 ? 'front' : Math.abs(p.z) < c.l * 0.08 ? 'middle' : null; return p.d.left < 25 ? 'left' : p.d.right < 25 ? 'right' : null; };
  if (full.length === 1 && full[0].w * full[0].l < c.w * c.l * 0.93 && at(full[0])) { const a = at(full[0]); f = { floor: 'part', slats: a, slatd: M(a === 'left' || a === 'right' ? full[0].w : full[0].l) }; used.push(full[0]); }
  else if (full.length === 2 && at(full[0]) && at(full[1]) && at(full[0]) !== at(full[1]) && ['back', 'front'].includes(at(full[0])) && ['back', 'front'].includes(at(full[1])) && Math.abs(full[0].l - full[1].l) < 60) { f = { floor: 'part', slats: 'ends', slatd: M((full[0].l + full[1].l) / 2) }; used.push(full[0], full[1]); }
  if (!f && full.some((q) => q.w * q.l >= c.w * c.l * 0.93)) { f = { floor: 'slats' }; used.push(full.find((q) => q.w * q.l >= c.w * c.l * 0.93)); }
  if (!f) f = /raised deck|flat.?deck|deck on a frame|raised on/.test(all) ? { floor: 'raised' } : /fully slatted|full(y)? slat|all slats|slats all over|slatted all over|all mesh|plastic slats|mesh floor/.test(all) || t === 'slats' ? { floor: 'slats' } : /deep.?(straw|litter|bed)|whole pen is (one )?(a )?(shallow |deep )?bed|bedded pen|bedding all over|sawdust/.test(all) || t === 'bed' ? { floor: 'bed' } : /solid/.test(all) && !/slat/.test(all) ? { floor: 'solid' } : strips.length ? { floor: 'solid' } : { floor: null };
  f.used = used; return f;
}
function baseOf(c, ks) {
  const s = stage(c), crate = c.things.filter((t, i) => ks[i] === 'crate'), all = words(c.title + ' ' + c.target + ' ' + crate.map((q) => q.what).join(' '));
  if (crate.length === 2 && !crate.some((q) => /angle|diag/.test(words(q.faces)))) return 'Twin crate (China)';
  if (crate.length) return /diag|slant|angle|corner to corner|\d\d/.test(words(crate[0].faces)) ? 'Diagonal crate' : /swing|open|temporary|hinge|loose|free/.test(all) && !/fixed/.test(all) ? 'Swing-side pen' : 'Farrowing crate';
  if (/farrow|lactat|suckl/.test(s) && (+c.animals || 1) < 3) return 'Free farrowing pen';
  if (ks.includes('station')) return 'ESF station pen'; if (ks.includes('stalls')) return 'Free-stall pen';
  if (/nurs|wean/.test(s)) return 'Nursery pen'; if (/finish|grow|fatten/.test(s)) return 'Grow-finish pen'; if (/boar/.test(s)) return 'Boar pen'; if (/hosp|sick|recover/.test(s)) return 'Sick pen'; if (/gilt/.test(s)) return 'Gilt pen';
  return 'Floor-fed group pen';
}
function feederType(t, farrow, station) {
  if (station) return 'Feeding station'; const s = words(t.what);
  if (/liquid/.test(s)) return 'Liquid trough'; if (/divider|shoulder|places|stanchion/.test(s) && !farrow) return 'Trough with dividers'; if (/wet|tube|porridge|mash|gruel|pipe/.test(s) && !farrow) return 'Wet-dry feeder';
  if (/drop|floor/.test(s) && !farrow) return 'Drop feeder'; if (/trough/.test(s)) return 'Trough'; return 'Dry hopper';
}
const name = (t) => { const s = String(t.what || '').replace(/\s*[\(,;:].*$/, '').trim(); return (s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 28).trim(); };
function plan(c0) {
  const c = c0.outside ? c0 : norm(c0);
  const ks = c.things.map((t) => kindOf(t, c)), base = baseOf(c, ks), farrow = /crate|Swing|farrow/i.test(base), f = floorOf(c), P = [], notes = [];
  const p0 = { id: c.id, base: base, w: M(c.w), l: M(c.l), keep: ks.includes('crate') ? ['crate'] : [], parts: P };
  if (f.floor && !(farrow && f.floor === 'bed' && false)) { p0.floor = f.floor; if (f.slats) { p0.slats = f.slats; p0.slatd = f.slatd; } }
  if (c.animals > 0 && !ks.includes('crate') && c.animals < 1000 && base !== 'Free farrowing pen') p0.per = Math.round(c.animals);
  const order = { area: 0, kennel: 1, crate: 2, wall: 3, bars: 3, stalls: 4, station: 5, feeder: 6, creepbox: 7, mat: 8, lamp: 9, drinker: 10, gate: 11, thing: 12 };
  // what comes with another part: a crate's hinged side and its trough, the trough along the heads of a row of stalls, the pen's own walls
  const via = p0.via = {}, cr = c.things.find((t, i) => ks[i] === 'crate'), hd = cr ? headOf(c, cr, ks) : null, twin = base === 'Twin crate (China)';
  c.things.forEach((t, i) => {
    const s = words(t.what), p = place(c, t), W = +t.w || 0, L = +t.l || 0;
    if (cr && ks[i] === 'gate' && /crate|swing side|side when open/.test(s) && !/pen door|to the/.test(s)) { via[i] = 'side'; p0.sides = /open/.test(s) || p0.sides === 'open' ? 'open' : 'swing'; }
    if (ks[i] === 'feeder' && t.x != null) c.things.forEach((q, j) => { if (ks[j] !== 'stalls' || via[i] || !(q.w && q.l)) return; const v = /left|right/.test(words(q.faces)), h = OPP[dir(q.faces) || 'front'], hx = q.x + (h === 'left' ? -q.l / 2 : h === 'right' ? q.l / 2 : 0), hy = q.y + (h === 'back' ? -q.l / 2 : h === 'front' ? q.l / 2 : 0); if ((v ? Math.abs(t.x - hx) : Math.abs(t.y - hy)) < 45 && (v ? Math.abs(t.y - hy) : Math.abs(t.x - hx)) < q.n * q.w / 2 + 20) via[i] = 'row'; });
    if ((ks[i] === 'wall' || ks[i] === 'bars') && !t.extra && t.x != null && ((L > W && L > c.l * 0.5 && Math.min(p.d.left, p.d.right) < 8) || (W > L && W > c.w * 0.5 && Math.min(p.d.back, p.d.front) < 8))) via[i] = 'pen';
  });
  c.things.map((t, i) => ({ t, i, k: ks[i] })).filter((q) => !via[q.i] && !(twin && q.k === 'crate')).filter((q) => !f.used.includes(q.t)).sort((a, b) => order[a.k] - order[b.k] || (b.t.w || 0) * (b.t.l || 0) - (a.t.w || 0) * (a.t.l || 0)).forEach(({ t, i, k }) => {
    const p = place(c, t), n = Math.max(1, Math.round(t.n || 1)), at = [M(p.x), M(p.z)], s = words(t.what), fc = dir(t.faces), W = +t.w || 0, L = +t.l || 0; let q = null;
    if (k === 'stalls') {
      const v = fc === 'left' || fc === 'right', sw = W || 65, sl = L || 210, side = fc || 'front', wall = OPP[side], pl = { left: p.x + c.w / 2, right: c.w / 2 - p.x, back: p.z + c.l / 2, front: c.l / 2 - p.z }[wall];
      if (pl - sl / 2 < 45) q = { kind: 'stalls', at: wall, along: v ? at[1] : at[0], n: n, w: M(sw), l: M(sl) }; else q = { kind: 'stalls', at: at, n: n, w: M(sw), l: M(sl), single: true, side: side };
    } else if (k === 'station' || k === 'feeder') {
      const ty = feederType(t, farrow, k === 'station'), long = Math.max(W, L), wl = nearest(p.d), trough = /rough/.test(ty), near = p.d[wl] < (ty === 'Feeding station' ? 30 : 45), off = ty === 'Drop feeder' ? !near : !near;
      if (cr && !twin && k === 'feeder' && /sow|trough|feeder/.test(s) && !/creep|piglet/.test(s) && t.x != null) { const hx = cr.x + hd.x * (hd.z ? 0.7 : 1) * cr.l / 2, hy = cr.y + hd.z * (hd.x ? 0.7 : 1) * cr.l / 2; if (Math.hypot(t.x - hx, t.y - hy) < 75) { P.push({ kind: 'feeder', type: /liquid/.test(s) ? 'Liquid trough' : 'Trough', at: hd.wall, along: 0, head: true, i: i }); return; } }
      if (twin && k === 'feeder') { via[i] = 'crate'; return; }
      q = { kind: 'feeder', type: ty }; if (off) { q.at = at; if (trough) q.side = W >= L ? 'front' : 'right'; else if (k === 'station') q.side = fc ? OPP[fc] : L >= W ? 'back' : 'right'; } else { const w2 = trough && W && L ? (W >= L ? (p.z < 0 ? 'back' : 'front') : p.x < 0 ? 'left' : 'right') : wl; const w3 = p.d[w2] < 60 ? w2 : wl; q.at = w3; q.along = w3 === 'left' || w3 === 'right' ? at[1] : at[0]; }
      if (trough && long > 0) q.len = M(long * (W && L && n > 1 && long < 70 ? n : 1)); if (n > 1 && (ty === 'Drop feeder' || k === 'station')) q.n = n; else if (n > 1 && !trough) q.many = n;
      if (/shared|partition|next pen/.test(words(t.against)) && !off && ty !== 'Drop feeder') q.shared = true;
      if (k === 'station' && !off) { q.at = at; q.side = fc ? OPP[fc] : L >= W ? 'back' : 'right'; delete q.along; }
    } else if (k === 'drinker') {
      const wl = nearest(p.d), ty = /bowl|cup|trough|water(er)?$/.test(s) ? 'Bowl' : 'Nipple'; q = { kind: 'drinker', type: ty, n: n }; if (p.d[wl] < 60 || t.x == null) { q.at = wl; q.along = wl === 'left' || wl === 'right' ? at[1] : at[0]; } else q.at = at;
    } else if (k === 'crate') { const cross = hd.turn % 180 === 90, side = cross ? 'center' : p.x < -c.w * 0.12 ? 'left' : p.x > c.w * 0.12 ? 'right' : 'center'; q = { kind: 'crate', at: side, turn: hd.turn }; if (cross && Math.abs(p.z) > c.l * 0.12) q.at = [0, p.z < 0 ? -c.l * 0.003 : c.l * 0.003]; if (W && L) { q.w = M(Math.min(W, L)); q.l = M(Math.max(W, L)); } q.sides = p0.sides || (/hinge|swing|open|loose|temporary/.test(s) ? (/open(s|ed)? out|when open|opened/.test(s) ? 'open' : 'swing') : 'fixed'); }
    else if (k === 'creepbox' && t.x != null && ((p.d.left > 60 && p.d.right > 60) || (p.d.back > 60 && p.d.front > 60))) q = { kind: 'area', name: name(t), at: at, w: M(W || 100), l: M(L || 60), fence: 'none', cover: true };
    else if (k === 'creepbox') { q = { kind: 'box', at: corner(p), w: M(W || 60), l: M(L || 100) }; if (/triang|three.?corner/.test(s + words(t.faces))) q.tri = true; }
    else if (k === 'lamp' || k === 'mat') { q = { kind: k, at: corner(p) }; if (k === 'mat' && W && L) { if (Math.min(W, L) > 100 || !farrow) q = { kind: 'area', name: name(t), at: at, w: M(W), l: M(L), fence: 'none', floor: 'mat' }; else { q.w = M(W); q.l = M(L); } } if (n > 1) q.many = n; }
    else if (k === 'gate') { const two = W && !L ? ['back', 'front'] : L && !W ? ['left', 'right'] : W > L * 2 ? ['back', 'front'] : L > W * 2 ? ['left', 'right'] : SIDES, wl = two.slice().sort((a, b) => p.d[a] - p.d[b])[0], alongX = W || L ? W >= L : !/left|right/.test(words(t.faces)); const inw = c.things.find((o) => (o.kind === 'partition' || o.kind === 'wall') && /wall/.test(words(t.against)) && /free/.test(words(t.against)) && Math.abs((o.y || 0) - (t.y == null ? -1e4 : t.y)) < 30);
      const loose = t.x == null && !inw && /^free/.test(words(t.against));
      if (t.x != null && p.d[wl] > 60 || inw || loose) { const gx = t.x == null ? 0 : at[0]; q = { kind: 'gate', at: loose ? [M(c.w * 0.2), M(c.l * 0.2)] : [gx, inw ? M(inw.y - c.l / 2) : at[1]], side: inw || alongX ? 'front' : 'right', free: true }; if (Math.max(W, L) >= 40) q.w = M(Math.max(W, L)); if (n > 1) q.many = n; } else { q = { kind: 'gate', at: wl, along: wl === 'left' || wl === 'right' ? at[1] : at[0] }; if (Math.max(W, L)) q.w = M(Math.max(W, L)); } }
    else if (k === 'wall' || k === 'bars') { const along = W >= L ? 'x' : 'z'; q = { kind: 'wall', at: at, along: along, len: M(Math.max(W, L, 30)) }; if (k === 'bars') q.bars = true; if (n > 1) { q.many = n; } }
    else if (k === 'thing') { q = { kind: 'thing', name: name(t), at: at, w: M(W || 60), l: M(L || 60) }; if (/step/.test(s)) q.h = 0.2; if (/ramp/.test(s)) q.h = 0.5; if (n > 1) q.many = n; }
    else { // an area of the floor; a kennel is one with a cover, open to one side
      const hut = k === 'kennel' || /kennel|hut|cover|\blids?\b|sleeping box|roof/.test(s), bays = /bay|kennel|box/.test(s) && n > 1 ? n : 1, horiz = !fc || fc === 'front' || fc === 'back'; let w = W || 100, l = L || 100;
      if (bays > 1) { if (horiz) { if (w * n <= c.w * 1.05) w *= n; } else if (l * n <= c.l * 1.05) l *= n; }
      q = { kind: 'area', name: name(t), at: at, w: M(Math.min(w, c.w - 6)), l: M(Math.min(l, c.l - 6)), fence: bays > 1 || hut ? (fc ? 'open' : bays > 1 ? 'all' : 'none') : /nest|room|court|pen\b|yard/.test(s) && fc ? 'open' : 'none' };
      if (q.fence === 'open') q.open = fc; if (bays > 1) { q.bays = bays; q.row = horiz ? 'x' : 'z'; } else if (n > 1) q.many = n;
      if (hut) q.cover = true; if (/straw|bed|litter|sawdust|nest/.test(s)) q.floor = 'bed'; else if (/slat|dung|grid|mesh/.test(s)) q.floor = 'slats'; else if (/mat|rubber/.test(s)) q.floor = 'mat'; else if (/solid|concrete|platform|pad/.test(s)) q.floor = 'solid';
      if (/balcony|second level|upper/.test(s)) q.up = 1.3; else if (/raised|platform|\bpad\b|step up/.test(s)) q.up = 0.4;
    }
    if (q) { q.i = i; P.push(q); }
  });
  // two rows that stand heads together, or with a walk between their heads, are one double row
  P.filter((q) => q.kind === 'stalls' && q.single).forEach((a) => { if (a.i2 != null || !P.includes(a)) return; const v = /left|right/.test(a.side), k = v ? 0 : 1, s = a.side === 'back' || a.side === 'left' ? 1 : -1;
    const b = P.find((q) => q !== a && q.kind === 'stalls' && q.single && q.i2 == null && q.side === OPP[a.side] && q.n === a.n && Math.abs(q.w - a.w) < 0.03 && Math.abs(q.l - a.l) < 0.16 && Math.abs(q.at[1 - k] - a.at[1 - k]) < 0.35 && (q.at[k] - a.at[k]) * s > 0); if (!b) return;
    const gap = Math.abs(b.at[k] - a.at[k]) - (a.l + b.l) / 2; if (gap < -0.1 || gap > 3) return;
    const c = [0, 0]; c[k] = +((a.at[k] + b.at[k]) / 2).toFixed(2); c[1 - k] = a.at[1 - k]; Object.assign(a, { at: c, single: false, dbl: true, side: v ? 'right' : 'front', i2: b.i, gap: Math.max(0.1, +gap.toFixed(2)) }); P.splice(P.indexOf(b), 1); });
  return p0;
}
// ----- what came out against the real pen -----
function score(c0, R) {
  const c = norm(c0);
  const pl = plan(c), g = R && R.got, out = { id: c.id, bad: (R && R.bad) || ['not built'], miss: [], n: 0, ok: 0 }; if (!g) { out.n = c.things.length; out.pct = 0; return out; }
  const put = (w, ok, say) => { out.n += w; if (ok) out.ok += w; else out.miss.push(say); }, near = (a, b, S) => Math.abs(a - b) <= Math.max(35, S * 0.07), W = g.w, L = g.l, pool = g.parts.slice();
  put(2, Math.abs(W - c.w) <= 6 && Math.abs(L - c.l) <= 6, 'pen is ' + W + ' × ' + L + ', not ' + c.w + ' × ' + c.l);
  const fl = floorOf(c); if (fl.floor) put(1, g.floor && g.floor.kind === fl.floor && (!fl.slats || g.floor.at === fl.slats), 'floor ' + JSON.stringify(g.floor) + ', not ' + fl.floor + ' ' + (fl.slats || ''));
  const pos = (p) => { const o = p.opt || {}; if (o.x != null) return { x: o.x, z: o.z || 0 }; if (p.r) return p.r; const u = ((p.pos == null ? 50 : p.pos) - 50) / 100; const v = p.at === 'left' || p.at === 'right'; return v ? { x: p.at === 'left' ? -W / 2 : W / 2, z: u * L, wall: 1 } : p.at === 'back' || p.at === 'front' ? { x: u * W, z: p.at === 'back' ? -L / 2 : L / 2, wall: 1 } : null; };
  // each real thing is held against one part of its kind: the one with its name, its place and its size
  const need = c.things.map((t, i) => ({ t, i, q: pl.parts.find((x) => x.i === i || x.i2 === i), p: place(c, t) })).filter((r) => !fl.used.includes(r.t)), pairs = [];
  need.forEach((r) => { if (r.q) pool.forEach((x) => { if (x.kind !== r.q.kind) return; const a = pos(x), o = x.opt || {}; let d = a && r.t.x != null ? Math.hypot(a.x - r.p.x, a.z - r.p.z) : 0; if (x.kind === 'stalls') { const row = (R.rows || [])[pool.filter((y) => y.kind === 'stalls').indexOf(x)] || []; d = row.length ? Math.min(...row.map((z) => Math.hypot((z[0] + z[2]) / 2 - r.p.x, (z[1] + z[3]) / 2 - r.p.z))) : 0; } if (r.q.w && o.w) d += Math.abs(o.w - r.q.w * 100) / 2; if (r.q.l && o.l) d += Math.abs(o.l - r.q.l * 100) / 2; if (r.q.name && o.name !== r.q.name) d += 500; if (x.kind === 'gate' && (x.at === 'middle') !== !!r.q.free) d += 300; pairs.push({ r, x, d }); }); });
  pairs.sort((a, b) => a.d - b.d); const taken = new Set(); pairs.forEach((z) => { if (z.r.hit || taken.has(z.x)) return; z.r.hit = z.x; taken.add(z.x); });
  need.forEach((r) => { if (r.q && r.q.dbl && !r.hit) r.hit = (need.find((o) => o !== r && o.q === r.q) || {}).hit; });
  need.forEach(({ t, i, q, p, hit }) => {
    const nm = (t.what || t.kind).slice(0, 40), k = q ? q.kind : null, v = pl.via[i], cr = g.parts.find((x) => x.kind === 'crate');
    if (v) { put(3, v === 'pen' || (v === 'side' ? cr && cr.opt && cr.opt.swing : v === 'row' ? g.parts.some((x) => x.kind === 'stalls') : !!cr), nm + ': not there'); return; }
    if (!q) { put(3, kindOf(t, c) === 'crate' && cr, nm + ': no way to make it'); return; }
    put(2, !!hit, nm + ': not there'); if (!hit) { out.n += 1; return; } const o = hit.opt || {}, a = pos(hit);
    if (k === 'stalls') { put(2, hit.n === q.n, nm + ': ' + hit.n + ' stalls, not ' + q.n); const row = (R.rows || []).flat().filter((r) => r[4] === hit.n), on = row.some((r) => near((r[0] + r[2]) / 2, p.x, c.w) && near((r[1] + r[3]) / 2, p.z, c.l)); put(2, on || !row.length, nm + ': the row stands elsewhere'); put(1, q.dbl ? hit.at === 'middle' && !o.single : q.side ? (o.side || '') === q.side || !q.single : hit.at === q.at, nm + ': faces another way'); }
    else if (k === 'crate') put(1, (hit.turn || 0) === (q.turn || 0), nm + ': turned ' + (hit.turn || 0) + ', not ' + q.turn);
    else if (q.head) put(1, hit.at === q.at, nm + ': not at the head');
    else if (a && t.x != null) { const d = Math.hypot(a.x - p.x, a.z - p.z), wall = hit.at === 'left' || hit.at === 'right' ? 'x' : hit.at === 'back' || hit.at === 'front' ? 'z' : null; put(1, (wall === 'x' ? hit.at === q.at : near(a.x, p.x, c.w)) && (wall === 'z' ? hit.at === q.at : near(a.z, p.z, c.l)), nm + ': stands ' + Math.round(d) + ' cm off'); }
    if (k === 'area') put(1, Math.abs(o.w - q.w * 100) < 12 && Math.abs(o.l - q.l * 100) < 12, nm + ': ' + o.w + ' × ' + o.l + ', not ' + Math.round(q.w * 100) + ' × ' + Math.round(q.l * 100));
    if (k === 'area' && !!o.cover !== !!q.cover) put(1, false, nm + ': cover');
    if (k === 'gate') put(1, (hit.at === 'middle') === !!q.free, nm + (q.free ? ': in the pen’s own wall, not inside the pen' : ': inside the pen'));
    if (q.many) put(1, g.parts.filter((x) => x.kind === k).length >= Math.min(q.many, 12), nm + ': one, not ' + q.many);
  });
  if (R.bad && R.bad.length) out.n += 1;
  out.pct = +(100 * out.ok / out.n).toFixed(1); return out;
}
module.exports = { plan, score, floorOf, kindOf, norm };
if (require.main === module) {
  const [, , cmd, files, dirn] = process.argv, cases = files.split(',').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  if (cmd === 'plan') console.log(JSON.stringify(cases.map(plan), null, 1));
  else { const got = {}; fs.readdirSync(dirn).filter((f) => /^pens_\d+\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(dirn + '/' + f, 'utf8')).forEach((r) => { got[r.id] = r; }));
    const S = cases.filter((c) => got[c.id] || !process.env.PART).map((c) => Object.assign(score(c, got[c.id]), { k: got[c.id] && got[c.id].clicks })); S.sort((a, b) => a.pct - b.pct).forEach((s) => { if (s.pct < 100) console.log(String(s.pct).padStart(5), s.id, '|', s.miss.concat(s.bad).join('; ').slice(0, 330)); });
    const m = S.reduce((a, s) => a + s.pct, 0) / (S.length || 1), wn = S.reduce((a, s) => a + s.n, 0), wo = S.reduce((a, s) => a + s.ok, 0), kk = S.map((s) => s.k || 0).sort((a, b) => a - b); console.log(S.length + ' pens | mean ' + m.toFixed(1) + '% | weighted ' + (100 * wo / wn).toFixed(1) + '% | whole (100%) ' + S.filter((s) => s.pct === 100).length + ' | ≥90% ' + S.filter((s) => s.pct >= 90).length + ' | clicks median ' + kk[kk.length >> 1] + ', worst ' + kk[kk.length - 1]); }
}
