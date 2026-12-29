// flow.focus.js: what the map of an open room shows at each step (round 35).
// Every mark is there for something one does with it. While a step is on, the marks of the other steps stay away: 50 pen numbers were in the way of placing a door, 12 devices in the way of
// one more. All of it is decided here, in one table; the map (placeLabels), the spots and the lines only ask.
//   pens     'few': some numbers of every row, far apart; 'lane': those of the lane that is picked, or of the lanes the picked device serves, closer together; 'first': the first of every lane (the door decides at which end they start); 'none'
//   big      the pens that are large on the screen each show their number
//   letters  the letters of the lanes, doors: the names of the doors
//   grips    the dots on both that say 'drag me': not while something else is placed or dragged
//   devices  'all', 'none', 'walls' (what hangs on the walls: a fan needs a free place there), or a kind: only the devices of that kind (what is there already is what one looks for when one more is placed)
//   quiet    a kind: the devices of the other kinds are greyed. While a device's card is open they can still be clicked, one goes from one to the next to type their codes
// s: { add, choice (a + for a lane is clicked and there are two ways), serves, kind, pk, sel, pick, drag, xw, shape }, see fcNow. Pure.
function focusOf(s) {
  const f = (pens, on, devices, quiet) => ({ pens: pens, letters: on.indexOf('letters') >= 0, doors: on.indexOf('doors') >= 0, grips: on.indexOf('grips') >= 0, big: on.indexOf('big') >= 0, devices: devices, quiet: quiet || '' });
  if (s.xw) return f('lane', 'letters', 'none');
  if (s.shape) return f('none', 'doors', 'none');
  if (s.add === 'lane' || s.choice) return f('none', '', 'none');
  if (s.add === 'door') return f('none', 'doors', 'none');
  if (s.add === 'space') return f('first', '', 'none'); // (a + stands at the end of every lane; the pen under the pointer says its own number)
  // (the list says how many of each kind there are; a kind chosen: where it goes decides what helps to place it)
  if (s.add === 'dev') return !s.kind ? f('none', 'letters doors', 'none') : s.serves === 'room' ? f('none', '', 'walls', s.kind) : f(s.serves === 'pens' ? 'few' : 'none', 'letters', s.kind); // (not 'big': the + of a lane stands on its pens, and lay on their numbers)
  if (s.drag) return f('none', 'letters doors grips', 'none');
  if (s.pick || s.sel) return f('lane', 'letters doors grips big', 'none');
  if (s.pk === 'dev') return s.serves === 'pens' ? f('lane', 'letters big', 'all', s.kind) : f('none', s.serves === 'room' ? '' : 'letters', 'all', s.kind);
  if (s.pk === 'door') return f('first', 'doors grips', 'none');
  if (s.pk === 'walk') return f('few', 'letters', 'none');
  if (s.pk === 'room') return f('none', 'letters doors', 'none');
  return f('few', 'letters doors grips big', 'all');
}
// how far apart two numbers of a row stand at least on the screen (px)
const FOCUS_GAP = { few: 150, lane: 60 };
// the lanes that already have a device of this kind on every pen. ps: [{ code, lane }], ds: [{ pens: [code] }]. Pure.
function focusFull(ps, ds) {
  const on = new Set([].concat(...ds.map((d) => d.pens || []))), out = new Set(ps.map((p) => p.lane));
  ps.forEach((p) => { if (!on.has(p.code)) out.delete(p.lane); });
  return out;
}
Object.assign(Component.prototype, {
  // the step the open room is at, or null where none of this counts (the farm, Farm view, the pen editor)
  fcNow(u) {
    const F = this.FL; if (!F || !this.flowOn(u) || u.view !== 'room' || F.ed || F.np) return null;
    const pk = F.pk, id = pk && pk.k === 'dev' ? pk.id : F.pull === 'dev' ? this.dvHand : '', d = id ? this.dvOf(id) : null, add = F.add === 'dev' ? F.addDev : '', kind = add || (d ? d.kind : '');
    const f = focusOf({ add: F.add || '', choice: !!F.choice, serves: kind ? this.devServes(kind) : '', kind: kind, pk: d ? 'dev' : pk ? pk.k : F.pull === 'door' ? 'door' : /^wall/.test(F.pull || '') ? 'room' : '', /* (a door or a wall may be dragged without being picked first) */ sel: !!F.sel, pick: !!F.pick, drag: !!(F.drag && F.drag.on), xw: !!F.xw, shape: !!(pk && pk.shape) });
    // (the lanes whose numbers show while 'lane' counts)
    f.lanes = f.pens !== 'lane' ? [] : F.xw ? [F.xw.lane] : F.pick ? [F.pick.lane] : F.sel ? [F.sel.lane] : d ? this.Dv().room[u.roomId].pens.filter((p) => p.shape == null && (d.pens || []).indexOf(p.code) >= 0).map((p) => p.lane) : [];
    { const j = F.sel && F.sel.run != null && !F.pick ? this.flOne() : null; f.one = j == null ? null : { lane: F.sel.lane, run: F.sel.run, j: j }; } // (the one pen that is picked)
    return f;
  },
  // does this label stay away now? f: fcNow
  fcAway(L, f, u) {
    if (!f || L.roomId !== u.roomId) return false; const k = L.kind;
    if (k === 'lane') return !f.letters; if (k === 'door') return !f.doors; if (k === 'device') return f.devices === 'none' || (f.devices === 'walls' ? this.devServes(L.devKind) !== 'room' : f.devices !== 'all' && L.devKind !== f.devices);
    if (k !== 'pen' || !L.pen || L.fcUp || (this.vwXw && this.vwXw(L))) return false;
    return f.pens === 'none' || (f.pens === 'first' && !/\D1$/.test(L.pen.code)) || (f.pens === 'lane' && f.lanes.indexOf(L.pen.lane) < 0);
  },
  // a device of another kind than the picked one is greyed
  fcQuiet(L, f, u) { const q = !!(f && f.quiet) && L.roomId === u.roomId && L.devKind !== f.quiet; if (L.fcQ !== q) { L.fcQ = q; L.el.toggleAttribute('data-quiet', q); } },
  // the dots on the letters and the names of the doors; without them the marks are smaller and are measured anew
  fcGrips(f) { const q = !!f && !f.grips; if (this.fcPl === q) return; this.fcPl = q; this.labelsEl.classList.toggle('fmplain', q); this.labels.forEach((L) => { if (L.kind === 'door' || L.kind === 'lane') L.w = 0; }); },
  // the least distance (px) between two numbers of a row; big: the row is one of large pens
  fcGap(f, big) { return !f || !FOCUS_GAP[f.pens] || (big && f.big) ? 0 : FOCUS_GAP[f.pens]; },
  // the lanes that need no + for this kind: they have one on every pen. None of them counts when all are like that
  fcFull(kind) {
    const r = this.flRoom(), dv = r && this.Dv().room[r.id]; if (!dv) return new Set(); const ps = dv.pens.filter((p) => p.shape == null && p.lane != null), full = focusFull(ps, (dv.devices || []).filter((d) => d.kind === kind && d.serves === 'pens'));
    return full.size === new Set(ps.map((p) => p.lane)).size ? new Set() : full;
  },
  // the pen under the pointer says its number, the lane or the place under it is lit (with a mouse: a finger does not hover)
  fcHover(e, over) {
    const F = this.FL, u = this.ui(), f = e.pointerType === 'touch' || e.buttons ? null : this.fcNow(u);
    const p = f && over && (FOCUS_GAP[f.pens] || F.add === 'space') && !F.hovW ? this.flPenHit(e) : null, code = p && (f.pens !== 'lane' || f.lanes.indexOf(p.lane) >= 0) ? p.code : '';
    if (code !== (this.fcPen || '')) { this.fcPen = code; this.dirty = true; }
    // the places offered: the + under the pointer, or the free floor it is over
    let on = ''; if (f && F.add) { const b = e.target.closest && e.target.closest('[data-fl^="spot:"],[data-fl^="endrow:"],[data-fl^="devlane:"],[data-fl^="stat:"]'); if (b) on = b.getAttribute('data-fl');
      else if (over && (F.add === 'lane' || F.add === 'space') && !F.choice && (F.spots || []).length && !(F.add === 'space' && (this.flSpaceHit(e) || this.flPenHit(e)))) { const rm = this.flRm(), gm = rm && rm.gm, uv = rm && this.uvAt(e, rm), a = uv && [uv[0] * 100, (gm.vflip ? gm.dL - uv[1] : uv[1]) * 100], q = a && (this.fcSpotIn(a) || (uv[0] > 0 && uv[0] < gm.dW && uv[1] > 0 && uv[1] < gm.dL && !this.flPenHit(e) ? this.fcSpotNear(a) : null)); if (q) on = q.fl; } // (what a click there takes)
      else if (over && F.add === 'dev' && F.addDev && this.devServes(F.addDev) === 'pens') { const k = this.dvLetter(e), q = k == null && this.dvLaneAt(e); if (k != null || (q && q.s <= 60)) on = 'devlane:' + (k != null ? k : q.k); } }
    if (on !== (F.fcOn || '')) { F.fcOn = on; const c = this.renderer && this.renderer.domElement; if (c && F.add === 'lane') c.style.cursor = on ? 'pointer' : 'default'; this.flBump(); }
  },
  // the place for a new lane at a point of the room (cm), and the one nearest to it
  fcSpotIn(a) { return (this.FL.spots || []).find((s) => a[0] >= s.q[0] && a[0] <= s.q[1] && a[1] >= s.q[2] && a[1] <= s.q[3]) || null; },
  fcSpotNear(a) { const far = (q) => /* (r: what a click is for it, when that is more than what is lit) */ Math.hypot(Math.max(q[0] - a[0], 0, a[0] - q[1]), Math.max(q[2] - a[1], 0, a[1] - q[3])); return this.FL.spots.slice().sort((x, y) => far(x.r || x.q) - far(y.r || y.q))[0]; },
});
