// flow.guide.js: the direction line of Edit layout. One short line at the bottom of the map says what can be done with what is under the
// pointer, or with what is picked: "Drag the door along the walls". It stands in one place, always starts with Drag or Click, and there is never
// more than one: while something is added its own line (with Cancel) stands there, and a message or a warning takes its place.
//
// guideText(s): the line for a state, as [verb, text] ('' when there is nothing to say). Pure.
//   s: { at: 'farm' | 'room' | 'pen', rooms, zones: how many the farm has, lanes: how many lanes with pens the room has, empty: it has one without, over: what is under the pointer, pick: what is picked, many: more than one
//     group of pens in the picked lane, list: which list is open (pick 'list': the kinds of device 'dev', the pen types 'pens', another kind of pen 'swap'), none: the picked lane has no pens yet, dot: which dot is under the pointer, gap: the picked lane has a walkway across, name: how it is called, dev: a device is in the room, dots: it has dots to pull, plus: there are lanes the picked device does not serve yet, ticks: it serves more than one, choose: the rooms of a zone are being chosen }
const GUIDE_DOTS = { corner: 'Drag the corner into the room to cut it off', step: 'Drag the corner to move it, onto the next one to take it away', mid: 'Drag the + in or out to move a part of this wall', wall: 'Drag the wall to make the room bigger or smaller', walk: 'Drag the dot to make the walkway wider or narrower', pens: 'Drag the + for more pens or fewer, click it for one more', deep: 'Drag the dot to make the pens deeper or shallower', wide: 'Drag the dot to make the pens wider or narrower', pen: 'Drag the dot to change the size of the pen', slat: 'Drag the dot to change how far the slats go', size: 'Drag the dot to change its size', pathw: 'Drag the dot to make the path wider or narrower', pathend: 'Drag the dot to move this end of the path', pathbend: 'Drag the dot to bend the path', yard: 'Drag the dot to make the zone larger or smaller' };
function guideText(s) {
  const D = (t) => ['drag', t], C = (t) => ['click', t], nm = s.name || '';
  // a dot under the pointer says what it does
  if (s.dot && GUIDE_DOTS[s.dot]) return D(s.space ? GUIDE_DOTS[s.dot].replace('the pens', 'the space') : GUIDE_DOTS[s.dot]);
  if (s.at === 'farm') {
    if (s.choose) return C('Click a room to put it in ' + nm + ' or take it out');
    if (s.over === 'path') return s.pick === 'path' ? D(s.bend ? 'Drag the path to move it, a dot to bend it' : 'Drag the path to move it') : D('Drag the path to move it, click it to change it');
    if (s.pick === 'rooms' && !s.over) return D(s.many ? 'Drag one of the rooms to move them all' : 'Drag the room to move it');
    if (s.pick === 'path') return D(!s.bend ? (s.end === false ? GUIDE_DOTS.pathw : 'Drag a ' + (s.wide ? 'white ' : '') + 'dot to move that end of the path') : s.wide ? 'Drag a white dot to bend the path, the green one to widen it' : 'Drag a dot to bend the path');
    if (((s.pick === 'zone' && !s.far) || s.yard) && s.over !== 'zonetag' && s.over !== 'sectag') return D('Drag a dot to change the size of the zone, its name to move it');
    if (s.over === 'zonetag' || s.pick === 'zone' || s.bare === 'zone') return D('Drag the name to move the zone' + (s.bare === 'zone' ? '' : ' and its rooms'));
    if (s.pick === 'section' || s.over === 'sectag' || s.bare === 'sec') return D('Drag the name to move the section' + (s.bare === 'sec' ? '' : ' and its rooms'));
    return s.rooms ? D('Drag a room to move it, click it to open it') : C(s.zones ? 'Click a zone to open it' : 'Click the button to add the first room');
  }
  if (s.at === 'room') {
    if (s.pick === 'list') return C(s.list === 'dev' ? 'Click the device to add' : s.shut ? 'Click what the pens are for, then a pen type' : s.list === 'swap' ? 'Click the pen type to put in ' + (s.single ? 'its' : 'their') + ' place' : s.none ? 'Click a pen type, or drag it onto the lane' : 'Click a pen type, or drag it onto a plus');
    if (s.pick === 'copy') return D(s.many ? 'Drag the copies to where they go' : 'Drag the copy to where it goes');
    if (s.pick === 'across') return C(s.two ? 'Click to put it between ' + s.two[0] + ' and ' + s.two[1] : 'Click between two other pens to put it there');
    if (s.over === 'wall') return D(s.pick === 'shape' ? 'Drag the wall to move it' : 'Drag the wall to make the room bigger or smaller');
    if (s.pick === 'shape') return D('Drag a corner in to cut it off, a + to move a part of a wall');
    if (s.over === 'door') return D('Drag the door along the walls');
    if (s.over === 'lane') return D((s.named ? 'Drag its name to move it' : 'Drag the letter to move the lane') + (s.across ? ' to or from the door' : ''));
    if (s.pick === 'devpens' && s.plus && !/^(lane|device)/.test(s.over || '')) return C(s.ticks ? 'Click a + to add a lane, a tick to take it off' : s.ends ? 'Click a + to add that lane, or drag a dot to choose its pens' : 'Click a + to add that lane');
    if (s.pick === 'devpens' && s.over !== 'lane') return s.ends && s.over !== 'devicelane' ? D('Drag the dots to the pens it ' + (s.dev === 'camera' ? 'watches' : 'serves')) : D('Drag it to other pens');
    if (s.over === 'devicelane') return D('Drag the ' + (s.dev || 'device') + ' to other pens, click it to change it');
    if (s.over === 'device' && s.pick !== 'dev') return D('Drag the ' + (s.dev || 'device') + ' to another place, click it to change it');
    if (s.pick === 'room') return D('Drag a wall to make the room bigger or smaller');
    if (s.pick === 'door') return D('Drag the door along the walls');
    if (s.pick === 'walk') return D(s.cross ? 'Drag the walkway to move it, the dot to change its width' : 'Drag the dot to make the walkway wider or narrower');
    if (s.pick === 'dev') return D(s.onWall ? 'Drag it along the walls' : 'Drag it to another place');
    if (s.over === 'walk') return C('Click the walkway to change how wide it is');
    if (s.over === 'pen' && s.pick !== 'lane' && s.pick !== 'one') return s.pull ? D('Drag the pens to move them, click them to change them') : C('Click the pens to change them');
    if (s.pick === 'one') return C('Click another pen, or this one again for the whole group');
    if (s.pick === 'lane' && s.none && s.shut) return C('Click what the pens are for, then a pen type'); // (its groups are all closed: no pen type is to be seen yet)
    if (s.pick === 'lane' && s.none) return C('Click a pen type, or drag it onto the lane'); // a new lane: its card lists the pen types
    if (s.pick === 'lane' && s.space) return s.fixed ? D('Drag a dot to change the size') : D('Drag the space to ' + (s.many ? 'change the order' : s.across ? 'or from the door' : 'move it') + (s.ring ? ', a dot to change its size' : ''));
    if (s.pick === 'lane') return s.ring && s.far ? D('Drag a dot to change the size') : s.dots && !s.far ? D(s.ring ? 'Drag a dot to change the size, the + for more pens' : s.many ? 'Drag the pens to move them, the + for more' : 'Drag the + for more pens, the letter to move the lane') : s.many ? D(s.gap ? 'Drag the pens to change their order, the dot for a wider walkway' : 'Drag the pens to change their order, the letter to move the lane') : D(s.store ? 'Drag the space to move it' : 'Drag the lane to move it');
    if (s.bare) return D('Drag spaces, doors or walls, click a space or a walkway to change it');
    if (s.over === 'strip' || (!s.lanes && s.empty)) return C('Click the lane to put pens in it');
    return s.lanes ? D('Drag pens, doors or walls, click pens or a walkway to change them') : D('Drag the door or a wall to move it');
  }
  if (s.at === 'pen') {
    if (s.pick === 'none') return '';
    if (s.pick === 'start') return C('Click the pen to start from');
    if (s.pick === 'add') return D('Drag a part into the pen');
    if (s.pick === 'carry') return C(s.part ? 'Click where the ' + s.part + ' goes' : 'Click where it goes');
    if (s.pick === 'floor') return C('Click the floor this pen has'); if (s.pick === 'walls') return C('Click what each side of the pen is');
    if (s.pick === 'slats') return D('Drag the dot to make the slats deeper');
    if (s.pick === 'part') return s.fast ? '' : s.spread ? D('Drag it to another wall') : s.dots ? D('Drag it to move it, a dot to change its size') : D('Drag it to another place');
    return s.parts ? D(s.dots ? 'Drag a part to move it, a dot to change the size of the pen' : 'Drag a part to move it') : D('Drag a dot to change the size of the pen');
  }
  return '';
}
// where a line at the bottom of a map W wide stands: in the middle between left and right, clear of the 3D, Plan and zoom buttons; beside them when it is too long for that; above them when a card
// takes the space beside them. Its bottom edge is that of the buttons and of the card, and it is as high as the buttons (GD_LOW, GD_HIGH). w: how wide it is, card: right is a card (else the line may go up to the edge), menu: the menu of those buttons is open, bare: the buttons are not there. Pure.
const GD_LOW = 12, GD_HIGH = 56, GD_BOX = 'box-sizing:border-box; min-height:56px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14);';
function guideBox(W, w, left, right, card, menu, bare) {
  const BAR = bare ? 12 : 338, r = card ? right : 12, mid = (left + W - right - w) / 2, at = (lo) => Math.round(Math.max(lo, Math.min(W - r - w, mid)));
  if (mid >= BAR && mid + w <= W - r) return { l: left, r: right, b: GD_LOW };
  if (w <= W - BAR - r) return { l: at(BAR), r: null, b: GD_LOW };
  // (while the menu is open there is no place left: the line waits until it is closed, rather than lie on the room above the menu)
  return w <= W - 12 - r ? { l: at(12), r: null, b: bare ? GD_LOW : GD_LOW + GD_HIGH + 12, hide: !!menu } : { l: 12, r: r, b: bare ? GD_LOW : GD_LOW + GD_HIGH + 12, wrap: true, hide: !!menu };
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
    return { box: b, css: 'left:' + b.l + 'px; right:' + (b.r == null ? 'auto' : b.r + 'px') + '; bottom:' + b.b + 'px;' + (b.hide ? ' visibility:hidden;' : ''), html: b.wrap ? html.replace(/white-space: ?nowrap/, 'white-space:normal').replace(/(<button\b[^>]*? style=")/g, '$1flex:none; ') : html }; // (the words give way, not the buttons)
  },
  gdLine(k, t) { return '<span style="display:inline-flex; align-items:center; gap:8px; font-size:14px; font-weight:600">' + this.gdIco(k) + '<span>' + this.gdTap(t) + '</span></span>'; },
  // (with a finger one taps: said to who touched the screen last, and before the first touch on a screen that knows no pointer)
  gdTap(t) { return this.gdTouch ? String(t).replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap') : t; },
  // how far the card at the right reaches in from the edge of the map, with the space round it; 0: there is none. Read from the card itself: they are not all as wide
  gdCard() { const st = this.labelsEl && this.labelsEl.parentNode, m = st && st.getBoundingClientRect(); let x = 0; if (m) st.querySelectorAll('[data-panel],[data-pcard] > div,[data-edcard],[data-zone="edcol"],[data-zone="panel"]').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width > 0 && b.left > m.left + 100) x = Math.max(x, Math.round(m.right - b.left) + 12); }); return x; },
  // the farm's own message (a room deleted, a path put right): the same box in the same place. A card or a list at the right, and the bar for what is picked, keep their space
  gdToast(u) {
    const t = u.toast, O = this.ovS ? this.ovS() : {}, edit = u.vm === 'edit', right = this.gdCard();
    const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), b = (x) => '<span style="height:44px; padding:0 14px; font-weight:600">' + x + '</span>';
    const q = this.gdSpot('<div style="' + this.gdToastBox(u) + ' font-size:14px; font-weight:500; white-space:nowrap"><span>' + esc(t.text) + '</span>' + (t.keep ? b('Keep editing') : t.info ? '' : b('Undo')) + '</div>', 312, right || 312, !!right).box;
    return !edit && (O.selecting || O.picking || (O.panel === 'pen' && (O.ticks || []).length)) ? { l: 12, r: right || 12, b: GD_LOW + 60 + 12, wrap: q.wrap } : q;
  },
  // (as high as the bar beside it, 56 in both modes)
  gdToastBox(u) { const t = u.toast || {}; return GD_BOX + ' display:flex; align-items:center; gap:10px; padding:6px ' + (t.keep || !t.info ? 6 : 18) + 'px 6px 18px;'; },
  gdToastCss(b) { return 'position: absolute; left: ' + b.l + 'px; right: ' + (b.r == null ? 'auto' : b.r + 'px') + '; bottom: ' + b.b + 'px; display: flex; justify-content: center; pointer-events: none; z-index: ' + (this.ui().vm === 'edit' ? 31 : 6); }, // (in Edit layout over the marks of the map, which stand in a layer at 30)
  gdStand() {
    const c = this.gdLw[4] ? 0 : this.gdCard(), q = this.gdSpot(this.gdLw[0], this.gdLw[1], c || this.gdLw[2], !!c || this.gdLw[3], this.gdLw[4]), b = q.box, sig = q.css + q.html, el = this.gdEl; if (sig === this.gdSig) return; const was = this.gdSig0; this.gdSig0 = this.gdSig; this.gdSig = sig;
    // (the names on the map keep clear of the line: they are laid once more when it stands somewhere else)
    if (sig !== was) this.dirty = true;
    el.style.left = b.l + 'px'; el.style.right = b.r == null ? 'auto' : b.r + 'px'; el.style.bottom = b.b + 'px'; el.style.visibility = b.hide ? 'hidden' : ''; el.innerHTML = q.html;
  },
  // what the line is about now
  gdState(u) {
    const F = this.FL; let tag = this.gdTag && this.gdTagM && this.gdTagEl && this.gdTagEl.isConnected && this.gdTagEl.style.display !== 'none' ? this.gdTag : '', hot = this.pathHot || '';
    if (this.gdHeld || u.vm !== 'edit' || this.IP || u.mode === 'intro' || u.toast || u.tool || u.nn || u.cf || u.dupT || u.addDoor || (u.devT && u.devT.kind) || this.pathDraw || this.twAsk || this.twPick) return null;
    if (u.view === 'room') {
      if (!F || !this.flRoom || !this.flRoom()) return null;
      // (the pen editor has the whole screen, whatever the room was doing when it was opened: Add pens leaves its list noted in F.pick)
      if (F.ed) return this.gdPen ? this.gdPen(F) : null;
      if (F.msg || F.choice || F.np) return null;
      // (a list is open at the right: what a click in it does. shut: every stage of it is closed, no pen type is to be seen)
      if ((F.pick && F.sel) || (F.add === 'dev' && !F.addDev)) return { at: 'room', pick: 'list', list: F.pick ? (F.pick.swap != null ? 'swap' : 'pens') : 'dev', single: !!F.pick && F.pick.swap != null && (F.pick.one != null || ((((this.flLane(this.flGeom(), F.pick.lane) || { runs: [] }).runs[F.pick.swap]) || {}).n === 1)), none: !!F.pick && !(this.flLane(this.flGeom(), F.pick.lane) || { runs: [] }).runs.length, shut: !!F.pick && !!this.flEl && !this.flEl.querySelector('[data-pre]') };
      if (F.add || F.pick) return null;
      if (F.pk && F.pk.dup) return this.flRoom().at ? { at: 'room', pick: 'copy', many: F.pk.dup > 1 } : null; if (F.xw) return { at: 'room', pick: 'across', two: (this.flXwPens() || {}).codes };
      let dev = ''; if (tag === 'device') { const q = [...this.labels.values()].find((x) => x.el === this.gdTagEl); if (q && F.pk && F.pk.k === 'dev' && F.pk.id === q.devId && F.dvDots) tag = ''; /* (a click leaves the pointer on the mark, and what comes next are its dots) */ else if (q && this.devServes(q.devKind) === 'pens') tag = 'devicelane'; if (q) dev = this.flDevName(q.devKind).toLowerCase(); }
      const pk = F.pk, s = F.sel, g = this.flGeom(), L = s && g.lanes[s.lane], R = s && this.flLn(g, s.lane), over = tag === 'lane' && [...this.labels.values()].find((x) => x.el === this.gdTagEl);
      if (pk && pk.k === 'dev' && !dev) { const q = this.dvOf(pk.id); if (q) dev = this.flDevName(q.kind).toLowerCase(); }
      return { at: 'room', cross: !!this.flXwOf(g, pk), dev: dev, onWall: !!(pk && pk.k === 'dev' && (this.dvOf(pk.id) || {}).serves === 'room'), ends: !!F.dvDots, plus: !!F.dvPlus, ticks: !!F.dvTick, named: !!over && !!this.rowSpace(this.flRoom(), over.lane), lanes: this.flRows(g).filter((l) => !l.empty).length, empty: this.flRows(g).some((l) => l.empty), bare: ((q) => q.length > 0 && q.every((x) => this.flIsSpace(x.type)))([].concat(...g.lanes.concat(g.ends).map((l) => l.runs || []))), over: tag || (F.hovW ? 'wall' : this.gdHit === 'door' ? 'door' : F.hov ? 'walk' : this.gdHit), space: !!(s && (this.flPensK() || { ru: {} }).ru.space), across: ((q) => !!(q && q.row && q.runs.length === 1))(this.flLane(g, over ? over.lane : s ? s.lane : -1)), fixed: !g.lanes.length && g.ends.length === 1, pick: s ? (this.flOne() != null ? 'one' : 'lane') : pk ? (pk.k === 'dev' && this.flDevPens(pk.id) ? 'devpens' : pk.shape ? 'shape' : pk.k) : '', many: !!(L && L.runs && L.runs.length > 1), none: !!(R && R.empty), shut: !!(R && R.empty && this.flEl && !this.flEl.querySelector('[data-pre]')), store: s ? this.flOnlySpace(this.flRoom().lanes[s.lane]) : !!(this.flRoom().lanes || []).length && this.flRoom().lanes.every((l) => this.flOnlySpace(l)), gap: !!(s && this.flEl && this.flEl.querySelector('[data-gap]')), pull: this.gdHit === 'pen' && !tag && this.flPullable(this.flLane(g, this.gdLane)), dots: !!(s && this.flPensK()), ring: !!(s && this.flEl && this.flEl.querySelector('[data-pull="deep"],[data-pull="wide"]')), far: !!(s && this.flEl && this.flPensK() && !this.flEl.querySelector('[data-pull="pens"]')) };
    }
    if (this.edMapTask && this.edMapTask(u)) return null;
    // (only the dots that are in the window count; far: none is, then a path that is picked is not spoken of)
    const pl = this.plc, z = pl && this.plcOf(pl), dots = this.pathEl ? [...this.pathEl.querySelectorAll('[data-ph],[data-pm],[data-pw],[data-py]')] : [], last = dots.reduce((m, e) => Math.max(m, +e.getAttribute('data-ph') || 0), 0), see = dots.filter((e) => e.style.display !== 'none'), end = (e) => /^0$/.test(e.getAttribute('data-ph')) || +e.getAttribute('data-ph') === last, on = (f) => see.some(f), far = dots.length > 0 && !see.length;
    return { at: 'farm', far: far, end: on((e) => e.hasAttribute('data-ph') && end(e)), rooms: this.M().rooms.length, zones: (this.M().zones || []).length, yard: !pl && !far && this.yardDots(u).length > 0, bare: ((c) => (c && c.kind !== 'farm' && !this.plcRooms(c).length ? c.kind : ''))(this.plcScope()), choose: !!(this.plcPick && pl), name: z ? String(z.name || '') : '', bend: !!this.pathSel && on((e) => e.hasAttribute('data-pm') || (e.hasAttribute('data-ph') && !end(e))), wide: !!this.pathSel && on((e) => e.hasAttribute('data-pw')), over: hot ? 'path' : tag === 'zone' ? 'zonetag' : tag === 'sec' ? 'sectag' : '', many: (u.selIds || []).length > 1, pick: u.selKind ? 'rooms' : this.pathSel ? (far ? '' : 'path') : pl && pl.kind !== 'farm' ? (pl.kind === 'sec' ? 'section' : 'zone') : '' };
  },
  // drawn with every frame that changes it. What is only pointed at waits a moment, so that the line does not flicker while the pointer crosses the map
  gdTick(u) {
    if (!this.ovEl) return;
    // (the chat opens, a card comes or goes while the message is there: it goes to its new place)
    if (u.toast && this.toastEl && this.FLOWMODE) { const b = this.gdToast(u), s = this.toastEl.style, r = b.r == null ? 'auto' : b.r + 'px'; if (s.left !== b.l + 'px' || s.right !== r || s.bottom !== b.b + 'px') { s.left = b.l + 'px'; s.right = r; s.bottom = b.b + 'px'; }
      // (over the marks of the map, and under the menu of the zoom buttons)
      const z = u.vm === 'edit' && this.ovS().pop !== 'view' ? '31' : '6'; if (s.zIndex !== z) s.zIndex = z;
      // (and takes a second row there when it has to)
      const t = this.toastEl.querySelector('span'), ws = b.wrap ? 'normal' : 'nowrap'; if (t && t.style.whiteSpace !== ws) t.style.whiteSpace = ws; }
    if (!this.gdEl || !this.gdEl.isConnected) {
      const el = document.createElement('div'); el.setAttribute('data-guide', '1'); el.setAttribute('role', 'status');
      el.style.cssText = 'position:absolute; left:312px; right:312px; bottom:12px; display:flex; justify-content:center; pointer-events:none; z-index:33; font-family:\'Geist\', system-ui, sans-serif; color:#20291F; opacity:0; transition:opacity .15s';
      this.ovEl.appendChild(el); this.gdEl = el; this.gdKey = null;
    }
    // (the map is reached through the line, a + that lies under it is not: nobody sees it there. The dots of a path or a zone are the map: they only do something when they are dragged)
    if (!this.gdCut) { this.gdCut = (e) => { if (e.target.closest && e.target.closest('[data-pmarks]')) return; const b = this.gdKey && this.gdEl.style.visibility !== 'hidden' && this.gdEl.firstElementChild, r = b && b.getBoundingClientRect(); if (r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { e.stopPropagation(); e.preventDefault(); } }; ['pointerdown', 'click'].forEach((n) => this.ovEl.addEventListener(n, this.gdCut, true)); }
    if (this.labelsEl && !this.gdOn) {
      this.gdOn = true; const set = (k) => { if (k !== (this.gdTag || '')) { this.gdTag = k; this.dirty = true; } };
      this.labelsEl.addEventListener('pointerover', (e) => { const t = e.pointerType !== 'touch' && e.target.closest && e.target.closest('[data-k]'), k = t ? t.getAttribute('data-k') : ''; if (t !== this.gdTagEl) this.gdTagM = false; this.gdTagEl = t; set(['zone', 'sec', 'door', 'lane', 'device', 'pen'].indexOf(k) >= 0 ? k : ''); });
      // (what a mark is, is said once the pointer moves over it: a mark that came up under a pointer at rest took the line from the door just placed there, and a room that opened said it unasked)
      this.labelsEl.addEventListener('pointermove', (e) => { const t = e.pointerType !== 'touch' && (e.movementX || e.movementY) && e.target.closest ? e.target.closest('[data-k]') : null; if (!t) return; if (!this.gdTagM) { this.gdTagM = true; this.dirty = true; } const q = t.getAttribute('data-k') === 'device' ? [...this.labels.values()].find((x) => x.el === t) : null, id = q ? q.devId : ''; if (this.FL && (this.FL.dvOver || '') !== id) { this.FL.dvOver = id; if (this.flowOn()) this.flBump(); } });
      this.labelsEl.addEventListener('pointerout', (e) => { set(''); const n = e.relatedTarget; if (this.FL && this.FL.dvOver && !(n && n.closest && n.closest('[data-k]'))) { this.FL.dvOver = ''; if (this.flowOn()) this.flBump(); } });
      document.addEventListener('pointerover', (e) => { const t = e.pointerType !== 'touch' && e.target.closest && e.target.closest('[data-pull],[data-gap],[data-edpull],[data-ph],[data-pm],[data-pw],[data-py]'), n = t && t.hasAttribute('data-ph') ? +t.getAttribute('data-ph') : -1, a = t && t.hasAttribute('data-py') ? 'yard' : t && t.hasAttribute('data-pw') ? 'pathw' : t && t.hasAttribute('data-pm') ? 'pathbend' : n >= 0 ? (n === 0 || n === ((this.pathDoc().find((p) => p.id === this.pathSel) || { pts: [] }).pts.length - 1) ? 'pathend' : 'pathbend') : t ? t.getAttribute('data-pull') || (t.hasAttribute('data-gap') ? 'walk' : (t.getAttribute('data-edpull') || '').replace(/^(box|len)$/, 'size').replace(/^(box|len):.*/, 'size')) : '', k = a.split(':')[0]; this.gdDotEl = t; if (k !== (this.gdDot || '')) { this.gdDot = k; this.dirty = true; } }, true);
      // (while something is dragged the line has said what it had to: it comes back when it is let go)
      this.gdTouch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches; document.addEventListener('pointerdown', (e) => { this.gdTouch = e.pointerType === 'touch'; }, true);
      let p0 = null; const held = (v) => { if (!!this.gdHeld !== v) { this.gdHeld = v; this.dirty = true; } };
      document.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY]; this.gdDown = true; }, true); document.addEventListener('pointermove', (e) => { if (!e.buttons) { this.gdDown = false; const t = this.gdDotEl, by = !!t && t.isConnected && /^(deep|wide)$/.test(this.gdDot) && this.flowOn() ? this.flSpaceOn(e, t) : null; /* (beside a dot on a small space it is the space that moves) */ if (by) t.style.cursor = this.flSpaceCur(by); else if (this.gdBy && t) t.style.cursor = ''; if (!!by !== !!this.gdBy) { this.gdBy = !!by; this.dirty = true; } } if (p0 && e.buttons && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 8) held(true); else if (!e.buttons) held(false); }, true);
      const up = () => { p0 = null; this.gdDown = false; this.dirty = true; held(false); }; document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    }
    const s = this.gdState(u); if (s && this.gdDot && !this.gdBy && this.gdDotEl && this.gdDotEl.isConnected) { s.dot = this.gdDot; s.over = s.over || 'dot'; }
    const t = s ? guideText(s) : '', key = t ? t[1] : '', now = performance.now();
    if (key !== this.gdWant) { this.gdWant = key; this.gdAt = now + (s && s.over && this.gdKey ? 180 : this.gdKey && key ? 60 : 0); }
    // (the chat opens or closes, or the menu of the zoom buttons: the same line, another place)
    if (key === this.gdKey) { if (key) this.gdStand(); return; } if (now < this.gdAt) { this.dirty = true; return; }
    this.gdKey = key; if (!key) { this.gdEl.style.opacity = '0'; this.gdEl.innerHTML = ''; this.gdSig = ''; return; }
    const card = s.pick && !s.choose || (s.at === 'farm' && this.plc) || s.at === 'pen';
    this.gdLw = ['<div style="min-height:56px; box-sizing:border-box; padding:6px 18px 6px 14px; border-radius:16px; background:#fff; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; align-items:center; white-space:nowrap">' + this.gdLine(t[0], key.replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</div>', s.at === 'pen' ? 12 : 312, card ? 376 : 312, !!card, s.at === 'pen']; this.gdStand(); this.gdEl.style.opacity = '1';
  }
});
