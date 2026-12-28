// flow.guide.js: the direction line of Edit layout. One short line at the bottom of the map says what can be done with what is under the
// pointer, or with what is picked: "Drag the door along the walls". It stands in one place, always starts with Drag or Click, and there is never
// more than one: while something is added its own line (with Cancel) stands there, and a message or a warning takes its place.
//
// guideText(s): the line for a state, as [verb, text] ('' when there is nothing to say). Pure.
//   s: { at: 'farm' | 'room' | 'pen', rooms: how many rooms the farm has, lanes: how many lanes the room has, over: what is under the pointer, pick: what is picked, many: more than one
//     group of pens in the picked lane, none: the picked lane has no pens yet, dot: which dot is under the pointer, gap: the picked lane has a walkway across, name: how it is called, dev: a device is in the room, dots: it has dots to pull, plus: there are lanes the picked device does not serve yet, ticks: it serves more than one, choose: the rooms of a zone are being chosen }
const GUIDE_DOTS = { corner: 'Drag the corner into the room to cut it off', step: 'Drag the corner to move it, onto the next one to take it away', mid: 'Drag the + in or out to move a part of this wall', wall: 'Drag the wall to make the room bigger or smaller', walk: 'Drag the dot to make the walkway wider or narrower', pens: 'Drag the + for more pens or fewer, click it for one more', deep: 'Drag the ring to make the pens deeper or shallower', wide: 'Drag the ring to make the pens wider or narrower', pen: 'Drag the dot to change the size of the pen', slat: 'Drag the dot to change how far the slats go', size: 'Drag the dot to change its size', pathw: 'Drag the dot to make the path wider or narrower', pathend: 'Drag the dot to another door', pathbend: 'Drag the dot to bend the path', yard: 'Drag the dot to make the zone larger or smaller' };
function guideText(s) {
  const D = (t) => ['drag', t], C = (t) => ['click', t], nm = s.name || '';
  // a dot under the pointer says what it does
  if (s.dot && GUIDE_DOTS[s.dot]) return D(GUIDE_DOTS[s.dot]);
  if (s.at === 'farm') {
    if (s.choose) return C('Click a room to put it in ' + nm + ' or take it out');
    if (s.over === 'path') return s.pick === 'path' ? D(s.bend ? 'Drag the path to move it, a dot to bend it' : 'Drag the path to move it') : D('Drag the path to move it, click it to change it');
    if (s.pick === 'path') return D(!s.bend ? 'Drag a dot to another door' : s.wide ? 'Drag a white dot to bend the path, the green one to widen it' : 'Drag a dot to bend the path');
    if (s.pick === 'zone' && s.over !== 'zonetag') return D('Drag a dot to change the size of the zone, its name to move it');
    if (s.over === 'zonetag' || s.pick === 'zone') return D('Drag the name to move the zone and its rooms');
    if (s.pick === 'section' || s.over === 'sectag') return D('Drag the name to move the section and its rooms');
    return s.rooms ? D('Drag a room to move it, click it to open it') : '';
  }
  if (s.at === 'room') {
    if (s.pick === 'copy') return D(s.many ? 'Drag the copies to where they go' : 'Drag the copy to where it goes');
    if (s.pick === 'across') return C(s.two ? 'Click to put it between ' + s.two[0] + ' and ' + s.two[1] : 'Click between two other pens to put it there');
    if (s.over === 'wall') return D(s.pick === 'shape' ? 'Drag the wall to move it' : 'Drag the wall to make the room bigger or smaller');
    if (s.pick === 'shape') return D('Drag a corner in to cut it off, a + to move a part of a wall');
    if (s.over === 'door') return D('Drag the door along the walls');
    if (s.over === 'lane') return D(s.store ? 'Drag its name to move it' : 'Drag the letter to move the lane');
    if (s.pick === 'devpens' && s.plus && !/^(lane|device)/.test(s.over || '')) return C(s.ticks ? 'Click a + to add a lane, a tick to take it off' : s.ends ? 'Click a + to add that lane, or drag a dot to choose its pens' : 'Click a + to add that lane');
    if (s.pick === 'devpens' && s.over !== 'lane') return s.ends && s.over !== 'devicelane' ? D('Drag the dots to the pens it ' + (s.dev === 'camera' ? 'watches' : 'serves')) : D('Drag it to other pens');
    if (s.over === 'devicelane') return D('Drag the ' + (s.dev || 'device') + ' to other pens, click it to change it');
    if (s.over === 'device' && s.pick !== 'dev') return D('Drag the ' + (s.dev || 'device') + ' to another place, click it to change it');
    if (s.pick === 'room') return D('Drag a wall to make the room bigger or smaller');
    if (s.pick === 'door') return D('Drag the door along the walls');
    if (s.pick === 'walk') return D('Drag the dot to make the walkway wider or narrower');
    if (s.pick === 'dev') return D(s.onWall ? 'Drag it along the walls' : 'Drag it to another place');
    if (s.over === 'walk') return C('Click the walkway to change how wide it is');
    if (s.over === 'pen' && s.pick !== 'lane' && s.pick !== 'one') return s.pull ? D('Drag the pens to move them, click them to change them') : C('Click the pens to change them');
    if (s.pick === 'one') return C('Click another pen, or this one again for the whole group');
    if (s.pick === 'lane' && s.none && s.shut) return C('Click what the pens are for, then a pen type'); // (its groups are all closed: no pen type is to be seen yet)
    if (s.pick === 'lane' && s.none) return C('Click a pen type, or drag it onto the lane'); // a new lane: its card lists the pen types
    if (s.pick === 'lane') return s.ring && s.far ? D('Drag a ring to change the size') : s.dots && !s.far ? D(s.ring ? 'Drag a ring to change the size, the + for more pens' : s.many ? 'Drag the pens to move them, the + for more' : 'Drag the + for more pens, the letter to move the lane') : s.many ? D(s.gap ? 'Drag the pens to change their order, the dot for a wider walkway' : 'Drag the pens to change their order, the letter to move the lane') : D(s.store ? 'Drag the store to move it' : 'Drag the lane to move it');
    return s.lanes ? D('Drag pens, doors or walls, click pens or a walkway to change them') : D('Drag the door or a wall to move it');
  }
  if (s.at === 'pen') {
    if (s.pick === 'none') return '';
    if (s.pick === 'start') return C('Click the pen to start from');
    if (s.pick === 'add') return D('Drag a part into the pen');
    if (s.pick === 'carry') return C('Click where it goes');
    if (s.pick === 'slats') return D('Drag the dot to make the slats deeper');
    if (s.pick === 'part') return s.dots ? D('Drag it to move it, a dot to change its size') : D('Drag it to another place');
    return s.parts ? D(s.dots ? 'Drag a part to move it, a dot to change the size of the pen' : 'Drag a part to move it') : D('Drag a dot to change the size of the pen');
  }
  return '';
}
// where a line at the bottom of a map W wide stands: in the middle between left and right, clear of the 3D, Plan and zoom buttons; beside them when it is too long for that; above them when a card
// takes the space beside them. w: how wide it is, card: right is a card (else the line may go up to the edge), menu: the menu of those buttons is open, bare: the buttons are not there. Pure.
function guideBox(W, w, left, right, card, menu, bare) {
  const BAR = bare ? 12 : 338, r = card ? right : 12, mid = (left + W - right - w) / 2, at = (lo) => Math.round(Math.max(lo, Math.min(W - r - w, mid)));
  if (mid >= BAR && mid + w <= W - r) return { l: left, r: right, b: 24 };
  if (w <= W - BAR - r) return { l: at(BAR), r: null, b: 24 };
  return w <= W - 12 - r ? { l: at(12), r: null, b: menu ? 234 : 80 } : { l: 12, r: r, b: menu ? 234 : 80, wrap: true };
}
const GUIDE_ICO = { drag: 'M8 12.5V6.8a1.4 1.4 0 0 1 2.8 0V11 M10.8 10.5V5.2a1.4 1.4 0 0 1 2.8 0V11 M13.6 10.8V6.4a1.4 1.4 0 0 1 2.8 0V13c0 4-2 7-5.6 7-2.6 0-4-1.200-5.200-3.400L3.900 13.400a1.300 1.300 0 0 1 2.200-1.400L8 14', click: 'M6 4l12.500 7-5.500 1.500L10.500 18Z M13.500 13l4 5.500' };
Object.assign(Component.prototype, {
  // the little hand (or the arrow) before a direction, the same in every line
  gdIco(k) { return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="' + GUIDE_ICO[k] + '"/></svg>'; },
  // the place of such a line on this map, as css, and the line itself (on two rows where it has to be)
  gdSpot(html, left, right, card, bare) {
    const M = this.gdWs || (this.gdWs = new Map()), F = document.fonts; let w = M.get(html);
    if (w == null && this.ovEl) {
      if (!this.gdMe || !this.gdMe.isConnected) { const m = this.gdMe = document.createElement('div'); m.setAttribute('aria-hidden', 'true'); m.style.cssText = 'position:absolute; left:0; top:0; width:max-content; visibility:hidden; pointer-events:none; font-family:\'Geist\', system-ui, sans-serif'; this.ovEl.appendChild(m); }
      this.gdMe.innerHTML = html; w = this.gdMe.offsetWidth; this.gdMe.innerHTML = ''; if (M.size > 80) M.clear(); if (!F || F.status === 'loaded') M.set(html, w);
    }
    const b = guideBox(this.W || 950, w || 0, left, right, card, this.ovS && this.ovS().pop === 'view', bare);
    return { box: b, css: 'left:' + b.l + 'px; right:' + (b.r == null ? 'auto' : b.r + 'px') + '; bottom:' + b.b + 'px;', html: b.wrap ? html.replace(/white-space: ?nowrap/, 'white-space:normal').replace('height:44px; padding:0 18px 0 14px', 'min-height:44px; padding:6px 18px 6px 14px') : html };
  },
  gdLine(k, t) { return '<span style="display:inline-flex; align-items:center; gap:8px; font-size:14px; font-weight:600">' + this.gdIco(k) + '<span>' + t + '</span></span>'; },
  gdStand() {
    const q = this.gdSpot(...this.gdLw), b = q.box, sig = q.css + q.html, el = this.gdEl; if (sig === this.gdSig) return; this.gdSig = sig;
    el.style.left = b.l + 'px'; el.style.right = b.r == null ? 'auto' : b.r + 'px'; el.style.bottom = b.b + 'px'; el.innerHTML = q.html;
  },
  // what the line is about now
  gdState(u) {
    const F = this.FL; let tag = this.gdTag && this.gdTagM && this.gdTagEl && this.gdTagEl.isConnected && this.gdTagEl.style.display !== 'none' ? this.gdTag : '', hot = this.pathHot || '';
    if (this.gdHeld || u.vm !== 'edit' || this.IP || u.mode === 'intro' || u.toast || u.tool || u.nn || u.cf || u.dupT || u.selKind || u.addDoor || (u.devT && u.devT.kind) || this.pathDraw || this.twAsk || this.twPick) return null;
    if (u.view === 'room') {
      if (!F || !this.flRoom || !this.flRoom() || F.add || F.pick || F.msg || F.choice || F.np) return null;
      if (F.ed) return this.gdPen ? this.gdPen(F) : null;
      if (F.pk && F.pk.dup) return this.flRoom().at ? { at: 'room', pick: 'copy', many: F.pk.dup > 1 } : null; if (F.xw) return { at: 'room', pick: 'across', two: (this.flXwPens() || {}).codes };
      let dev = ''; if (tag === 'device') { const q = [...this.labels.values()].find((x) => x.el === this.gdTagEl); if (q && this.devServes(q.devKind) === 'pens') tag = 'devicelane'; if (q) dev = this.flDevName(q.devKind).toLowerCase(); }
      const pk = F.pk, s = F.sel, g = this.flGeom(), L = s && g.lanes[s.lane];
      if (pk && pk.k === 'dev' && !dev) { const q = this.dvOf(pk.id); if (q) dev = this.flDevName(q.kind).toLowerCase(); }
      return { at: 'room', dev: dev, onWall: !!(pk && pk.k === 'dev' && (this.dvOf(pk.id) || {}).serves === 'room'), ends: !!F.dvDots, plus: !!F.dvPlus, ticks: !!F.dvTick, lanes: g.lanes.length, over: tag || (F.hovW ? 'wall' : this.gdHit === 'door' ? 'door' : F.hov ? 'walk' : this.gdHit), pick: s ? (this.flOne() != null ? 'one' : 'lane') : pk ? (pk.k === 'dev' && this.flDevPens(pk.id) ? 'devpens' : pk.shape ? 'shape' : pk.k) : '', many: !!(L && L.runs && L.runs.length > 1), none: !!(L && L.empty), shut: !!(L && L.empty && this.flEl && !this.flEl.querySelector('[data-pre]')), store: s ? this.flOnlySpace(this.flRoom().lanes[s.lane]) : !!(this.flRoom().lanes || []).length && this.flRoom().lanes.every((l) => this.flOnlySpace(l)), gap: !!(s && this.flEl && this.flEl.querySelector('[data-gap]')), pull: this.gdHit === 'pen' && !tag && this.flPullable(this.flLane(g, this.gdLane)), dots: !!(s && this.flPensK()), ring: !!(s && this.flEl && this.flEl.querySelector('[data-pull="deep"],[data-pull="wide"]')), far: !!(s && this.flEl && this.flPensK() && !this.flEl.querySelector('[data-pull="pens"]')) };
    }
    if (this.edMapTask && this.edMapTask(u)) return null;
    const pl = this.plc, z = pl && this.plcOf(pl); return { at: 'farm', rooms: this.M().rooms.length, choose: !!(this.plcPick && pl), name: z ? String(z.name || '') : '', bend: !!(this.pathSel && this.pathEl && this.pathEl.querySelector('[data-pm],[data-ph="2"]')), wide: !!(this.pathSel && this.pathEl && this.pathEl.querySelector('[data-pw]')), over: hot ? 'path' : tag === 'zone' ? 'zonetag' : tag === 'sec' ? 'sectag' : '', pick: this.pathSel ? 'path' : pl && pl.kind !== 'farm' ? (pl.kind === 'sec' ? 'section' : 'zone') : '' };
  },
  // drawn with every frame that changes it. What is only pointed at waits a moment, so that the line does not flicker while the pointer crosses the map
  gdTick(u) {
    if (!this.ovEl) return;
    if (!this.gdEl || !this.gdEl.isConnected) {
      const el = document.createElement('div'); el.setAttribute('data-guide', '1'); el.setAttribute('role', 'status');
      el.style.cssText = 'position:absolute; left:312px; right:312px; bottom:24px; display:flex; justify-content:center; pointer-events:none; z-index:31; font-family:\'Geist\', system-ui, sans-serif; color:#20291F; opacity:0; transition:opacity .15s';
      this.ovEl.appendChild(el); this.gdEl = el; this.gdKey = null;
    }
    if (this.labelsEl && !this.gdOn) {
      this.gdOn = true; const set = (k) => { if (k !== (this.gdTag || '')) { this.gdTag = k; this.dirty = true; } };
      this.labelsEl.addEventListener('pointerover', (e) => { const t = e.pointerType !== 'touch' && e.target.closest && e.target.closest('[data-k]'), k = t ? t.getAttribute('data-k') : ''; if (t !== this.gdTagEl) this.gdTagM = false; this.gdTagEl = t; set(['zone', 'sec', 'door', 'lane', 'device', 'pen'].indexOf(k) >= 0 ? k : ''); });
      // (what a mark is, is said once the pointer moves over it: a mark that came up under a pointer at rest took the line from the door just placed there, and a room that opened said it unasked)
      this.labelsEl.addEventListener('pointermove', (e) => { const t = e.pointerType !== 'touch' && (e.movementX || e.movementY) && e.target.closest ? e.target.closest('[data-k]') : null; if (!t) return; if (!this.gdTagM) { this.gdTagM = true; this.dirty = true; } const q = t.getAttribute('data-k') === 'device' ? [...this.labels.values()].find((x) => x.el === t) : null, id = q ? q.devId : ''; if (this.FL && (this.FL.dvOver || '') !== id) { this.FL.dvOver = id; if (this.flowOn()) this.flBump(); } });
      this.labelsEl.addEventListener('pointerout', (e) => { set(''); const n = e.relatedTarget; if (this.FL && this.FL.dvOver && !(n && n.closest && n.closest('[data-k]'))) { this.FL.dvOver = ''; if (this.flowOn()) this.flBump(); } });
      document.addEventListener('pointerover', (e) => { const t = e.pointerType !== 'touch' && e.target.closest && e.target.closest('[data-pull],[data-gap],[data-edpull],[data-ph],[data-pm],[data-pw],[data-py]'), n = t && t.hasAttribute('data-ph') ? +t.getAttribute('data-ph') : -1, a = t && t.hasAttribute('data-py') ? 'yard' : t && t.hasAttribute('data-pw') ? 'pathw' : t && t.hasAttribute('data-pm') ? 'pathbend' : n >= 0 ? (n === 0 || n === ((this.pathDoc().find((p) => p.id === this.pathSel) || { pts: [] }).pts.length - 1) ? 'pathend' : 'pathbend') : t ? t.getAttribute('data-pull') || (t.hasAttribute('data-gap') ? 'walk' : (t.getAttribute('data-edpull') || '').replace(/^(box|len)$/, 'size').replace(/^(box|len):.*/, 'size')) : '', k = a.split(':')[0]; this.gdDotEl = t; if (k !== (this.gdDot || '')) { this.gdDot = k; this.dirty = true; } }, true);
      // (while something is dragged the line has said what it had to: it comes back when it is let go)
      let p0 = null; const held = (v) => { if (!!this.gdHeld !== v) { this.gdHeld = v; this.dirty = true; } };
      document.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY]; this.gdDown = true; }, true); document.addEventListener('pointermove', (e) => { if (!e.buttons) this.gdDown = false; if (p0 && e.buttons && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 8) held(true); else if (!e.buttons) held(false); }, true);
      const up = () => { p0 = null; this.gdDown = false; this.dirty = true; held(false); }; document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    }
    const s = this.gdState(u); if (s && this.gdDot && this.gdDotEl && this.gdDotEl.isConnected) { s.dot = this.gdDot; s.over = s.over || 'dot'; }
    const t = s ? guideText(s) : '', key = t ? t[1] : '', now = performance.now();
    if (key !== this.gdWant) { this.gdWant = key; this.gdAt = now + (s && s.over && this.gdKey ? 180 : this.gdKey && key ? 60 : 0); }
    // (the chat opens or closes, or the menu of the zoom buttons: the same line, another place)
    if (key === this.gdKey) { if (key) this.gdStand(); return; } if (now < this.gdAt) { this.dirty = true; return; }
    this.gdKey = key; if (!key) { this.gdEl.style.opacity = '0'; this.gdEl.innerHTML = ''; this.gdSig = ''; return; }
    const card = s.pick && !s.choose || (s.at === 'farm' && this.plc) || s.at === 'pen';
    this.gdLw = ['<div style="height:44px; padding:0 18px 0 14px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; align-items:center; white-space:nowrap">' + this.gdLine(t[0], key.replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</div>', s.at === 'pen' ? 12 : 312, card ? 376 : 312, !!card, s.at === 'pen']; this.gdStand(); this.gdEl.style.opacity = '1';
  }
});
