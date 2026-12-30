// view.pens.js: who lives in a pen, how they stand in it, and what happens when it is opened (View). Pasted after view.r9.js by tools/r9_view_patch.cjs.
//  - Every kind of pig, any number in a pen, any pen: PIG_KINDS says what a kind is called, how large it is and whether it carries an ID.
//  - In a room the pigs live in their pens: they lie along the walls, eat, walk about (scatter in pigs.module.js). As many as there are, none on another:
//    a pen with more pigs than its floor holds shows as many as fit, the ones that need a look first, and its card says how many that are.
//  - A click on a pen with a group opens it. On an open floor its pigs get up and line up, side by side and all one way, so that each can be read and clicked. In a pen with stalls
//    who is in a stall is there and stays there, as she lies or stands: the picture must not say something else than the barn. The loose ones line up too, on the open floor
//    and never in a stall (the owner, 30 Dec: "loose but arranged. on the open floor").
//    The ones that need a look stand first. A click on a pig opens it; the next ones are an arrow away; closed, they go back to where they lay.
const PIG_KINDS = {
  sow: { one: 'sow', many: 'sows', cls: 'sow', id: 1 }, sows: { one: 'sow', many: 'sows', cls: 'sow', id: 1, group: true }, litter: { one: 'sow', many: 'sows', cls: 'sow', id: 1 }, dry: { one: 'sow', many: 'sows', cls: 'sow', id: 1 },
  sick: { one: 'sow', many: 'sows', cls: 'sow', id: 1 }, boar: { one: 'boar', many: 'boars', cls: 'boar', id: 1 }, gilts: { one: 'gilt', many: 'gilts', cls: 'gilt', id: 1, group: true },
  weaners: { one: 'weaner', many: 'weaners', cls: 'weaner', id: 0.55, group: true }, growers: { one: 'grower', many: 'growers', cls: 'grower', id: 0.1, group: true }, finishers: { one: 'finisher', many: 'finishers', cls: 'finisher', id: 0.1, group: true }
};
const pigKind = (c) => PIG_KINDS[(c && c.kind) || 'sow'] || PIG_KINDS.sow, pigsIn = (c) => (c && c.kind ? Math.max(1, c.n || 1) : 0);
// A lane that got another letter keeps its pigs: they are kept by the pen's code, and A1 is called N1 now. The lane remembers its first letter (pensMoved). For a layout made before it did,
// the letters that are gone and the new ones are paired in the order of the lanes.
function pensRenamed(cell, codes) {
  const lt = (k) => k.replace(/\d+$/, ''), of = (ks) => [...new Set(ks.map(lt))], had = of(Object.keys(cell).filter((k) => k !== 'note' && /\d$/.test(k))), now = of(codes.filter((k) => /\d$/.test(k))), gone = had.filter((l) => now.indexOf(l) < 0), fresh = now.filter((l) => had.indexOf(l) < 0), n = Math.min(gone.length, fresh.length);
  for (let i = 0; i < n; i++) Object.keys(cell).forEach((k) => { if (lt(k) !== gone[i] || k === 'note') return; const c = cell[k]; if (c && !c.was) c.was = k; cell[fresh[i] + k.slice(gone[i].length)] = c; delete cell[k]; });
  return n > 0;
}
// The pigs live in the pen they had at first, whatever that is called today: rows: the lanes' names and what they remember of it, their first letter (pigsLane) and the first numbers of
// their pens (pigsFrom, see keepPigs in the engine). was: the pen a pig had at first. What the cards say about it is made from that, so that it stays the same animal.
function pensMoved(cell, rows) {
  if (!rows.some((q) => q.from || q.lane)) return false; const lt = (k) => k.replace(/\d+$/, ''), ours = new Set([].concat(...rows.map((q) => [q.name, q.lane]))), old = {};
  Object.keys(cell).forEach((k) => { if (k === 'note' || !ours.has(lt(k))) return; (old[lt(k)] = old[lt(k)] || {})[k.slice(lt(k).length)] = cell[k]; delete cell[k]; });
  rows.forEach((q) => {
    const l = q.lane || q.name, had = old[l] || {}, put = (k, i) => { const c = k && had[k]; if (!c) return; if (l + k !== q.name + i && !c.was) c.was = l + k; cell[q.name + i] = c; };
    if (q.from) q.from.forEach((k, i) => put(k, i + 1)); else Object.keys(had).forEach((k) => put(k, k));
  });
  return true;
}
Object.assign(Component.prototype, {
  // ---------- who lives where ----------
  // the pen a sow stood in first, and where she of such a pen stands today ('' when her pen is gone)
  penWas(rid, code) { const c = ((this.IP && this.IP.cell[rid]) || {})[code]; return (c && c.was) || code; },
  pensNow(rid, l) { const C = (this.IP && this.IP.cell[rid]) || {}, at = {}; Object.keys(C).forEach((k) => { if (C[k]) at[C[k].was || k] = k; }); return this.IP ? l.map((w) => at[w]).filter(Boolean) : l.slice(); },
  // which pen each pen of a room was at first, the empty ones too: { code of today: its first code }, a new pen has a name of its own
  penFirst(rid) { const D = this.Dv().room[rid], f = (this.pkAt || {})[rid] || {}, o = {}; (D ? D.pens.concat(D.drawn || []) : []).forEach((p) => { o[p.code] = f[p.code] || p.code; }); return o; },
  rxStraw(before) { const l = this.pensNow('g2', ['D40', 'D41']); return l.length ? before + 'Keep ' + l.join(' and ') + ' on straw' : ''; },
  // the example herd, for pens the fixed plan does not know: a new or a changed room gets the pigs its pens are made for. Pens that are gone take theirs along.
  pkPlan(plan, blank) {
    this.bvShare = null; this.bvAll = [];
    const use = { Gestation: ['sow', 'sows'], Farrowing: ['litter', 'litter'], Nursery: ['weaners', 'weaners'], Finishing: ['finishers', 'finishers'], Gilts: ['gilts', 'gilts'], Boars: ['boar', 'boar'], Sick: ['sick', 'sick'] }, stock = this.M().stock;
    this.M().rooms.forEach((r) => {
      const cell = plan.cell[r.id] || (plan.cell[r.id] = {}), R = plan.room[r.id], dv = this.Dv().room[r.id], pens = dv ? dv.pens.concat(dv.drawn || []) : [], own = stock && stock[r.id], known = Object.keys(cell).some((k) => cell[k] && cell[k].kind) || cell.note; let changed = false;
      if (own) { Object.keys(cell).forEach((k) => { if (k !== 'note') delete cell[k]; }); Object.assign(cell, JSON.parse(JSON.stringify(own))); changed = true; }
      // (who has a batch, by the pens they had at first: what is still to do for whom is dealt out over these, so that it stays with the pig whatever is done to the pens)
      Object.keys(cell).forEach((k) => { if (cell[k] && cell[k].batch != null) this.bvAll.push([String(cell[k].batch), r.id + ':' + (cell[k].was || k), this.hs(r.id + (cell[k].was || k))]); });
      const there = new Set(pens.map((p) => p.code)), rows = (r.lanes || []).concat(r.ends || []), nm = rows.some((l) => l.pigsFrom || l.pigsLane) ? this.E.rowNames(r) : [], first = {}, fresh = {}; if (pensMoved(cell, rows.map((l, i) => ({ name: nm[i], from: l.pigsFrom, lane: l.pigsLane })))) changed = true; else if (!r.pigsGone && pensRenamed(cell, pens.map((p) => p.code))) changed = true;
      pens.forEach((p) => { const i = p.shape != null ? -1 : p.end != null ? (r.lanes || []).length + p.end : p.lane, l = rows[i]; if (!l || !(l.pigsFrom || l.pigsLane)) return; const n = +p.code.slice(nm[i].length), k = l.pigsFrom ? l.pigsFrom[n - 1] : n, f = (l.pigsLane || nm[i]) + k; if (k && f !== p.code) first[p.code] = f; if (!k) fresh[p.code] = p.code + '+'; }); (this.pkAt = this.pkAt || {})[r.id] = Object.assign({}, first, fresh);
      Object.keys(cell).forEach((k) => { if (k !== 'note' && !there.has(k)) { delete cell[k]; changed = true; } });
      if (!blank && !own) pens.forEach((p) => {
        const t = this.M().types.find((x) => x.id === p.type); if (!t || t.space) return; /* (a pen made for several kinds is there for the kind that lives in it) */ const c = cell[p.code], u = (c && c.kind && (t.uses || []).find((x) => (use[x] || []).indexOf(c.kind) >= 0)) || (t.uses || [])[0] || 'Gestation', per = (t.perPen || {})[u] || t.per || this.E.typicalPer(u), h = this.hs(r.id + (first[p.code] || p.code)), want = (use[u] || use.Gestation)[per > 1 ? 1 : 0];
        // (the fixed plan's pig stays where it fits: one sow in a stall is no group of twelve)
        if (c && c.kind) { const g = pigKind(c).group || pigsIn(c) > 1; if (g === per > 1 || c.kind === 'sick' || c.kind === 'boar') return; } else if (known) return;
        const few = h % 23 === 0 ? 0 : per > 1 ? Math.max(1, Math.round(per * (0.88 + (h % 13) / 100))) : h % 11 ? 1 : 0; changed = true; if (!few) { delete cell[p.code]; return; }
        cell[p.code] = { kind: want, n: few, tag: want === 'boar' ? 'B' + (500 + h % 99) : '20' + String(1000 + h % 8999), litter: want === 'litter' ? 9 + h % 6 : undefined, mode: ['suck', 'heap', 'mixed'][h % 3], was: first[p.code] };
        if (few > 8 && h % 9 === 0) cell[p.code].flag = { lvl: 'watch', why: 'Off feed', n: 1 + h % 2 }; if (few < 2) delete cell[p.code].n;
      });
      if (!changed) return;
      // what the map says under the room's name
      const by = {}; let urg = 0, wat = 0, young = 0; Object.keys(cell).forEach((k) => { const c = cell[k]; if (!c || !c.kind) return; const w = pigKind(c); by[w.many] = by[w.many] || { n: 0, one: w.one }; by[w.many].n += pigsIn(c); young += c.kind === 'litter' ? c.litter || 0 : 0; if (c.flag) { if (c.flag.lvl === 'urgent') urg++; else wat++; } });
      const L = Object.keys(by).sort((a, b) => by[b].n - by[a].n).map((w) => by[w].n.toLocaleString('en-GB') + ' ' + (by[w].n === 1 ? by[w].one : w)); Object.assign(R, { detail: L.concat(young ? [young.toLocaleString('en-GB') + ' piglets'] : []).join(', ') || (blank ? 'No pigs yet' : 'Empty'), short: L[0] || 'Empty', urgent: urg, need: urg + wat, pigs: Object.keys(by).reduce((a, w) => a + by[w].n, 0), arr: false });
    });
    // an ID is given once on the whole farm, and a pig keeps hers: what was given is remembered by the pen she had at first (pkNo), also while that pen is away, so that Undo brings
    // her back with it. All of them are given here, in one order, and not when a pen is opened: else the number of a few hung on which pen was opened first, and on what was edited
    const no = this.pkNo || (this.pkNo = new Map()), had = this.pkIds = new Set(no.values()), all = []; Object.keys(plan.cell).forEach((r) => Object.keys(plan.cell[r]).forEach((k) => { const c = plan.cell[r][k]; if (c && c.kind) all.push([r, k, c]); }));
    // (a pig that moved up a pen is asked for before the new one that stands in her old pen: the old number is hers)
    const seen = new Set(); all.sort((a, b) => (b[2].was ? 1 : 0) - (a[2].was ? 1 : 0)).forEach(([r, k, c]) => { let key = r + ':' + (c.was || k) + ':' + c.kind; while (seen.has(key)) key += '+'; seen.add(key); c.no = key; });
    all.forEach(([r, k, c]) => { if (!c.tag) return; const key = c.no; if (no.has(key)) { c.tag = no.get(key); return; } while (had.has(c.tag)) c.tag = String(200000 + (+String(c.tag).replace(/\D/g, '') * 7 + 13) % 99999); had.add(c.tag); no.set(key, c.tag); });
    all.forEach(([r, k, c]) => { if (pigKind(c).group || pigsIn(c) > 1) this.gpWho(r, k, c); });
    return plan;
  },
  // ---------- the pigs in their pens ----------
  vwFill(rm, o) {
    const P = PIGS_MODULE, gm = o.gm, X0 = o.X0, cell = o.cell, base = this.vwBase(), y0 = o.y0, rng = o.rng;
    // pen codes: one column of codes in each aisle
    gm.lanes.forEach((ln) => { const xA = X0 + ln.x0, xB = X0 + ln.x1; rm.pens.forEach((p) => { if (p.lane === ln.i) p.lx = o.labLeft[ln.i] ? Math.max(xA, p.x - p.sx / 2) + 0.32 : Math.min(xB, p.x + p.sx / 2) - 0.32; /* (at the pen's own edge: a lane can have pens of several depths) */ }); });
    rm.pens.forEach((p) => { if (p.end != null) p.lz = Math.max(p.z, p.z + p.sz / 2 - 0.6); }); // (across the room: at the front of the pen, in it. In front of it the number stood on the last stall of the lane that ends there)
    rm.pkLen = 0; rm.pkAll = null; const mir = (s) => (/B$/.test(s) ? s.slice(0, -1) : /^(belly|side|sideT|look|sit)$/.test(s) ? s + 'B' : s);
    rm.pens.concat(rm.spens || []).forEach((p) => {
      const c = cell[p.code]; o.setCur(p.code); if (!c || !c.kind) return;
      const k = pigKind(c), n = pigsIn(c), len = P.CLASSES[k.cls], tp = p.t && p.shape == null ? this.vwTpl(p) : null;
      const X = tp ? this.vwXf(p) : { pt: (x, z) => ({ x: (p.bx == null ? p.x : p.bx) + x / 100, z: (p.bz == null ? p.z : p.bz) + z / 100 }), dir: (x, z) => ({ x: x, z: z }) }, lay = tp ? tp.lay : { slots: [], feeds: [], drinks: [], soft: [], T0: 0 }, y = base + (lay.T0 || 0) / 100 + (lay.mats ? 0.045 : 0.004); // (mats, beds and slats laid on the floor lie a few centimetres higher)
      // in a stall her nose is at the trough and her rump clear of the rear gate: a short stall holds a smaller sow. (a stall for feeding only ends at her shoulder)
      const slots = lay.slots.map((s) => { const sl = s.sl / 100, full = len * 1.075, k = sl > 1.5 ? Math.min(1, (sl - 0.12) / full) : 1, f = sl ? sl / 2 - 0.05 - len * k * 0.53 : 0; return { x: s.x / 100 + s.dx * f, z: s.z / 100 + s.dz * f, yaw: P.yawTo(s.dx, s.dz), k: k, slim: s.slim, open: sl > 0 && sl < len }; }), bk = o.bucket(), at = (q) => { const a = X.pt(q.x * 100, q.z * 100), d = X.dir(Math.cos(q.yaw), -Math.sin(q.yaw)); return { x: a.x, z: a.z, yaw: P.yawTo(d.x, d.z) }; };
      bk.dy = y - y0; rm.pkLen = Math.max(rm.pkLen, len);
      if (!k.group && slots.length >= n && (n === 1 || c.kind === 'litter')) slots.slice(0, n).map(at).forEach((s) => {
        if (c.kind === 'litter' && c.litter) { const h = lay.heat ? X.pt(lay.heat.x, lay.heat.z) : { x: s.x + 1, z: s.z }, rx = Math.sin(s.yaw), rz = Math.cos(s.yaw); P.litterAt(o.field, rng, { x: s.x, z: s.z, y: y, yaw: s.yaw, belly: (h.x - s.x) * rx + (h.z - s.z) * rz >= 0 ? 1 : -1, litter: c.litter, mode: c.mode, heat: lay.heat ? h : null }); }
        else { const r = rng(); P.sowAt(o.field, rng, { x: s.x, z: s.z, y: y, yaw: s.yaw, cls: k.cls, tuck: true, belly: rng() < 0.5 ? 1 : -1, pose: r < 0.24 ? 'stand' : r < 0.36 ? 'eat' : r < 0.8 || (p.sx < 0.9 || p.sz < 0.9) ? 'belly' : 'side' }); }
      });
      else {
      const G = this.pkFloor(tp, p, k.cls, rm), near = (l) => l.map((f) => ({ x: f.x / 100, z: f.z / 100, a: f.a })), use = k.cls === 'sow' || k.cls === 'gilt' || (k.cls === 'boar' && c.inStalls > 0) ? slots : [], inn = c.inStalls != null ? Math.max(0, Math.min(use.length, n, c.inStalls)) : P.inStalls(G, n, use, len); // (how many are in a stall is given with the pigs, or made up for the example)
      let full = false, list = use.map((s, i) => [rng(), i]).sort((a, b) => a[0] - b[0]).slice(0, inn).map((q) => Object.assign({ fix: true, pose: use[q[1]].slim || rng() < 0.38 ? 'stand' : rng() < 0.3 ? 'eat' : rng() < 0.5 ? 'belly' : 'bellyB' }, use[q[1]]));
      if (use === slots) (lay.race || []).slice(0, Math.ceil((n - inn) / 15)).forEach((f) => { const r = 0.3 + 0.8 * len / 1.65; list.push({ x: f.x / 100 - f.dx * r, z: f.z / 100 - f.dz * r, yaw: P.yawTo(f.dx, f.dz), pose: 'eat', k: 1, fix: true }); });
      // (a stall for feeding only is open behind her shoulders: her place in one that is free is no floor to stand on, or she looks as if she were in it. Only where there is no other room)
      const shut = use.filter((s) => s.open && !list.some((q) => q.x === s.x && q.z === s.z)).map((s) => ({ x: s.x, z: s.z, yaw: s.yaw, pose: 'stand', k: s.k })), loose = (g) => P.scatter(rng, g, n - list.length, { cls: k.cls === 'grower' ? 'finisher' : k.cls, len: len, quick: n * rm.pens.length > 900, feeds: near(lay.feeds), drinks: near(lay.drinks), soft: lay.soft.map((r) => ({ x0: r.x0 / 100, x1: r.x1 / 100, z0: r.z0 / 100, z1: r.z1 / 100 })) }), out = loose(P.hold(G, list.concat(shut), len)); (shut.length && out.length < n - list.length ? loose(P.hold(G, list, len)) : out).forEach((q) => { if (use.length && q.pose === 'eat') q.fix = true; list.push(q); }); /* (who eats at the feeder of a pen with stalls stays there too) */
      // (more pigs than the pen holds: as many as also stand in line when it is opened, so that both show the same ones, counted once for equal pens. A pen too small for a single one still shows that somebody lives there)
      if (!list.length) list = [{ x: 0, z: 0, yaw: G.w >= G.l ? 0 : Math.PI / 2, pose: 'belly', k: Math.max(0.4, Math.min(1, Math.max(G.w, G.l) / (len * 1.1))) }];
      full = list.length < n; if (full) { const kept = ['line', k.cls, list.length].join(), most = use.length ? list.length : G.packs[kept] || (G.packs[kept] = P.lineAll(P.makeRng(n), G, list.length, { cls: k.cls, len: len }).pigs.length); if (c.flag) list = P.foremost(G, list, len, Math.min(n, c.flag.n || 1)); list = list.slice(0, Math.max(1, most)); } else if (c.flag) list = P.foremost(G, list, len, Math.min(n, c.flag.n || 1));
      const up = (q) => y + (tp ? this.pkUp(tp, q.x, q.z) : 0);
      list.forEach((q) => { const a = at(q); o.field.add(k.cls + '-' + (p.mirror ? mir(q.pose) : q.pose), { x: a.x, y: up(q), z: a.z, yaw: a.yaw, s: (q.k || 1) * (1 + (q.k ? rng.n(-0.03, 0) : rng.n(-0.045, 0.045))), tone: 1 + rng.n(-0.05, 0.04), fix: !!q.fix }); });
      if (k.group || n > 1) bk.pen = { p: p, G: G, at: at, up: up, cls: k.cls, len: len, n: list.length, held: use.length ? list.filter((q) => q.fix) : null, shut: shut };
      }
    });
    return true;
  },
  // the shapes of the pigs of this farm, made one by one while nothing else happens: a room then opens at once
  pkWarm() {
    if (this.pkWarmOn || !this.T || !this.IP || !this.rooms) return; this.pkWarmOn = true; const P = PIGS_MODULE, kit = this.pigKit || (this.pigKit = P.pigKit(this.T)), cls = {}, L = [];
    Object.keys(this.IP.cell).forEach((r) => Object.keys(this.IP.cell[r]).forEach((c) => { const x = this.IP.cell[r][c]; if (x && x.kind) { cls[pigKind(x).cls] = 1; if (x.litter) cls.piglet = 1; } }));
    Object.keys(cls).forEach((c) => ['belly', 'bellyB', 'side', 'sideB', 'stand', 'eat', 'walk', 'sideT', 'sideTB', 'look', 'lookB', 'sit', 'sitB'].forEach((p) => { if (c === 'piglet' && !/^(belly|side)B?$/.test(p)) return; ['lo', 'hi', 'xs'].forEach((l) => L.push([c + '-' + p, l])); }));
    const idle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 60), go = () => { if (this.alive === false || this.pigKit !== kit) return; const q = L.shift(); if (!q) return; kit.geo(q[0], q[1]); idle(go); }; idle(go);
  },
  // where the warning signs of a pen stand: over the pigs they are about (at most four, and not two side by side)
  vwFlagSpots(rm, rec, p, c) { const a = rec[p.code], n = Math.min(4, (c.flag && c.flag.n) || 1), up = this.Y.YF + 0.75; return a && a.pen && a.adds.length ? a.adds.slice(0, n).map((q) => ({ x: q[1].x, y: q[1].y + a.pen.len * 0.36, z: q[1].z })).map((q, i) => Object.assign(q, { sign: i })).filter((q, i, l) => !l.slice(0, i).some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 1.8)) : [{ x: p.x, y: up, z: p.z }]; },
  // the pen of the pig one points at: a sow standing in a stall is seen in front of the next stalls (this.ray is set)
  vwPigAt(rm) {
    if (!rm.penRec) return null; if (!rm.pkAll) { rm.pkAll = []; rm.pens.concat(rm.spens || []).forEach((p) => { const r = rm.penRec[p.code]; if (r) r.adds.forEach((a) => { const len = PIGS_MODULE.CLASSES[a[0].split('-')[0]] * (a[1].s || 1); if (len > 0.5) rm.pkAll.push({ x: a[1].x, y: a[1].y, z: a[1].z, yaw: a[1].yaw, len: len, low: /-(belly|side)/.test(a[0]), p: p }); }); }); }
    const g = this.gpS(), all = this.ui().vf ? rm.pkAll.filter((q) => !this.vfOut(rm.id, q.p.code)) : rm.pkAll, k = this.gpRayAt(rm, this.ray, all, true), q = k >= 0 ? all[k] : null; return q && !(g && g.code === q.p.code) ? q.p : null;
  },
  vwFlagAt(e, rm) {
    if (this.gpS()) return null; const c = this.renderer.domElement.getBoundingClientRect(), x = (e.clientX - c.left) * this.W / c.width, y = (e.clientY - c.top) * this.H / c.height; let hit = null, top = 0;
    // (of signs that lie on each other the one that is seen: an urgent one before the others, then the last)
    this.labels.forEach((L) => { if (L.kind !== 'flag' || !L.vis || L.roomId !== rm.id || !L.pen || Math.abs(x - L.sx) >= L.w / 2 + 4 || y <= L.sy - L.h - 11 || y >= L.sy + 3) return; const n = (Math.abs(x - L.sx) <= L.w / 2 && y >= L.sy - L.h - 7 && y <= L.sy - 7 ? 2 : 0) + (L.lvl === 'urgent' ? 1 : 0); if (n >= top) { top = n; hit = L.pen; this.vwSign = L.sign == null ? null : L.sign; } }); return hit && top < 2 && this.vwNoAt(e, rm) ? null : hit; // (beside a sign, on a number: the number)
  },
  // the pen whose number is under the pointer: it lies over the pigs of the pens beside it, or in the walkway in front of its own. The number of the pointed pen rises, so the place where it stood counts as well.
  // One that is only there while its pen is pointed at does not count, or the pointer would stick to that pen on its way along the row
  vwNoAt(e, rm) {
    const c = this.renderer.domElement.getBoundingClientRect(), x = (e.clientX - c.left) * this.W / c.width, y = (e.clientY - c.top) * this.H / c.height, on = (L, sx, sy) => Math.abs(x - sx) <= L.w / 2 && Math.abs(y - sy) <= L.h / 2; let hit = null;
    this.labels.forEach((L) => { if (L.kind !== 'pen' || !L.vis || !L.pen || L.hvN || L.roomId !== rm.id || (hit && !L.hot)) return; if (on(L, L.sx, L.sy)) { hit = L.pen; return; } if (hit || !L.rise) return; const q = L.pos.clone(); q.y -= L.rise; q.project(this.camera); if (on(L, (q.x + 1) * this.W / 2, (1 - q.y) * this.H / 2)) hit = L.pen; }); return hit;
  },
  // the floor of a pen for one size of pig (kept with the pen's model: a room of fifty equal pens measures it once), and how high it lies at a spot
  pkFloor(tp, p, cls, rm) {
    const P = PIGS_MODULE, r = P.CLASSES[cls] * P.WIDE * 0.42; if (tp) { const m = tp.map; if (!tp.floors[cls]) { tp.floors[cls] = P.penFloor(m.w, m.l, m.st, m.blocked, r, m.up); }
      // where a pig would be out of sight: behind a trough, a box or a solid wall, as the farm is looked at (the camera stands as the room is turned, 1 radian up)
      const F0 = tp.floors[cls], X = this.vwXf(p), a = X.dir(1, 0), b = X.dir(0, 1), yaw = this.rmLies(rm), v = new this.T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).transformDirection(rm.g.matrixWorld.clone().invert()), d = [v.x * a.x + v.z * a.z, v.x * b.x + v.z * b.z], key = cls + d.map((q) => Math.round(q * 20)).join();
      if (!tp.floors[key]) { const h = new Uint8Array(m.nx * m.nz), at = (x, z) => { const i = Math.floor((x + m.w / 2) / m.st), j = Math.floor((z + m.l / 2) / m.st); if (i >= 0 && j >= 0 && i < m.nx && j < m.nz) h[i + m.nx * j] = 1; }; tp.lay.tall.forEach((q) => { const far = (q.h - 7) / 100 / 1.7; for (let x = q.x0 / 100; x <= q.x1 / 100 + m.st; x += m.st) for (let z = q.z0 / 100; z <= q.z1 / 100 + m.st; z += m.st) for (let t = 0; t <= far; t += m.st * 0.8) at(Math.min(x, q.x1 / 100) + d[0] * t, Math.min(z, q.z1 / 100) + d[1] * t); }); tp.floors[key] = Object.assign({}, F0, { hide: h, view: d }); }
      return tp.floors[key]; }
    // (a pen drawn by hand: the floor inside its outline)
    const st = Math.max(0.06, Math.sqrt(p.sx * p.sz) / 180), nx = Math.max(1, Math.round(p.sx / st)), nz = Math.max(1, Math.round(p.sz / st)), b = new Uint8Array(nx * nz), L = p.pts || [], x0 = (p.bx == null ? p.x : p.bx) - p.sx / 2, z0 = (p.bz == null ? p.z : p.bz) - p.sz / 2;
    if (L.length) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * p.sx / nx, z = z0 + (j + 0.5) * p.sz / nz; let on = false; for (let a = 0, c = L.length - 1; a < L.length; c = a++) if ((L[a][1] > z) !== (L[c][1] > z) && x < (L[c][0] - L[a][0]) * (z - L[a][1]) / (L[c][1] - L[a][1]) + L[a][0]) on = !on; if (!on) b[i + nx * j] = 1; }
    return P.penFloor(p.sx, p.sz, st, b, r);
  },
  pkUp(tp, x, z) { const m = tp.map; if (!m.up) return 0; const i = Math.floor((x + m.w / 2) / m.st), j = Math.floor((z + m.l / 2) / m.st); return i < 0 || j < 0 || i >= m.nx || j >= m.nz ? 0 : m.up[i + m.nx * j] / 100; },
  // ---------- a pen is opened ----------
  gpS() { return this.ovS().gp || null; },
  gpIs(rid, code) { const g = this.gpS(); return !!(g && g.roomId === rid && g.code === code); },
  // (the floor of an open pen, and of a group one looks into: a sow that is off her feed has a mark of her own, she does not colour the pen of all)
  gpCol(rid, code) { const u = this.ui(); return this.gpIs(rid, code) || (this.pkRoom === rid && !u.vf && !u.bv && !u.ovCmp && !(this.tkLive && this.tkLive()) && pigsIn(this.gpGroupCell(rid, code)) > 4) ? this.penOcc() : undefined; },
  gpGroupCell(rid, code) { const c = ((this.IP && this.IP.cell[rid]) || {})[code]; return c && c.kind && (pigKind(c).group || pigsIn(c) > 1) ? c : null; },
  gpWord(g) { const k = pigKind(this.gpGroupCell(g.roomId, g.code)); return [k.one, k.many]; },
  // who is in the pen, in the order they were put there: an ID or none, and what is the matter with the ones that need a look
  gpPeople(rid, code) {
    const c = this.gpGroupCell(rid, code); return c ? c.who || this.gpWho(rid, code, c) : [];
  },
  gpWho(rid, code, c) {
    const no = this.pkNo || (this.pkNo = new Map()), key = (c.no || rid + ':' + (c.was || code) + ':' + c.kind) + ':';
    const k = pigKind(c), n = pigsIn(c), h = this.hs(rid + (c.was || code)), rng = PIGS_MODULE.makeRng(h), bad = c.flag ? Math.min(n, c.flag.n || 1) : 0, sow = k.cls === 'sow' || k.cls === 'gilt', own = c.whoOwn || (c.whoOwn = Array.isArray(c.who) ? c.who : []); c.who = []; const had = this.pkIds || (this.pkIds = new Set()), give = (a, h0, m, i) => { if (no.has(key + i)) return no.get(key + i); let k = h0 % m, id = String(a + k); for (let i = 0; i < 40 && had.has(id); i++) { k = (k + 7919) % m; id = String(a + k); } /* (a farm with more pigs than numbers of that kind goes on above them) */ while (had.has(id)) id = String(this.pkTop = Math.max(this.pkTop || 0, a + m) + 1); had.add(id); no.set(key + i, id); return id; };
    for (let i = 0; i < n; i++) { const id = i < bad || rng() < k.id ? (sow ? give(201000, h + i * 7919, 8999, i) : give(300000, h + i * 7919, 699999, i)) : ''; c.who.push({ i: i, id: id, st: i < bad ? (c.flag.lvl === 'urgent' ? 'urgent' : 'look') : '', why: i < bad ? c.flag.pig || c.flag.why : 'Fine', r: i < bad ? (c.flag.lvl === 'urgent' ? 0 : 1) : id ? 2 : 3 }); }
    // (the pigs that are given one by one are these; only what is not said of them is made up)
    if (own.length) own.slice(0, n).sort((a, b) => !!b.st - !!a.st).forEach((w, j) => { const m = c.who[j], st = w.st != null ? w.st : m.st, id = w.id != null ? String(w.id) : m.id; if (id) had.add(id); c.who[j] = { i: j, id: id, st: st, why: w.why || (st ? (m.st ? m.why : (c.flag && (c.flag.pig || c.flag.why)) || 'Needs a look') : 'Fine'), r: w.r != null ? w.r : st === 'urgent' ? 0 : st ? 1 : id ? 2 : 3 }; });
    return c.who;
  },
  gpMeshes(rm) { const out = []; if (rm.pg) rm.pg.traverse((o) => { if (o.isInstancedMesh && o.userData.items && o.userData.place) out.push(o); }); return out; },
  // the pen's own pigs on or off (they are drawn apart while the pen is open)
  gpHide(rm, code, off) {
    const rec = rm.penRec && rm.penRec[code]; if (!rec) return; const set = new Set(rec.adds.map((a) => a[1]));
    this.gpMeshes(rm).forEach((m) => m.userData.items.forEach((o, i) => { if (set.has(o)) m.userData.place(i, off ? Object.assign({}, o, { s: 0 }) : o); })); this.dirty = true;
  },
  // a kind is picked in the Pigs card: in the open room the pigs of the other kinds go out of sight, as the floors of their pens turn pale (the pen that is open keeps its own)
  vfOut(rid, code) { const u = this.ui(); return !!(u.vf && u.vm === 'view' && this.IP) && !this.locationMatches(this.vdCells(rid)[code], u.vf); },
  vfPigs() {
    const rm = this.pkRoom && this.rooms.find((r) => r.id === this.pkRoom), pg = rm && rm.pg, vf = this.ui().vf, key = vf ? vf.kind + vf.id : ''; if (!pg || !rm.penRec || key === (pg.userData.vf || '')) return; pg.userData.vf = key;
    const g = this.gpS() || (this.gpA && this.gpA.g), off = new Set(); Object.keys(rm.penRec).forEach((c) => { if (this.vfOut(rm.id, c) || (g && g.roomId === rm.id && g.code === c)) rm.penRec[c].adds.forEach((a) => off.add(a[1])); });
    this.gpMeshes(rm).forEach((m) => m.userData.items.forEach((o, i) => m.userData.place(i, off.has(o) ? Object.assign({}, o, { s: 0 }) : o))); this.dirty = true;
  },
  // how the view is turned while a pen is open: as the pen comes out largest beside its card, when that is clearly larger than as the room is turned. Somebody who turned the view keeps it so
  gpYaw(rm, u) {
    const g = this.gpS(), c = this.tw ? this.tw.to : this.cam, I = this.insets(u), k = [u.plan ? 'plan' : 'deep', this.W, this.H, I.l, I.r].join(), Y = g.yaws || (g.yaws = {}), now = u.plan ? 'nowP' : 'nowD', p = rm.penRec[g.code].pen.p; if (this.turnAt && this.turnAt === this.rfHere(u)) return this.turnIs(u, c) ? c.yaw : this.rmYaw(rm, u); if (Y[k] != null) return Y[k];
    rm.g.updateMatrixWorld(true); const l = [[-1, -1], [1, 1], [-1, 1], [1, -1]].map((q) => this.wpos(rm, (p.bx == null ? p.x : p.bx) + q[0] * p.sx / 2, this.Y.YF, (p.bz == null ? p.z : p.bz) + q[1] * p.sz / 2).clone());
    return (Y[k] = Y[now] = this.yawFor(rm, new this.T.Box3().setFromPoints(l), l, !!u.plan, 1.12, I, Y[now] != null ? Y[now] : this.rmYaw(rm, u), 0.86));
  },
  // everyone's place in the line: bodies level on the screen when the pen allows it, so that an ID fits on each. The ones that need a look first, then by ID.
  // In a pen with stalls everyone stays where and as she is, in her stall or loose: the ones that need a look first, then as one reads them on the screen
  gpLine(rm, code) {
    const rec = rm.penRec && rm.penRec[code], q = rec && rec.pen; if (!q) return null; const P = PIGS_MODULE, u = this.ui(), I = this.insets(Object.assign({}, u)), yaw = this.gpYaw(rm, u);
    const wide = Math.max(0.5, ((this.W || 900) - I.l - I.r) / Math.max(200, (this.H || 800) - I.t - I.b)), v = new this.T.Vector3(); rm.g.updateMatrixWorld(true);
    const look = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => { const a = q.at({ x: 0, z: 0, yaw: P.yawTo(d[0], d[1]) }); v.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw)).transformDirection(rm.g.matrixWorld); const right = v.x * Math.cos(yaw) - v.z * Math.sin(yaw), level = Math.abs(right) > 0.7; return { d: d, v: level ? (right > 0 ? 0 : 0.2) : 1.4, w: level ? 1 / wide : wide, m: level ? 1 : wide }; }).sort((a, b) => a.v - b.v);
    const all = this.gpPeople(rm.id, code).filter((p) => p.i < rec.adds.length); this.gpMat = rm.g.matrixWorld;
    // a pen with stalls: who is in one, or at the feeder, is there and stays there, as she lies or stands. The loose ones line up on the open floor, never in a stall. When they do not all fit in rows there, they stay as they are
    const here = q.held ? all.filter((p) => rec.adds[p.i][1].fix) : [], out = q.held ? all.filter((p) => !rec.adds[p.i][1].fix) : all, stay = (p) => { const a = rec.adds[p.i], o = a[1]; return { o: o, key: a[0], p: p, x: o.x, y: o.y, z: o.z, yaw: o.yaw, len: q.len * o.s, s: o.s, tone: o.tone, still: true, low: /-(belly|side)/.test(a[0]) }; };
    // (from the top of the screen to the bottom, the ones that need a look first)
    const read = (l) => { const st = q.len * 0.9; l.forEach((a) => { v.set(a.x, a.y, a.z).applyMatrix4(rm.g.matrixWorld); a.on = [a.p.st ? a.p.r - 9 : 0, Math.round((v.x * Math.sin(yaw) + v.z * Math.cos(yaw)) / st), v.x * Math.cos(yaw) - v.z * Math.sin(yaw)]; }); return l.sort((a, b) => a.on[0] - b.on[0] || a.on[1] - b.on[1] || a.on[2] - b.on[2]); };
    if (q.held && !out.length) return read(here.map(stay));
    const R = P.lineAll(P.makeRng(this.hs(rm.id + code)), q.held ? P.hold(q.G, q.held.concat(q.shut || []), q.len) : q.G, q.held ? out.length : q.n, { cls: q.cls, len: q.len, look: look.map((l) => l.d.concat([l.w, l.m * (1 + l.v * 0.2)])) });
    if (q.held ? R.tight == null || R.pigs.length < out.length : !R.pigs.length) return read(all.map(stay)); /* (tight: they stand in rows) */
    const who = out.sort((a, b) => a.r - b.r || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.i - b.i));
    // read like a page, column by column or row by row as the pigs stand: the first place is at the top left of the screen
    const flat = (x, z) => { v.set(x, 0, z).transformDirection(rm.g.matrixWorld); return [v.x * Math.cos(yaw) - v.z * Math.sin(yaw), v.x * Math.sin(yaw) + v.z * Math.cos(yaw)]; };
    const spots = R.pigs.map((s) => Object.assign(q.at(s), { y: q.up(s), k: s.k || 1 })), h = spots[0] ? [Math.abs(Math.cos(spots[0].yaw)) > 0.7 ? 1 : 0, Math.abs(Math.cos(spots[0].yaw)) > 0.7 ? 0 : 1] : [1, 0], a0 = flat(h[0], h[1]), b0 = flat(h[1], h[0]), level = Math.abs(a0[0]) > 0.7;
    // along: the way the bodies lie, counted from the left (or the top); across: from the top (or the left)
    const sa = (level ? a0[0] : a0[1]) < 0 ? -1 : 1, sb = (level ? b0[1] : b0[0]) < 0 ? -1 : 1, st = q.len * 0.8; spots.forEach((s) => { s.al = (s.x * h[0] + s.z * h[1]) * sa; s.ac = (s.x * h[1] + s.z * h[0]) * sb; });
    const e0 = Math.min(...spots.map((s) => s.al)); spots.sort((a, b) => Math.round((a.al - e0) / st) - Math.round((b.al - e0) / st) || a.ac - b.ac);
    const line = who.slice(0, spots.length).map((p, i) => { const o = rec.adds[p.i], s = spots[i]; return { o: o[1], key: o[0], p: p, x: s.x, y: s.y, z: s.z, yaw: s.yaw, len: q.len * s.k, s: s.k < 1 ? s.k : o[1].s, tone: o[1].tone, free: R.tight < 0.4 }; });
    return q.held ? read(here.map(stay).concat(line)) : line;
  },
  // the pigs of the open pen, drawn as a set of their own; they get up and go from where they were to their place in the line, and back (in a pen with stalls they stay as they are)
  gpDraw(rm, g) {
    const T = this.T, kit = this.pigKit, cls = rm.penRec[g.code].pen.cls, n = g.pigs.length, up = ['stand', 'look', 'lookB'].map((p) => cls + '-' + p), L = [...new Set(up.concat(g.pigs.filter((q) => q.still).map((q) => q.key)))], grp = new T.Group(), mk = (geo, mat, k) => { const m = new T.InstancedMesh(geo, mat, k); m.frustumCulled = false; m.raycast = () => {}; grp.add(m); return m; }, num = L.map(() => 0);
    // where there is room some turn their heads: a row of pigs that are all the same looks like a print. v: which of the shapes, j: its number among them
    g.pigs.forEach((q, i) => { const h = this.hs(g.code + i) % 7; q.v = q.still ? L.indexOf(q.key) : q.free && n <= 220 ? (h === 2 ? 1 : h === 5 ? 2 : 0) : 0; q.j = num[q.v]++; }); kit.matOn.emissiveIntensity = kit.mat.emissiveIntensity;
    g.bodies = L.map((p, k) => { if (!num[k]) return null; const m = mk(kit.geo(p, n > 220 ? 'lo' : 'hi'), kit.matOn, num[k]); m.receiveShadow = true; return m; }); g.shade = mk(kit.plane, kit.shadowMat, n); g.shade.renderOrder = 1;
    const c = new T.Color(); g.pigs.forEach((q) => { c.setRGB(q.tone, q.tone * 0.992, q.tone * 0.985); g.bodies[q.v].setColorAt(q.j, c); });
    g.grp = grp; rm.pg.add(grp); this.gpHide(rm, g.code, true);
  },
  gpPose(g, k) {
    const T = this.T, m = this.gpM || (this.gpM = { m: new T.Matrix4(), q: new T.Quaternion(), p: new T.Vector3(), s: new T.Vector3(), y: new T.Vector3(0, 1, 0) }), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, up = Math.min(1, k / 0.3);
    g.pigs.forEach((q, i) => {
      const a = q.o; let d = (q.yaw - a.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; const low = !q.still && /-(belly|side)/.test(q.key) ? 0.5 + 0.5 * up : 1;
      m.q.setFromAxisAngle(m.y, a.yaw + d * e); m.p.set(a.x + (q.x - a.x) * e, a.y + (q.y - a.y) * e, a.z + (q.z - a.z) * e); m.s.set(q.s, q.s * low, q.s); m.m.compose(m.p, m.q, m.s); g.bodies[q.v].setMatrixAt(q.j, m.m); if (i === (g.sel >= 0 ? g.sel : g.mark)) { const rm = this.rooms.find((r) => r.id === g.roomId), h = rm && rm.gpSelR; if (h) { h.position.copy(m.p); h.quaternion.copy(m.q); h.scale.copy(m.s); } }
      m.p.y += 0.012; m.s.set(q.len * 1.04, 1, q.len * (!q.low ? 0.36 : /-side/.test(q.key) ? 0.5 : 0.42)); m.m.compose(m.p, m.q, m.s); g.shade.setMatrixAt(i, m.m);
    });
    g.bodies.concat(g.shade).forEach((q) => { if (!q) return; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }); this.dirty = true;
  },
  gpGone(g) { if (this.pigKit && !(this.gpS() && this.gpS() !== g)) this.pigKit.dim.value = 0; const rm = this.rooms && this.rooms.find((r) => r.id === g.roomId); if (g.grp) { g.bodies.concat(g.shade).forEach((q) => { if (q) q.dispose(); }); if (g.grp.parent) g.grp.parent.remove(g.grp); g.grp = null; } if (rm && rm.pg) this.gpHide(rm, g.code, this.vfOut(rm.id, g.code)); if (this.gpA && this.gpA.g === g) this.gpA = null; },
  gpGo(g, back) { const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (this.gpA && this.gpA.g !== g) { const o = this.gpA; if (o.back) this.gpGone(o.g); else this.gpPose(o.g, 1); } this.gpA = { g: g, back: back, k0: this.gpA && this.gpA.g === g ? this.gpA.k : back ? 1 : 0, k: back ? 1 : 0, t: performance.now(), ms: still ? 1 : back ? 380 : 560 }; this.gpStep(); },
  gpStep() { const A = this.gpA; if (!A) return; const t = Math.min(1, (performance.now() - A.t) / A.ms); A.k = A.back ? A.k0 * (1 - t) : A.k0 + (1 - A.k0) * t; if (A.g.grp) this.gpPose(A.g, A.k); this.pigKit.dim.value = 0.42 * A.k; if (t >= 1) { this.gpA = null; if (A.back) this.gpGone(A.g); else this.gpTagKey = ''; } this.dirty = true; },
  gpOpen(rid, code) {
    const rm = this.rooms.find((r) => r.id === rid); if (!rm || !rm.pg || !rm.penRec || !rm.penRec[code] || !rm.penRec[code].pen) return false;
    if (this.gpS()) this.gpClose(true); if (this.gpA) this.gpGone(this.gpA.g);
    const O = this.ovS(), g = O.gp = { roomId: rid, code: code, sel: -1, hov: -1, lane: this.vlOn && this.vlOn() ? O.lane : null };
    // (opened over a batch: its card is there again when the pen closes, as it is with a sow)
    if (this.ovHer(O.panel)) this.ovUnder(); g.under = this.ui().bv && O.panel ? { panel: O.panel, hist: O.hist } : null; O.her = ''; O.panel = 'gp'; O.hist = [];
    g.pigs = this.gpLine(rm, code); { const on = g.pigs.map((q) => q.p); g.people = on.concat(this.gpPeople(rid, code).filter((p) => on.indexOf(p) < 0)); } /* (the ones that are drawn, then the others) */ { const c = this.gpFrame(rm, this.ui()); if (c) g.dist = c.dist; } this.gpDraw(rm, g); this.gpGo(g, false);
    // who was clicked in the crowd keeps a line round her on the way, and until another one is pointed at
    const f = this.gpFrom; g.mark = -1; if (f && performance.now() - f.t < 400) { const T = this.T, c = this.renderer.domElement.getBoundingClientRect(), rc = this.gpRay || (this.gpRay = new T.Raycaster()); rc.setFromCamera(new T.Vector2(((f.x - c.left) / c.width) * 2 - 1, -((f.y - c.top) / c.height) * 2 + 1), this.camera); g.mark = this.gpRayAt(rm, rc, g.pigs.map((q) => Object.assign({}, q.o, { len: q.len, low: /-(belly|side)/.test(q.key) })), true); if (f.sign != null) g.mark = g.pigs.findIndex((q) => q.p.i === f.sign); if (g.mark >= 0) { this.gpRingAt(rm, 'sel', g.pigs[g.mark]); this.gpPose(g, 0); } }
    const many = f && f.sign != null && g.people.filter((p) => p.st).length > 1, near = g.mark >= 0 && !many && ((f && f.sign != null) || this.ppm() * rm.penRec[code].pen.len > 120); // (a click on her sign, or so near that it means this one pig. A sign for several: the pen, with those first in line)
    this.tipHide(); this.setSel([]); this.repaintBv(); this.reframe(620); if (near) this.gpPick(g.mark); else this.ovPaint(); this.dirty = true; return true;
  },
  gpClose(quiet) {
    const O = this.ovS(), g = O.gp; if (!g) return; const rm = this.rooms.find((r) => r.id === g.roomId);
    if (rm) { this.gpRingAt(rm, 'hov', null); this.gpRingAt(rm, 'sel', null); if (g.grp && rm.pg && rm.pg.parent) this.gpGo(g, true); else this.gpGone(g); }
    O.gp = null; if (['gp', 'gppig'].indexOf(O.panel) >= 0) { O.panel = ''; O.hist = []; if (this.ui().bv) Object.assign(O, g.under); } if (this.gpTagEl) this.gpTagEl.innerHTML = ''; this.gpTagKey = '';
    if (!quiet) { this.tipHide(); this.setSel([]); this.repaintBv(); this.reframe(560); this.ovPaint(); if (g.lane) this.vlOpen(g.lane.rid, g.lane.i); /* (opened from a lane: back to it) */ }
    this.dirty = true;
  },
  // the room goes away, or its pigs are made anew: an open pen, one that still closes and every line go with them
  gpDrop(rm) {
    const O = this.ovS(), g = O.gp; if (this.gpA && this.gpA.g.roomId === rm.id) this.gpA = null; rm.gpSelR = rm.gpHovR = null; this.pkOneM = null; this.pkOneK = ''; if (this.pigKit) this.pigKit.dim.value = 0;
    if (g && g.roomId === rm.id) { O.gp = null; if (['gp', 'gppig'].indexOf(O.panel) >= 0) { O.panel = ''; O.hist = []; } if (this.gpTagEl) this.gpTagEl.innerHTML = ''; this.gpTagKey = ''; }
  },
  // the camera while a pen is open: the line-up as large as it goes
  gpFrame(rm, u) {
    const g = this.gpS(); if (!g || g.roomId !== rm.id || !g.pigs || !g.pigs.length || !rm.penRec) return null; const T = this.T, bx = new T.Box3(), pts = []; rm.g.updateMatrixWorld(true);
    g.pigs.forEach((q) => [-0.66, 0.66].forEach((s) => { const x = q.x + Math.cos(q.yaw) * q.len * s, z = q.z - Math.sin(q.yaw) * q.len * s; [0, q.len * 0.5].forEach((y) => { const w = this.wpos(rm, x, q.y + y, z).clone(); bx.expandByPoint(w); pts.push(w); }); }));
    const c = bx.getCenter(new T.Vector3()), m = Math.max(1.4, g.pigs[0].len * 1.7), fit = (b, l) => this.fitCam(b, this.gpYaw(rm, u), u.plan ? 1.5702 : 1.12, this.insets(u), l), add = (b, l, w) => { b.expandByPoint(w); l.push(w); };
    // (the whole pen, as long as its pigs come out large enough to pick with ease: one sees them come together. Else the line-up alone, as large as it goes)
    const p = rm.penRec[g.code].pen.p, b2 = bx.clone(), l2 = pts.slice(); [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach((q) => add(b2, l2, this.wpos(rm, (p.bx == null ? p.x : p.bx) + q[0] * p.sx / 2, this.Y.YF, (p.bz == null ? p.z : p.bz) + q[1] * p.sz / 2).clone()));
    const all = fit(b2, l2); if (this.gpGap(g) * (this.H || 800) / (2 * all.dist * Math.tan(this.camera.fov * Math.PI / 360)) >= 58) return all;
    [[-m, 0], [m, 0], [0, -m], [0, m]].forEach((d) => add(bx, pts, new T.Vector3(c.x + d[0], bx.min.y, c.z + d[1]))); const own = fit(bx, pts); return own.dist < all.dist ? own : fit(b2, l2); /* (in a small pen the line-up with the floor round it is no smaller than the pen) */
  },
  // which pig is under the pointer: the one whose body the line of sight meets first, or the nearest on the floor
  gpHitAt(e) {
    const g = this.gpS(); if (!g || !g.pigs || !g.pigs.length || !e || (this.gpA && this.gpA.g === g)) return null; const rm = this.rooms.find((r) => r.id === g.roomId); if (!rm || !rm.pg) return null;
    const T = this.T, c = this.renderer.domElement.getBoundingClientRect(), nd = new T.Vector2(((e.clientX - c.left) / c.width) * 2 - 1, -((e.clientY - c.top) / c.height) * 2 + 1), rc = this.gpRay || (this.gpRay = new T.Raycaster()); rc.setFromCamera(nd, this.camera);
    const k = this.gpRayAt(rm, rc, g.pigs); return k >= 0 ? { k: k, pig: g.pigs[k] } : null;
  },
  // the pig of a list ({ x, y, z, yaw, len }) that a line of sight meets
  gpRayAt(rm, rc, pigs, strict) {
    const T = this.T, inv = rm.g.matrixWorld.clone().invert(), r = rc.ray.clone().applyMatrix4(inv), A = new T.Vector3(), B = new T.Vector3(), on = new T.Vector3(), sg = new T.Vector3(); let best = -1, bt = 1e9, near = -1, nd2 = 1e9;
    pigs.forEach((q, k) => { const h = q.y + q.len * (q.low ? 0.15 : 0.3), dx = Math.cos(q.yaw) * q.len, dz = -Math.sin(q.yaw) * q.len; A.set(q.x - dx * 0.4, h, q.z - dz * 0.4); B.set(q.x + dx * 0.42, h - q.len * 0.05, q.z + dz * 0.42); const d = Math.sqrt(r.distanceSqToSegment(A, B, on, sg)); if (d < q.len * 0.13) { const t = on.distanceTo(r.origin); if (t < bt) { bt = t; best = k; } } else if (d < q.len * 0.3 && d < nd2) { nd2 = d; near = k; } });
    return best >= 0 || strict ? best : near;
  },
  // the pig that is pointed at or picked has a dark line round its body: its own shape once more, a little larger, seen from inside
  gpLineMat(which) {
    const key = which === 'sel' ? 'gpMatS' : 'gpMatH'; if (this[key]) return this[key]; const T = this.T, m = this[key] = new T.MeshBasicMaterial({ color: which === 'sel' ? '#121815' : '#4B554F', side: T.BackSide }), w = m.userData.w = { value: 0.02 };
    m.onBeforeCompile = (s) => { s.uniforms.uW = w; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * uW;').replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 q = projectionMatrix * vec4(mvPosition.xyz + vec3(0., 0., 0.12), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }'); }; return m; // (a little nearer than it is: round one that lies, its lower edge is under the floor)
  },
  gpRingAt(rm, which, pig) {
    const key = which === 'sel' ? 'gpSelR' : 'gpHovR', g = this.gpS(); let r = rm[key]; if (r) { if (r.parent) r.parent.remove(r); rm[key] = null; } this.dirty = true; if (!pig || !g || !g.bodies) return;
    r = rm[key] = this.gpLineOf(g.bodies[pig.v].geometry, which, pig); rm.pg.add(r); this.gpWide();
  },
  // a pig that lives alone and is picked has the line too
  pkOne(u) {
    const rm = this.pkRoom ? this.rooms.find((r) => r.id === this.pkRoom) : null, c = rm && rm.pg && (u.psel || []).length === 1 && !this.gpS() ? u.psel[0] : '', rec = c && rm.penRec && rm.penRec[c], a = rec && !rec.pen && rec.adds[0] && !/side/.test(rec.adds[0][0]) && rec.adds[0], key = a ? rm.id + c + this.dv : ''; if (key === (this.pkOneK || '')) return; this.pkOneK = key;
    if (this.pkOneM) { if (this.pkOneM.parent) this.pkOneM.parent.remove(this.pkOneM); this.pkOneM = null; } this.dirty = true; if (!a) return; const o = a[1]; this.pkOneM = this.gpLineOf(this.pigKit.geo(a[0], 'hi'), 'sel', o); rm.pg.add(this.pkOneM); this.gpWide();
  },
  gpLineOf(b, which, o) { const T = this.T; let geo = b.userData.line; if (!geo) { geo = b.userData.line = new T.BufferGeometry(); ['position', 'normal'].forEach((n) => geo.setAttribute(n, b.attributes[n])); geo.setIndex(b.index); geo.setDrawRange(0, b.userData.body); } const r = new T.Mesh(geo, this.gpLineMat(which)); r.raycast = () => {}; r.frustumCulled = false; r.position.set(o.x, o.y, o.z); r.rotation.set(0, o.yaw, 0); r.scale.setScalar(o.s); return r; },
  // the line is as wide on the screen near and far
  gpWide() { const k = 1 / Math.max(20, this.ppm()); if (this.gpMatS) this.gpMatS.userData.w.value = 3.2 * k; if (this.gpMatH) this.gpMatH.userData.w.value = 2 * k; },
  gpHov(ph) { const g = this.gpS(); if (!g || (this.gpA && this.gpA.g === g)) return; const rm = this.rooms.find((r) => r.id === g.roomId); if (!rm) return; const k = ph ? ph.k : -1; if (k === g.hov) return; g.hov = k; this.gpRingAt(rm, 'hov', ph && k !== (g.sel >= 0 ? g.sel : g.mark) ? ph.pig : null); this.gpTagKey = ''; },
  gpPick(k) { const g = this.gpS(), O = this.ovS(), rm = g && this.rooms.find((r) => r.id === g.roomId); if (!rm || !g.pigs[k]) return; g.sel = k; O.panel = 'gppig'; this.gpRingAt(rm, 'sel', g.pigs[k]); this.gpRingAt(rm, 'hov', null); this.tipHide(); this.gpTagKey = ''; this.ovPaint(); },
  gpClick(e, hit) {
    { const rm = hit && hit.rm, s = rm && !this.gpS() && this.vwFlagAt(e, rm) ? this.vwSign : null; this.gpFrom = { x: e.clientX, y: e.clientY, t: performance.now(), sign: s }; } const g = this.gpS(); if (!g) return false; const ph = this.gpHitAt(e); if (ph) { if (this.gpFar(g) && !ph.pig.p.st) this.gpNear(g, ph.pig); else this.gpPick(ph.k); return true; }
    if (hit && hit.pen && hit.rm && hit.rm.id === g.roomId && hit.pen.code === g.code) { if (g.sel >= 0) this.gpAct('gpback'); return true; }
    this.gpClose(); return !(hit && hit.pen);
  },
  // pigs that stand nearer to each other on the screen than a finger or a hand on a mouse can tell apart (24 px): the click comes closer, to where it was
  gpGap(g) { if (g.gap == null) { let m = 9; const l = g.pigs; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && j < i + 60; j++) m = Math.min(m, Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z)); g.gap = m; } return g.gap; },
  gpFar(g, dist) { return this.gpGap(g) * this.ppm() * (dist ? this.cam.dist / dist : 1) < 22; },
  gpNear(g, q) { const rm = this.rooms.find((r) => r.id === g.roomId), w = this.wpos(rm, q.x, q.y, q.z).clone(), k = this.ppm() * this.gpGap(g) / 40; this.tweenTo(Object.assign({}, this.cam, { tx: w.x, tz: w.z, dist: this.cam.dist * Math.max(0.15, Math.min(1, k)) }), 480); this.gpTagKey = ''; },
  gpPicked(u) {
    const O = this.ovS(), ps = u.psel || []; if (O.gp) { if (!ps.length) return true; this.gpClose(true); }
    if (ps.length !== 1 || O.picking || O.selecting || u.sm || u.view !== 'room' || (this.tkLive && this.tkLive())) return false;
    return this.gpGroupCell(u.roomId, ps[0]) ? this.gpOpen(u.roomId, ps[0]) : false;
  },
  gpAct(k) {
    const O = this.ovS(), g = O.gp; if (!g) return false;
    if (k === 'back' || k === 'close' || k === 'esc') { const now = performance.now(); if (now - (this.gpEscT || 0) < 80) return true; this.gpEscT = now; if (k === 'esc') k = 'back'; }
    if ((k === 'back' || k === 'close') && ['gp', 'gppig'].indexOf(O.panel) < 0) { if (!O.panel) { this.gpClose(); return true; } this.ovSet({ panel: g.sel >= 0 ? 'gppig' : 'gp', hist: [], pop: '' }); return true; } // (another panel lies over the pen: it goes, the pen stays)
    if (k === 'gpx') { g.lane = null; this.gpClose(); if (this.ui().bv) this.ovAct('close'); return true; }
    if (k === 'gpneed') { this.gpPick(0); return true; }
    if (k === 'gpnext' || k === 'gpprev') { const n = g.pigs.length; this.gpPick((g.sel < 0 ? (k === 'gpnext' ? 0 : n - 1) : (g.sel + (k === 'gpnext' ? 1 : n - 1)) % n)); return true; }
    if (k === 'gpback') { const rm = this.rooms.find((r) => r.id === g.roomId); g.sel = -1; O.panel = 'gp'; if (rm) this.gpRingAt(rm, 'sel', null); g.mark = -1; this.gpTagKey = ''; this.ovPaint(); return true; }
    if (k === 'back' || k === 'close') { if (O.panel === 'gppig') return this.gpAct('gpback'); this.gpClose(); return true; }
    return false;
  },
  // from the picked pig to the nearest one that way on the screen
  gpToward(d) {
    const g = this.gpS(), rm = g && this.rooms.find((r) => r.id === g.roomId), n = g ? g.pigs.length : 0; if (!rm) return; if (g.sel < 0 || n < 2) { this.gpPick(g.mark >= 0 ? g.mark : 0); return; }
    // (the same arrow again and again comes to every one: who was there on this walk is left out until all of them were)
    const w = g.went && g.went.d === d.join() && g.went.at === g.sel ? g.went : (g.went = { d: d.join(), s: new Set() }); if (w.s.size >= n - 1) w.s.clear(); w.s.add(g.sel);
    const T = this.T, v = new T.Vector3(), at = (q) => { v.set(q.x, q.y, q.z).applyMatrix4(rm.g.matrixWorld).project(this.camera); return [v.x * this.W, -v.y * this.H]; }, a = at(g.pigs[g.sel]); let best = -1, bd = 1e9;
    g.pigs.forEach((q, k) => { if (w.s.has(k)) return; const b = at(q), x = b[0] - a[0], y = b[1] - a[1], on = x * d[0] + y * d[1], off = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (on < 6 || off > on * 1.7) return; const m = on + off * 1.6; if (m < bd) { bd = m; best = k; } });
    if (best < 0) { best = g.sel; do best = (best + (d[0] + d[1] > 0 ? 1 : n - 1)) % n; while (w.s.has(best)); }
    this.gpPick(best); w.at = best;
  },
  // type an ID, or its last digits: the pig that has it is picked as soon as there is only one
  // (one that is not drawn, in a pen that holds fewer than live there, takes the place of one that is fine)
  gpFind(t) { const g = this.gpS(), q = String(t || '').replace(/\D/g, ''); if (!g || q.length < 3) return 0; const hit = g.people.map((p, k) => [p.id, k]).filter((x) => x[0] && (x[0].endsWith(q) || x[0].startsWith(q) || x[0].slice(-4).startsWith(q))); if (hit.length === 1) this.gpPickNo(hit[0][1]); return hit.length; },
  // (one of a very full pen that is not drawn takes the place of a fine one that is)
  gpPickNo(k) { const g = this.gpS(), n = g.pigs.length; if (k < 0 || !n) return; if (k >= n) { const p = g.people[k]; let j = n - 1; while (j > 0 && g.people[j].st) j--; g.people[k] = g.people[j]; g.people[j] = g.pigs[j].p = p; k = j; } this.gpPick(k); },
  gpPickId(id) { this.gpPickNo(this.gpS().people.findIndex((p) => p.id === id)); },
  // the find field, and the arrow keys from pig to pig
  gpKeys(body) {
    if (this.renderer && !this.tipWh) { this.tipWh = true; this.renderer.domElement.addEventListener('wheel', () => this.tipHide(), { passive: true }); }
    body.addEventListener('input', (e) => { if (!(e.target && e.target.getAttribute && e.target.getAttribute('data-gpfind'))) return; const v = e.target.value, n = this.gpFind(v), m = body.querySelector('[data-gpfound]'); if (m) { m.textContent = v.replace(/\D/g, '').length < 3 || n === 1 ? '' : n ? n + ' have it' : 'Nothing found'; m.style.paddingTop = m.textContent ? '6px' : 0; } });
    if (this.gpKeyOn) return; this.gpKeyOn = (e) => { const g = this.alive === false ? null : this.ovOn() && this.gpS(), t = e.target; if (!g || ['gp', 'gppig'].indexOf(this.ovS().panel) < 0 || (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) || e.metaKey || e.ctrlKey || e.altKey) return; const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (d) { e.preventDefault(); this.gpToward(d); } }; window.addEventListener('keydown', this.gpKeyOn);
  },
  // the IDs on the backs. All of them when nearly all have room; else those that need a look, the one pointed at and the one picked
  gpTags() {
    const g = this.gpS(); if (!this.labelsEl) return; if (!this.gpTagEl || !this.gpTagEl.isConnected) { const el = this.gpTagEl = document.createElement('div'); el.style.cssText = 'position:absolute; left:0; top:0; width:0; height:0; z-index:6; pointer-events:none;'; this.labelsEl.appendChild(el); }
    const el = this.gpTagEl; if (!g || !g.pigs || !g.pigs.length || (this.gpA && this.gpA.g === g && this.gpA.k < 0.85)) { if (el.childNodes.length) { el.innerHTML = ''; this.gpTagKey = ''; } return; }
    this.gpWide(); const rm = this.rooms.find((r) => r.id === g.roomId), cv = this.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!rm) return; const E = this.camera.matrixWorld.elements, key = [g.code, g.sel, g.hov, W, H].join() + Array.prototype.map.call(E, (x) => Math.round(x * 500)).join(); if (key === this.gpTagKey) return; this.gpTagKey = key;
    const T = this.T, v = this.gpV || (this.gpV = new T.Vector3()), at = (x, y, z) => { v.set(x, y, z).applyMatrix4(rm.g.matrixWorld).project(this.camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; }, put = [], out = [];
    const fits = (a, w) => { const r = [a[0] - w / 2 - 2, a[1] - 10, a[0] + w / 2 + 2, a[1] + 10]; if (put.some((b) => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1])) return false; put.push(r); return true; };
    // the whole ID when there is room for it, else its last four digits; staggered only when they cannot stand side by side. The same for all, so that nothing moves when one is picked
    const cur = g.sel >= 0 ? g.sel : g.mark, some = g.pigs.filter((q) => q.p.id).length, bare = some > g.pigs.length / 2 && g.pigs.length <= 24 /* (a few without an ID among many with one: say so, or a tag seems to be missing) */, L = g.pigs.map((q, k) => ({ q: q, k: k, id: q.p.id || (bare ? 'No ID' : ''), no: !q.p.id, st: q.p.st })).filter((t) => t.id || t.st), wide = (t, n) => ((t.id ? (t.no ? 5 : Math.min(n, t.id.length)) : 0) + (t.st ? 1 : 0)) * 6.7 + 10;
    const p0 = g.pigs[0], e0 = at(p0.x, p0.y, p0.z), e1 = at(p0.x + Math.cos(p0.yaw) * p0.len, p0.y, p0.z - Math.sin(p0.yaw) * p0.len), px = Math.hypot(e0[0] - e1[0], e0[1] - e1[1]), on = (q, d) => at(q.x + Math.cos(q.yaw) * d * q.len, q.y + q.len * (q.low ? 0.15 : 0.3), q.z - Math.sin(q.yaw) * d * q.len) /* (the middle of her body: at the height of her back a tag drifts up, off a pig that stands aslant on the screen) */;
    const lay = (l, n, off) => { put.length = 0; const r = []; for (const t of l) { const a = on(t.q, off(t.k)); if (!fits(a, wide(t, n))) return null; r.push([t, a, n]); } return r; };
    // (in a pen with stalls they lie as they like: each tag where on her back there is room for it, first the ones that need a look, then the ones with least room. A few that find none are left out: they are there when pointed at)
    const each = (n) => { let best = null, top = -1, L2 = L; for (let q = 0; q < 8; q++) { L2 = L2.slice().sort((a, b) => !!b.st - !!a.st); put.length = 0; const r = [], out = []; L2.forEach((t) => { const d = [-0.12, 0.12, -0.34, 0.32, -0.02].concat(t.st ? [0.5, -0.5, 0.7, -0.7] : []).find((d) => fits(on(t.q, d), wide(t, n))); if (d == null) out.push(t); else r.push([t, on(t.q, d), n]); }); const w = r.reduce((a, t) => a + (t[0].st ? 1000 : 1), 0); if (w > top) { top = w; best = r; } if (!out.length) break; L2 = out.concat(L2.filter((t) => out.indexOf(t) < 0)); } return best; };
    let r = null; if (g.pigs.some((q) => q.still)) { const len = p0.len * this.ppm(); if (len > 150) r = each(9); if ((!r || r.length < L.length) && len > 56) r = each(4); if (r && r.length < L.length * 0.8) r = null; if (r) L.forEach((t) => { if ((t.k === cur || t.k === g.hov || t.st) && !r.some((q) => q[0] === t)) r.push([t, on(t.q, -0.12), 4]); }); } else if (px > 36) for (const o of [[9, () => -0.12, 0.72], [4, () => -0.12, 0.86], [4, (k) => (k % 2 ? 0.02 : -0.3), 0.92], [4, (k) => (k % 2 ? 0.14 : -0.36), 0.92], [4, (k) => [-0.38, -0.08, 0.22][k % 3], 0.92]]) { if (o[0] * 6.7 + 11 > px * o[2] && L.length > 6) continue; r = lay(L, o[0], o[1]); if (r) break; }
    // (no room for all: the ones that need a look, the one pointed at and the one picked)
    if (!r) { const F = L.filter((t) => t.st || t.k === cur || t.k === g.hov).sort((a, b) => (b.k === cur) - (a.k === cur)); let few = 1e9; for (const n of [9, 4]) { const l = []; let miss = 0; put.length = 0; F.forEach((t) => { const pin = px < wide(t, 9) * 1.5, ds = pin ? [].concat(...[17, 37, 57].map((h) => [0, 0.3, -0.3].map((d) => [d, h]))) : [0, 0.3, -0.3, 0.6, -0.6].map((d) => [d, 0]), p = (c) => { const a = on(t.q, c[0]); a[1] -= c[1]; return a; }; let c = ds.find((c) => fits(p(c), wide(t, n))); if (!c) { miss++; c = ds[0]; } l.push([t, p(c), n, c[1]]); }); if (miss < few) { few = miss; r = l; } if (!miss) break; } } // (small on the screen: over her back on a pin, as the signs in the room)
    r.forEach(([t, a, n, pin]) => { const on = t.k === cur, w = wide(t, n); out.push('<span style="position:absolute; left:0; top:0; ' + (on ? 'z-index:1; ' : '') + 'transform:translate(' + Math.round(a[0] - w / 2) + 'px,' + Math.round(a[1] - 9) + 'px); height:18px; padding:0 5px; border-radius:5px; box-sizing:border-box; white-space:nowrap; font:600 11px/18px \'Geist Mono\', ui-monospace, monospace; background:' + (on && !t.st ? '#121815' : t.st === 'urgent' ? '#B3261E' : t.st ? '#9a6a00' : '#fff') + '; color:' + (on || t.st ? '#fff' : t.no ? '#626C66' : '#121815') + '; box-shadow:' + (on && t.st ? '0 0 0 2px #fff, 0 0 0 4px #121815' : '0 1px 3px rgba(17,21,17,.18)') + ';">' + (t.st ? '!' : '') + OVH.esc(t.no ? t.id : (t.id || '').slice(-n)) + (pin ? '<i style="position:absolute; left:50%; top:18px; width:2px; height:' + (pin - 8) + 'px; margin-left:-1px; background:' + (t.st === 'urgent' ? '#B3261E' : t.st ? '#9a6a00' : '#121815') + '"></i>' : '') + '</span>'); });
    el.innerHTML = out.join('');
  },
  gpDot(st) { return st ? '<span style="display:inline-block; flex:none; width:8px; height:8px; border-radius:99px; background:' + (st === 'urgent' ? '#B3261E' : '#e8b33c') + '; margin-right:6px;"></span>' : ''; },
  gpTipHtml(ph) { const p = ph.pig.p, K = OVH.K, w = this.gpWord(this.gpS())[0]; return '<div style="font-size:12px; color:' + K.muted + '">' + (p.id ? "<span style=\"font-family: 'Geist Mono', ui-monospace, monospace\">" + OVH.esc(p.id) + '</span>' : 'No ID · ' + w) + '</div><div style="font-weight:600; display:flex; align-items:center">' + this.gpDot(p.st) + OVH.esc(p.why) + '</div>'; },
  // hover on a pen with a group: the pen and its count, then one line on how its pigs are
  gpPenTip(rid, code) {
    const K = OVH.K, ppl = this.gpPeople(rid, code), need = ppl.filter((p) => p.st).length, urgent = ppl.some((p) => p.st === 'urgent'), k = pigKind(this.gpGroupCell(rid, code));
    return '<div style="display:flex; align-items:baseline; justify-content:space-between; gap:14px;"><span style="font-size:13px; font-weight:600; font-family:\'Geist Mono\', ui-monospace, monospace;">' + OVH.esc(code) + '</span><span style="font-size:12px; color:' + K.muted + ';">' + ppl.length + ' ' + (ppl.length === 1 ? k.one : k.many) + '</span></div>' +
      '<div style="display:flex; align-items:center; font-size:13px; font-weight:' + (need ? 600 : 500) + '; margin-top:2px;">' + this.gpDot(need ? (urgent ? 'urgent' : 'look') : '') + (need ? need + ' need' + (need === 1 ? 's' : '') + ' a look<span style="font-weight:400; color:' + K.muted + '">&nbsp;· ' + OVH.esc((ppl.find((p) => p.st) || {}).why || '') + '</span>' : 'All fine') + '</div>';
  },
  // ----- the panels: the pen (no list: the pigs stand there), and one pig -----
  gpAbout(g) {
    const c = this.gpGroupCell(g.roomId, g.code) || {}, k = pigKind(c).cls, b = c.batch != null ? 'Batch ' + c.batch : '';
    const A = { sow: { pen: [['In pig', 'day 78'], ['Average weight', '215 kg'], ['Feed', '2.6 kg / day'], ['In since', 'Mon 24 Aug']], age: 'Parity 3', w: 215 }, gilt: { pen: [['Age', '7 months'], ['Average weight', '128 kg'], ['Feed', 'Gilt developer'], ['In since', 'Mon 19 Oct']], age: '7 months', w: 128 }, boar: { pen: [['Age', '2 years'], ['Average weight', '290 kg'], ['Feed', '3 kg / day'], ['In since', 'Mon 1 Jun']], age: '2 years', w: 290 },
      finisher: { pen: [['Age', '138 days'], ['Average weight', '86 kg'], ['Feed', 'Finisher 1'], ['In since', 'Tue 25 Aug']], age: '138 days', w: 86 }, grower: { pen: [['Age', '95 days'], ['Average weight', '46 kg'], ['Feed', 'Grower 1'], ['In since', 'Tue 6 Oct']], age: '95 days', w: 46 }, weaner: { pen: [['Age', '38 days'], ['Average weight', '11.2 kg'], ['Feed', 'Nursery 2'], ['In since', 'Mon 26 Oct']], age: '38 days', w: 11.2 } }[k] || { pen: [], age: '', w: 0, b: b };
    // (since when: the day its batch came in, as the page of the batch says; the age and the weight of weaners follow from that day)
    const D = c.batch != null && (k === 'gilt' || k === 'weaner') ? this.batchData()[String(c.batch)] : null, in0 = D && (D.sched || []).find((x) => x.st === 'done' && /^(Arrive|Wean)/.test(x.t)); if (!in0) return A;
    const n = PIG_DAY.ago(in0.d), kg = Math.round(6.4 * (1 + n * 0.085) * 10) / 10, own = k === 'weaner' ? { Age: 26 + n + ' days', 'Average weight': kg + ' kg' } : {}; own['In since'] = in0.d;
    return { pen: A.pen.map((x) => [x[0], own[x[0]] || x[1]]), age: own.Age || A.age, w: k === 'weaner' ? kg : A.w };
  },
  gpFacts(rows) { const K = OVH.K; return '<div style="display: grid; grid-template-columns: 1fr 1fr; row-gap: 10px; column-gap: 12px;">' + rows.map((r) => '<div><div style="font-size: 12px; color: ' + K.muted + ';">' + r[0] + '</div><div style="font-size: 14px; font-weight: 600;">' + OVH.esc(r[1]) + '</div></div>').join('') + '</div>'; },
  gpCardHtml() {
    const H = OVH, K = H.K, g = this.gpS(); if (!g) return ''; const D = this.ovPenData(g.roomId, g.code), ppl = g.people || [], wd = this.gpWord(g), need = ppl.filter((p) => p.st), ids = ppl.filter((p) => p.id).length, urgent = need.some((p) => p.st === 'urgent');
    const row = (a, b) => '<div style="display: flex; align-items: center; gap: 8px; padding: 5px 0;"><span style="flex: 1; font-size: 13px;">' + a + '</span><span style="font-size: 13px; font-weight: 600;">' + b + '</span></div>';
    return '<div style="display: flex; align-items: flex-start; gap: 8px; margin-bottom: 12px;"><span style="flex: 1; display: flex; flex-direction: column;"><span style="font-size: 18px; font-weight: 600; letter-spacing: -.01em;">Pen ' + H.esc(g.code) + '</span><span style="font-size: 12.5px; color: ' + K.muted + ';">' + H.esc(D.meta) + '</span></span><button type="button"' + H.A('gpx') + ' aria-label="Close the pen" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: -10px -10px 0 0; border: 0; background: transparent; color: ' + K.muted + '; cursor: pointer;">' + H.icon('m18 6-12 12M6 6l12 12', 16) + '</button></div>' +
      this.tkBox('<div style="display: flex; align-items: baseline; gap: 6px;"><span style="font-size: 22px; line-height: 26px; font-weight: 600;">' + ppl.length + '</span><span style="font-size: 13px; color: ' + K.muted + ';">' + (ppl.length === 1 ? wd[0] : wd[1]) + '</span>' + (g.pigs.length < ppl.length ? '<span style="flex: 1; text-align: right; font-size: 13px; color: ' + K.muted + ';">' + g.pigs.length + ' of ' + ppl.length + ' shown</span>' : '') + '</div>' + (need.length ? '<button type="button"' + H.A('gpneed') + ' style="width: 100%; display: flex; align-items: center; height: 44px; margin-top: 8px; padding: 0; border: 0; border-top: 1px solid #EEF0EA; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600; color: ' + K.ink + '; cursor: pointer; text-align: left;">' + this.gpDot(urgent ? 'urgent' : 'look') + '<span style="flex: 1;">' + need.length + (need.length === 1 ? ' needs' : ' need') + ' a look<span style="font-weight: 400; color: ' + K.muted + ';"> · ' + H.esc(need[0].why) + '</span></span>' + H.icon(H.I.chev, 15) + '</button>' : '') + (ids && ids < ppl.length ? '<div style="border-top: 1px solid #EEF0EA; padding-top: 4px; margin-top: ' + (need.length ? 0 : 8) + 'px;">' + (ppl.length - ids < ids ? row('Without an ID', ppl.length - ids) : row('With an ID', ids)) + '</div>' : '')) +
      (ids > 12 ? '<label style="display: flex; align-items: center; gap: 8px; height: 44px; margin-top: 12px; padding: 0 12px; border-radius: 12px; background: #fff; border: 1px solid ' + K.line + ';">' + '<span style="display: inline-flex; color: ' + K.muted + ';">' + H.icon('M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14Zm5 12 4 4', 16) + '</span><input data-gpfind="1" inputmode="numeric" autocomplete="off" aria-label="Find an ID in this pen" placeholder="Last digits of an ID" style="flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 14px; color: ' + K.ink + ';"></label><div data-gpfound="1" role="status" style="margin: 0 4px; font-size: 13px; line-height: 18px; color: ' + K.muted + ';"></div>' : '') +
      '<div style="height: 12px;"></div>' + this.tkBox(this.gpFacts(this.gpAbout(g).pen)) + '<div style="font-size: 12.5px; color: ' + K.muted + '; margin: 12px 2px 0;">' + (this.gpFar(g, g.dist) ? 'Click a spot to come closer, then a pig to open it.' : 'Click a pig to open it.') + '</div>';
  },
  gpPigHtml() {
    const H = OVH, K = H.K, g = this.gpS(); if (!g || g.sel < 0 || !g.pigs[g.sel]) return this.gpCardHtml();
    const p = g.pigs[g.sel].p, D = this.ovPenData(g.roomId, g.code), wd = this.gpWord(g), W = wd[0].charAt(0).toUpperCase() + wd[0].slice(1), r = this.roomById(g.roomId), A = this.gpAbout(g), sow = wd[0] === 'sow' || wd[0] === 'gilt', kg = (v) => (v < 20 ? v.toFixed(1) : Math.round(v)) + ' kg', w = A.w * (p.st ? 0.93 : 0.94 + (this.hs(p.id || String(p.i)) % 131) / 1000);
    const chip = (t, bg, ink) => '<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 7px; background: ' + bg + '; color: ' + ink + '; font-size: 12.5px; font-weight: 500; white-space: nowrap;">' + H.esc(t) + '</span>', sq = (a, l, d) => '<button type="button"' + H.A(a) + ' aria-label="' + l + '" title="' + l + '" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: -2px; border: 2px solid transparent; box-sizing: border-box; background-clip: padding-box; border-radius: 12px; background-color: #FFFFFF; box-shadow: inset 0 0 0 1px ' + K.line + '; color: ' + K.ink + '; cursor: pointer; padding: 0;">' + H.icon(d, 16) + '</button>'; // (44 px to touch, 40 of them drawn)
    const task = (a, b, c, top) => '<div style="display: flex; align-items: center; gap: 8px; padding: ' + (top ? '8px 0 2px' : '0 0 8px') + '; border-top: ' + (top ? '1px solid #EEF0EA' : '0') + ';"><span style="flex: 1; display: flex; flex-direction: column;"><span style="font-size: 13.5px;">' + H.esc(a) + '</span><span style="font-size: 12px; color: ' + K.muted + ';">' + H.esc(b) + '</span></span>' + c + '</div>';
    const head = '<div style="display: flex; align-items: center; gap: 6px; margin-bottom: 12px;"><button type="button"' + H.A('gpback') + ' style="display: inline-flex; align-items: center; gap: 4px; height: 44px; margin: -2px; padding: 0 12px 0 8px; border: 2px solid transparent; box-sizing: border-box; background-clip: padding-box; border-radius: 12px; background-color: #FFFFFF; box-shadow: inset 0 0 0 1px ' + K.line + '; font-family: inherit; font-size: 13px; font-weight: 500; cursor: pointer;">' + H.icon(H.I.back, 14) + 'Pen ' + H.esc(g.code) + '</button><span style="flex: 1; text-align: right; font-size: 12.5px; color: ' + K.muted + ';">' + (g.sel + 1) + ' of ' + g.pigs.length + '</span>' + sq('gpprev', 'The pig before', H.I.back) + sq('gpnext', 'The next pig', H.I.chev) + '</div>' +
      '<div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;"><span style="display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: ' + K.press + ';">' + H.icon(H.I.pig, 18) + '</span><span style="flex: 1; display: flex; flex-direction: column;"><span style="font-size: 16px; font-weight: 600;' + (p.id ? " font-family: 'Geist Mono', ui-monospace, monospace;" : '') + '">' + (p.id ? H.esc(p.id) : W + ' without an ID') + '</span><span style="font-size: 12.5px; color: ' + K.muted + ';">' + W + ' · Pen ' + H.esc(g.code) + ' · ' + H.esc(r ? r.name : '') + '</span></span></div>' +
      '<div style="display: flex; gap: 6px; margin-bottom: 12px;">' + (p.st === 'urgent' ? chip(p.why, '#f9d7d3', '#7a1712') : p.st ? chip(p.why, '#fede82', '#5c3f00') : chip('Fine', '#F1F2EE', K.ink)) + '</div>';
    if (!p.id) return head + this.tkBox(this.gpFacts([].concat(D.batch ? [['Batch', D.batch]] : [], [['Age', A.age], ['Pen average', kg(A.w)], ['Last seen', 'Today 07:40']])));
    const due = p.st === 'urgent' ? task('Treatment', 'Dose 2 of 3 · today', chip('Due', '#c1ddfd', '#1f4470')) : p.st ? task('Look at it again', p.why + ' · today', chip('Due', '#c1ddfd', '#1f4470')) : '', next = sow ? task(wd[0] === 'gilt' ? 'Heat check' : 'Vaccination', wd[0] === 'gilt' ? 'With the pen · daily' : 'With the pen · day 100', chip('Planned', '#F1F2EE', K.ink), !!due) : task('Weighing', 'With the pen', chip('Planned', '#F1F2EE', K.ink), !!due);
    return head + this.tkBox(due + next) + '<div style="height: 12px;"></div>' + this.tkBox(this.gpFacts([].concat(D.batch ? [['Batch', D.batch]] : [], [[sow && wd[0] === 'sow' ? 'Parity' : 'Age', wd[0] === 'sow' ? String(1 + this.hs(p.id) % 6) : A.age], ['Weight', kg(w)], sow ? ['Backfat', 12 + this.hs(p.id) % 6 + ' mm'] : ['Sex', this.hs(p.id) % 2 ? 'Gilt' : 'Barrow']])));
  }
});
