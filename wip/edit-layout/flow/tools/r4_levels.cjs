const fs = require('fs'), f = process.argv[2] + '/flow.ui.js';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b, all) => { if (s.indexOf(a) < 0) throw new Error('missing: ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); };
// --- adding pens: no pop-up; the lane opens with the new group's number ready to type ---
rep(`    const n0 = joinAt ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10));`,
`    const lastT = L.runs.length ? L.runs[L.runs.length - 1].type : null, grows = !joinAt && !L.cont && lastT === tid;
    const n0 = joinAt || grows ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10));`);
rep(`    this.FL.sel = null; this.FL.add = false;
    this.FL.count = { lane: info.lane, run: info.run, n: n0, base: Math.max(0, (info.n || n0) - n0), fit: fit, raw: raw, key: key, label: label, h0: h0, txt: null, side: null };
    this.FL.focusReq = 'n';
    this.flBump();`,
`    const F = this.FL; F.add = false; F.pick = null; F.count = null; F.moveOn = false;
    F.sel = { lane: info.lane, run: info.run }; F.zoom = true; F.selN++;
    F.fresh = { lane: info.lane, run: info.run, max: Math.max(0, (info.n || n0) - n0) + raw };
    F.focusReq = 'rn:' + info.run;
    this.flBump();`);
// a new lane opens with its pen types ready
rep(`    this.FL.add = false; this.FL.choice = null;
    this.FL.noteLane = res.info && res.info.lane;
    this.FL.sel = null; this.FL.zoom = false;`,
`    this.FL.add = false; this.FL.choice = null;
    const nl = res.info && res.info.lane;
    this.FL.noteLane = nl;
    if (nl != null) { this.FL.sel = { lane: nl, run: null }; this.FL.zoom = true; this.FL.pick = { lane: nl, at: null }; } else { this.FL.sel = null; this.FL.zoom = false; }`);
// deleting a group keeps the lane open
rep(`    const r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), n = L.runs[run] ? L.runs[run].n : 0, nm = g.lanes[lane].name;
    this.FL.sel = null; this.FL.zoom = false;`,
`    const r = this.flRoom(), g = this.flGeom(), L = this.flLane(g, lane), n = L.runs[run] ? L.runs[run].n : 0, nm = g.lanes[lane].name;
    this.FL.sel = { lane: lane, run: null }; this.FL.fresh = null;`);
// --- selection: a lane is a level; a group opens inside it ---
rep(`    F.sel = sel; F.selN++; F.count = null; F.choice = null; F.add = false; F.ren = false; F.gapEdit = null; F.rnTxt = null; F.noteLane = null;
    F.zoom = !!(sel && sel.run != null);`,
`    if (!sel || !F.sel || sel.lane !== F.sel.lane) F.moveOn = false;
    F.sel = sel; F.selN++; F.count = null; F.choice = null; F.add = false; F.ren = false; F.gapEdit = null; F.rnTxt = null; F.noteLane = null; F.pick = null; F.fresh = null;
    F.zoom = !!sel;`);
// --- the camera on a lane: the whole lane, never closer than 9 x 7 m (models keep their size in the room) ---
const fa = s.indexOf('  flFrame(u) {'), fb = s.indexOf('  flUp() {');
s = s.slice(0, fa) + `  flFrame(u) {
    const sel = this.FL.sel, rm = this.flRm(), g = this.flGeom(); if (!sel || !rm || !g) return null;
    const L = this.flLane(g, sel.lane); if (!L || !L.ln) return null;
    let v0 = L.s, v1 = Math.max(L.end, L.s + 300); if (L.cont) v1 = Math.max(v1, L.cont.v0 + 300); if (L.ln.empty) v1 = Math.max(v1, this.flLimit(g, sel.lane));
    const vm = (v0 + v1) / 2, hv = Math.max((v1 - v0) / 2 + 160, 450), hu = Math.max((L.u1 - L.u0) / 2 + 220, 350);
    const T = this.T, box = new T.Box3(), pts = [];
    [[L.um - hu, vm - hv], [L.um + hu, vm - hv], [L.um - hu, vm + hv], [L.um + hu, vm + hv]].forEach((q) => { const p = this.flPt(rm, q[0], q[1], 0); pts.push(p); box.expandByPoint(p); const t = p.clone(); t.y += 1.2; pts.push(t); box.expandByPoint(t); });
    const th = (rm.r.rot || 0) * Math.PI / 180, TOP = 1.5702;
    return this.fitCam(box, (u.plan ? Math.PI / 2 : 1.22) + th, u.plan ? TOP : 0.9, { l: 28, t: 96, b: 96, r: 384 }, pts);
  },
` + s.slice(fb);
rep(`    if (F.np) { F.np = null; this.flBump(); return true; }
    if (F.count) { this.flCountClose(false); return true; }`,
`    if (F.np) { F.np = null; this.flNpBack(); this.flBump(); return true; }
    if (F.pick) { F.pick = null; this.flBump(); return true; }
    if (F.moveOn) { F.moveOn = false; this.flBump(); return true; }
    if (F.count) { this.flCountClose(false); return true; }`);
// a pen in the model: at room level it opens its lane; inside the lane it opens its group (never a page of its own)
rep(`    if (hit && hit.pen && hit.pen.lane != null && hit.pen.shape == null) { this.flSelect({ lane: hit.pen.lane, run: hit.pen.run, jr: hit.pen.jr }); return true; }`,
`    if (hit && hit.pen && hit.pen.lane != null && hit.pen.shape == null) { const p = hit.pen; if (F.sel && F.sel.lane === p.lane) { F.sel = { lane: p.lane, run: p.run }; F.pick = null; F.fresh = null; this.flBump(); } else this.flSelect({ lane: p.lane, run: null }); return true; }`);
// --- numbers per group: rn:<group> ---
rep(`      if (k === 'rn') F.rnTxt = String(t.value).replace(/\\D/g, '').slice(0, 3);`, `      if (k && k.indexOf('rn:') === 0) { F.rnTxt = String(t.value).replace(/\\D/g, '').slice(0, 3); F.rnRun = +k.slice(3); }`);
rep(`      if (k === 'rn') { if (e.key === 'Enter')`, `      if (k && k.indexOf('rn:') === 0) { if (e.key === 'Enter')`);
rep(`      if (k === 'rn' && !keep) setTimeout(() => { if (F.rnTxt != null) this.flRunN(); }, 0);`, `      if (k && k.indexOf('rn:') === 0 && !keep) setTimeout(() => { if (F.rnTxt != null) this.flRunN(); }, 0);`);
rep(`    const F = this.FL, r = this.flRoom(), g = this.flGeom(), sel = F.sel; if (!sel || sel.run == null) { F.rnTxt = null; return; }
    const txt = F.rnTxt; F.rnTxt = null;
    const n = parseInt(txt, 10); if (!(n >= 1)) { this.flBump(); return; }
    this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: sel.run, n: Math.min(100, n) }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + sel.run + ':' + F.selN);
    this.flReframe();`,
`    const F = this.FL, r = this.flRoom(), sel = F.sel, run = F.rnRun != null ? F.rnRun : sel && sel.run; if (!sel || run == null) { F.rnTxt = null; return; }
    const txt = F.rnTxt; F.rnTxt = null; F.rnRun = null;
    const n = parseInt(txt, 10); if (!(n >= 1)) { this.flBump(); return; }
    this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: Math.min(100, n) }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN);
    this.flDebounceFrame();`);
rep(`    if (k === 'nminus' || k === 'nplus') { const sel = F.sel, L = this.flLane(g, sel.lane), ru = L.runs[sel.run]; F.rnTxt = null; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: sel.run, n: Math.max(1, Math.min(100, ru.n + (k === 'nplus' ? 1 : -1))) }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + sel.run + ':' + F.selN); this.flDebounceFrame(); return; }
    if (k === 'pat') { const sel = F.sel; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: sel.run, pattern: v }, v === 'mirror-pairs' ? 'Mirror the pairs' : 'Same each time'); return; }
    if (k === 'delrun') { this.flDelRun(F.sel.lane, F.sel.run); return; }`,
`    if (k === 'nminus' || k === 'nplus') { const sel = F.sel, run = v != null && v !== '' ? +v : sel.run, L = this.flLane(g, sel.lane), ru = L.runs[run]; if (!ru) return; F.rnTxt = null; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, n: Math.max(1, Math.min(100, ru.n + (k === 'nplus' ? 1 : -1))) }, 'Change how many pens', 'fl:n:' + sel.lane + ':' + run + ':' + F.selN); this.flDebounceFrame(); return; }
    if (k === 'pat') { const sel = F.sel, run = w != null && w !== '' ? +w : sel.run; this.flop({ op: 'set_run', room: r.id, lane: sel.lane, run: run, pattern: v }, v === 'mirror-pairs' ? 'Mirror the pairs' : 'Same each time'); return; }
    if (k === 'delrun') { this.flDelRun(F.sel.lane, v != null && v !== '' ? +v : F.sel.run); return; }
    if (k === 'lane') { this.flSelect({ lane: +v, run: null }); return; }
    if (k === 'grp') { const run = +v; F.sel = { lane: F.sel.lane, run: F.sel.run === run ? null : run }; F.fresh = null; F.pick = null; this.flBump(); return; }
    if (k === 'pick') { if (v === 'close') F.pick = null; else { F.pick = { lane: F.sel.lane, at: w != null && w !== '' ? +w : null }; F.moveOn = false; } this.flBump(); return; }
    if (k === 'pickt') { const pk = F.pick; if (!pk) return; const pre = this.flPreFor(v); this.flDropOn({ lane: pk.lane, at: pk.at }, pre); this.reframe(450); return; }
    if (k === 'move') { F.moveOn = !F.moveOn; this.flBump(); return; }`);
rep(`    if (k === 'ed') { if (v === 'edit') this.flEdEditPen(); else this.flEdAct(v, w); return; }`,
`    if (k === 'ed') { if (v === 'edit') { if (w != null && w !== '') F.sel = { lane: F.sel.lane, run: +w }; this.flEdEditPen(); } else this.flEdAct(v, w); return; }`);
rep(`    if (k === 'np') { if (v === 'open') this.flNpOpen(); else if (v === 'close') { F.np = null; this.flBump(); } else if (v === 'pick') this.flNpPick(w); return; }`,
`    if (k === 'np') { if (v === 'open') this.flNpOpen(); else if (v === 'close') { F.np = null; this.flNpBack(); this.flBump(); } else if (v === 'pick') this.flNpPick(w); return; }`);
rep(`  flBack() { if (this.flUp()) return; this.goUp(true); },`,
`  flBack() { if (this.flUp()) return; this.goUp(true); },
  // back from New pen type: to where it was opened (the lane and its Add pens)
  flNpBack() { const F = this.FL, b = F.npBack; F.npBack = null; if (b) { F.sel = b.sel; F.pick = b.pick; F.zoom = !!b.sel; this.reframe(300); } },
  flPreFor(id) { return PEN_KIT.PRESETS.find((p) => p.id === id) || { id: id, name: this.flTypeName(id), w: (this.M().types.find((t) => t.id === id) || {}).w || 100, l: (this.M().types.find((t) => t.id === id) || {}).l || 200, per: 1, own: true }; },`);
// --- moving a lane needs Move lane first (no more lanes sliding off a stray press) ---
rep(`    const cols = g.lanes.filter((x) => !x.inline).length, many = cols > 1;`, `    const cols = g.lanes.filter((x) => !x.inline).length, many = cols > 1 && !!(F.moveOn && F.sel && F.sel.lane === L.lane);`);
rep(`      if (F.sel) { F.sel = null; F.zoom = false; }
      const by =`, `      const by =`);
rep(`      if (!moved) this.flSelect({ lane: laneI, run: null }); else this.flBump();`, `      if (!moved) { if (!(F.sel && F.sel.lane === laneI)) this.flSelect({ lane: laneI, run: null }); } else this.flBump();`);
fs.writeFileSync(f, s);
console.log('ok');
