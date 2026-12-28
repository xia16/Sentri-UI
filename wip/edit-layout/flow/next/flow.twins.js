// flow.twins.js: rooms that are alike (round 30). Two ways through, one operation (like_room in layout.engine.js):
//   - One changes a room and leaves it: the rooms that were the same before stand lit on the farm, with one question, "Make them like this one?". A click on a
//     lit room leaves it out, another click takes it back in (round 31).
//   - One wants a room to be like another one that is there: Room details, "Make this like another room", and a click on that room. Or the other way round:
//     "Make other rooms like this", with the rooms of that name lit (round 31).
// Two rooms are the same when their pens and their size are. Names, doors, place and direction do not count. Devices count only when it is the devices that
// were changed: a room keeps its own when the pens of the other one change.

// what one sees in a room, as text: its pens and size, and its devices ('' for a room with no pens). Pure.
function twinSee(room, d) {
  if (!room || !d || !d.pens || !d.pens.length) return { pens: '', dev: '' };
  const n = (v) => Math.round((v || 0) / 2), pens = d.pens.map((p) => [p.code, p.type, n(p.u), n(p.v), n(p.su), n(p.sv), p.front && p.front.join(), p.mirror ? 1 : 0].join('/')), dev = (room.devices || []).map((x) => [x.kind, (x.pens || [x.pen || '']).join(), x.wall == null ? '' : x.wall, n(x.offset), n(x.u), n(x.v)].join('/')).sort();
  return { pens: JSON.stringify([n(d.geom && d.geom.dW), n(d.geom && d.geom.dL), pens, room.pillars || 0]), dev: JSON.stringify(dev) };
}
// 'Room 2, 3 and 4' for names that only differ in their number, 'A and B' for others, '6 rooms' from the fifth on. Pure.
function twinNames(names) {
  if (names.length > 4) return names.length + ' rooms';
  const m = names.map((x) => /^(.*\D)(\d+)$/.exec(x)), one = m.every((x) => x && x[1] === m[0][1]), l = one ? names.map((x, i) => (i ? m[i][2] : x)) : names;
  return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
}
// 'camera' for one device added, 'cameras' for two of a kind, 'devices' for others. Pure.
function twinDevs(add, name) { const k = add.map((x) => x.kind); return k.length === 1 ? name(k[0]).toLowerCase() : k.every((x) => x === k[0]) ? name(k[0]).toLowerCase() + 's' : 'devices'; }
// a room that was made like one of another kind, and is still called after what it was: the name it could have ('' : it keeps its own). Only names with a number
// are offered: a name somebody thought of stays. Pure.
function twinCall(name, from, all, next) { const q = (s) => (/^(.*\D)\s*\d+$/.exec(String(s).trim()) || [])[1], a = q(name), b = q(from); return a && b && a.trim().toLowerCase() !== b.trim().toLowerCase() ? next(all) : ''; }
// the question and its yes: what is going to happen, and to which rooms (pens: false when only devices were changed). Pure.
function twinAsk(a, names, from, name) { return a.add ? 'Add the ' + twinDevs(a.add, name) + ' in ' + names + ' too?' : 'Give ' + names + ' the ' + (a.pens === false ? 'devices' : 'pens' + (a.xs && a.xs.some((x) => x.dev) ? ' and devices' : '')) + ' of ' + from + ' too?'; }
function twinYes(a, one) { return a.add ? (a.add.length === 1 ? 'Add it there too' : 'Add them there too') : one ? 'Change it' : 'Change them'; }
// the room a new, empty one was put beside to go on its row: one with pens, on the same side, as large and turned the same way. f and the f of each room: its box
// in m, k: the side of its door. Gives its id or ''. Pure.
function twinBeside(f, k, rs) {
  const near = (a, b) => Math.abs(a - b) < 0.3, c = rs.filter((q) => q.pens && q.k === k && near(q.f.x1 - q.f.x0, f.x1 - f.x0) && near(q.f.z1 - q.f.z0, f.z1 - f.z0) && (k % 2 ? near(q.f.x0, f.x0) : near(q.f.z0, f.z0)))
    .map((q) => ({ id: q.id, d: k % 2 ? Math.max(q.f.z0 - f.z1, f.z0 - q.f.z1) : Math.max(q.f.x0 - f.x1, f.x0 - q.f.x1) })).filter((q) => q.d > -0.1 && q.d < 6).sort((a, b) => a.d - b.d)[0]; return c ? c.id : '';
}
Object.assign(Component.prototype, {
  // the new room in hand goes on a row: the room beside it, which it can be the same as with one click
  twBeside(r) { if (!r || !r.at || !this.flBare(r)) return null; const id = twinBeside(this.fp(r), this.flFacing(r), this.M().rooms.filter((q) => q.at && q.id !== r.id).map((q) => ({ id: q.id, f: this.fp(q), k: this.flFacing(q), pens: !this.flBare(q) }))); return id ? this.roomById(id) : null; },
  // the next free name after a room's own (Weaner 6 after Weaner 5), free on the whole farm and not only in its section
  twNextName(s) { return this.E.nextRoomNames({ rooms: this.M().rooms.map((x) => ({ name: x.name, section: 'a' })) }, 'a', s, 1)[0]; },
  // (it comes into the section of that room too, as a copy of it does)
  twAsBeside() {
    const r = this.flRoom(), s = this.twBeside(r); if (!s) return; const nn = /^room \d+$/i.test(r.name) ? this.twNextName(s) : '', z = (q) => (this.zoneOfRoom(q) || {}).id || '';
    const res = this.twDo([{ op: 'like_room', room: r.id, from: s.id, push: true, devices: 'keep' }].concat(!r.section && s.section && z(r) === z(s) ? [{ op: 'set_room', room: r.id, section: s.section }] : [], nn ? [{ op: 'rename', room: r.id, name: nn }] : []), 'Make it the same as ' + s.name);
    if (res && res.problems.length) this.flMsg(res.problems[0]); else if (res) this.flMsg(this.roomById(r.id).name + ' has the pens of ' + s.name, true); this.flBump();
  },
  twSee(r) { return twinSee(r, r && this.Dv().room[r.id]); },
  // a room is opened: which rooms are the same as it now
  twEnter() {
    const u = this.ui(), r = u.vm === 'edit' && u.view === 'room' && u.roomId ? this.roomById(u.roomId) : null; this.twAsk = null; this.twIn = null; if (!r || !r.at || !this.E) return;
    const s = this.twSee(r), drs = this.E.doorsOf(r); this.twIn = { id: r.id, see: s, past: this.hist ? this.hist.past.length : 0, devs: (r.devices || []).map((x) => x.id), twins: s.pens ? this.M().rooms.filter((q) => q !== r && q.at).map((q) => ({ q: q, x: this.twSee(q) })).filter((t) => t.x.pens === s.pens).map((t) => ({ id: t.q.id, doors: this.E.doorsOf(t.q) === drs, dev: t.x.dev === s.dev })) : [] };
  },
  // it is left: is it different from them now?
  twLeave() {
    const t = this.twIn, r = t && this.roomById(t.id); this.twIn = null; if (!r || !t.twins.length || (this.hist && this.hist.past.length < t.past)) return; // (gone back to before the room was opened: that is no change to pass on)
    const s = this.twSee(r), pens = s.pens !== t.see.pens, dev = s.dev !== t.see.dev; if (!s.pens || (!pens && !dev)) return;
    // (devices added, and the pens as they were: the other rooms can have them too, whatever hangs there already)
    const add = !pens && dev ? (r.devices || []).filter((x) => t.devs.indexOf(x.id) < 0).map((x) => { const y = Object.assign({}, x, { op: 'add_device' }); delete y.id; delete y.code; return y; }) : [], gone = t.devs.some((k) => !(r.devices || []).some((x) => x.id === k));
    const xs = t.twins.filter((q) => { const x = this.roomById(q.id), w = x && this.twSee(x); return w && w.pens === t.see.pens && (pens || (add.length && !gone) || (q.dev && w.dev === t.see.dev)); }).filter((q) => !(this.twNo && this.twNo.has(q.id))).map((q) => Object.assign({}, q, { dev: dev && q.dev, add: add.length && !gone ? add : null })); if (!xs.length) return;
    this.checkpoint(); this.twAsk = { id: r.id, xs: xs, pens: pens, add: add.length && !gone ? add : null, h: this.hist && this.hist.cur };
  },
  // the rooms that could be made like this one: the ones that were the same when it was opened, and the ones of the same name with another number
  twOthers(r) {
    const s = this.twSee(r), base = (x) => String(x.name).replace(/\s*\d+[a-z]?$/i, '').toLowerCase(), t = this.twIn && this.twIn.id === r.id ? this.twIn.twins : []; if (!s.pens || !r.at) return [];
    return this.M().rooms.filter((q) => q !== r && q.at && !this.flBare(q) && (base(q) === base(r) || t.some((x) => x.id === q.id)) && (this.twSee(q).pens !== s.pens || this.twSee(q).dev !== s.dev));
  },
  twMakeStart() {
    const r = this.flRoom(), xs = r ? this.twOthers(r) : []; if (!xs.length) return; const t = this.twIn ? this.twIn.twins : []; this.twIn = null; this.flClearAll(); this.goScope('', ''); this.checkpoint();
    this.twAsk = { id: r.id, make: true, xs: xs.map((q) => ({ id: q.id, doors: !!(t.find((x) => x.id === q.id) || {}).doors, dev: 'keep' })), add: null, h: this.hist && this.hist.cur }; this.dirty = true;
  },
  // a room one said no for is not asked about again, also after Done and back in ("Make other rooms like this" is always there)
  twLeft(id) { (this.twNo || (this.twNo = new Set())).add(id); },
  twGo() {
    let a = this.twAsk; this.twAsk = null; if (!a) return; if (!a.make) a.xs.forEach((x) => { if (x.off) this.twLeft(x.id); }); a = Object.assign({}, a, { xs: a.xs.filter((x) => !x.off) }); if (!a.xs.length) return; const nm = twinNames(a.xs.map((x) => this.roomById(x.id).name));
    const res = a.add ? this.twDo([].concat.apply([], a.xs.map((x) => a.add.map((y) => Object.assign({}, y, { room: x.id })))), 'Add devices to ' + nm) : this.twDo(a.xs.map((x) => ({ op: 'like_room', room: x.id, from: a.id, push: true, doors: x.doors, devices: x.dev })), 'Change ' + nm + ' too'); if (!res) return;
    if (res.problems.length < a.xs.length) this.showToast(res.problems.length ? res.problems[0] : a.add ? nm + (a.xs.length > 1 ? ' have ' : ' has ') + (a.add.length > 1 ? 'them' : 'it') + ' too' : nm + (a.xs.length > 1 ? ' are' : ' is') + ' the same as ' + this.roomById(a.id).name + ' now');
  },
  // ----- the same inside one room (round 32): one row of a room was changed, and another row was like it until then -----
  lnSig(l) { return (l.runs || []).length ? JSON.stringify([l.runs.map((u) => [u.type, u.n, u.gap || 0, u.pattern || '']), l.pattern || '']) : ''; },
  lnEnter(sel) { const r = this.flRoom(), L = r && (r.lanes || []), me = L && sel && L[sel.lane], s = me ? this.lnSig(me) : ''; this.lnIn = s && !me.inline ? { room: r.id, lane: sel.lane, sig: s, past: this.hist ? this.hist.past.length : 0, twins: L.map((l, i) => i).filter((i) => i !== sel.lane && !L[i].inline && this.lnSig(L[i]) === s), n: L.length } : this.lnIn && sel && r && this.lnIn.room === r.id && this.lnIn.lane === sel.lane ? this.lnIn : null; },
  // the row is left (sel: what is picked next): the rows that could follow, or null
  lnLeave(sel) {
    const t = this.lnIn, r = this.flRoom(); if (!t || !r || r.id !== t.room) { this.lnIn = null; return null; } if (sel && sel.lane === t.lane) return null; this.lnIn = null;
    const L = r.lanes || [], me = L[t.lane]; if (!me || L.length !== t.n || !t.twins.length || (this.hist && this.hist.past.length < t.past)) return null; const s = this.lnSig(me); if (!s || s === t.sig) return null;
    const xs = t.twins.filter((i) => this.lnSig(L[i]) === t.sig && !(this.lnNo && this.lnNo.has(r.id + ':' + i))); return xs.length ? { room: r.id, from: t.lane, xs: xs } : null;
  },
  lnAsk(q) {
    const F = this.FL, r = this.flRoom(); if (!F || !r || r.id !== q.room || F.msg) return; const g = this.flGeom(), nm = q.xs.map((i) => g.lanes[i].name), one = nm.length === 1, all = one ? nm[0] : nm.slice(0, -1).join(', ') + ' and ' + nm[nm.length - 1];
    this.flMsg('Give ' + (one ? 'lane ' : 'lanes ') + all + ' the pens of lane ' + g.lanes[q.from].name + ' too?', true);
    F.msgAct = { no: 'No', tx: one ? 'Change it' : 'Change them', left: () => { this.lnNo = this.lnNo || new Set(); q.xs.forEach((i) => this.lnNo.add(r.id + ':' + i)); }, go: () => { const from = g.lanes[q.from].name, res = this.flop(q.xs.map((i) => ({ op: 'fill_lane', room: r.id, lane: i, like: from, over: true })), 'Change ' + (one ? 'lane ' : 'lanes ') + all + ' too'); if (!res.problems.length && !F.msg) this.flMsg((one ? 'Lane ' : 'Lanes ') + all + (one ? ' is' : ' are') + ' like lane ' + from + ' now', true); if (this.FL.sel) this.lnEnter(this.FL.sel); this.flBump(); } };
  },
  // one step: the operations, then the paths of the farm follow
  twDo(ops, label) {
    this.checkpoint(); this.say(label); const doors0 = this.flDrawn() ? this.pathOld() : null, res = this.op(ops); if (res.problems.length && res.problems.length === ops.length) return res;
    this.sync([...new Set(ops.map((o) => o.room))]); if (doors0) this.pathsMoved(doors0); this.pathFollow(); this.sync(); this.say(label); this.checkpoint(); this.dirty = true; return res;
  },
  // Room details, "Make this like another room": the whole farm, and a click on the room it is to be like
  twPickStart() { const r = this.flRoom(); if (!r) return; const was = this.twIn; this.twIn = null; this.flClearAll(); this.goScope('', ''); this.twPick = { id: r.id, over: '', was: was }; this.dirty = true; },
  twPickEnd(to) {
    const p = this.twPick; this.twPick = null; this.dirty = true; if (!p || !this.roomById(p.id)) return; const src = to && this.roomById(to), r = this.roomById(p.id), left = src ? [...new Set((r.devices || []).map((x) => x.kind))].filter((k) => !(src.devices || []).some((x) => x.kind === k)) : [];
    const res = src ? this.twDo([{ op: 'like_room', room: r.id, from: src.id, push: true, devices: 'keep' }], 'Make ' + r.name + ' like ' + src.name) : null;
    this.goRoom(r.id); if (!src && p.was) { this.twEnter(); this.twIn = p.was; } const nn = src && res && !res.problems.length ? twinCall(r.name, src.name, this.M().rooms.map((x) => x.name), (ns) => this.E.nextRoomNames({ rooms: ns.map((x) => ({ name: x, section: 'a' })) }, 'a', src, 1)[0]) : '';
    if (nn) { this.flMsg(r.name + ' is like ' + src.name + ' now', true); this.FL.msgAct = { far: true, no: 'Keep the name', tx: 'Call it ' + nn, go: () => { this.flop({ op: 'rename', room: r.id, name: nn }, 'Call it ' + nn); this.flBump(); } }; } else if (src && res && !res.problems.length) this.flMsg(r.name + ' is the same as ' + src.name + ' now' + (left.length ? ' · its ' + (left.length === 1 ? this.flDevName(left[0]).toLowerCase() + ' stay' + (/s$/.test(this.flDevName(left[0])) ? '' : 's') : 'other devices stay') : ''), true); else if (res && res.problems.length) this.flMsg(res.problems[0]);
  },
  twAt(e) {
    const tag = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest && x.closest('[data-k^="room"]')).find(Boolean), L = tag && [...this.labels.values()].find((l) => l.el === tag), q = this.pathGround(e);
    const r = (L && L.roomId && this.roomById(L.roomId)) || (q && this.M().rooms.find((x) => x.at && this.inside(this.fp(x), q.x, q.z))); return r && r.id !== this.twPick.id && !this.flBare(r) ? r.id : '';
  },
  // drawn with every frame that changes it: the outlines of the rooms meant, and the line at the bottom with its buttons
  twTick(u) {
    if (this.twIn && (u.vm !== 'edit' || u.view !== 'room' || u.roomId !== this.twIn.id)) { if (u.vm === 'edit' && u.view === 'farm') this.twLeave(); else this.twIn = null; }
    if (this.twPick && (u.vm !== 'edit' || u.view !== 'farm' || !this.roomById(this.twPick.id))) this.twPick = null;
    if (!this.twIn && u.vm === 'edit' && u.view === 'room' && u.mode !== 'intro' && this.E && this.rooms && this.rooms.length) this.twEnter();
    const a = this.twAsk; if (a && (u.vm !== 'edit' || u.view !== 'farm' || u.tool || u.toast || this.plc || this.pathSel || this.pathDraw || (this.hist && this.hist.cur !== a.h))) this.twAsk = null;
    const on = this.twAsk || this.twPick; if (!on && !this.twSig) return; if (!this.ovEl) return;
    if (!this.twEl || !this.twEl.isConnected) {
      const el = document.createElement('div'); el.setAttribute('data-twins', '1'); el.style.cssText = 'position:absolute; inset:0; z-index:6; pointer-events:none; font-family:\'Geist\', system-ui, sans-serif; color:#20291F';
      el.innerHTML = '<div data-twground style="position:absolute; inset:0; cursor:pointer; display:none"></div><svg style="position:absolute; left:0; top:0; width:100%; height:100%; overflow:visible; pointer-events:none" aria-hidden="true"></svg><div data-twline role="status" style="position:absolute; left:312px; right:312px; bottom:24px; display:flex; justify-content:center"></div>';
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tw]'); if (b) { e.stopPropagation(); const k = b.getAttribute('data-tw'); if (k === 'go') this.twGo(); else if (k === 'no') { if (this.twAsk && !this.twAsk.make) this.twAsk.xs.forEach((q) => this.twLeft(q.id)); this.twAsk = null; this.dirty = true; } else if (k === 'cancel') this.twPickEnd(''); return; }
        const pg = this.twAsk && e.target.closest('[data-twroom]'); if (pg) { e.stopPropagation(); const x = this.twAsk.xs.find((q) => q.id === pg.getAttribute('data-twroom')); if (x) x.off = !x.off; if (this.twAsk.xs.every((q) => q.off)) this.twAsk = null; this.dirty = true; return; }
        if (this.twPick) { const id = this.twAt(e); if (id) this.twPickEnd(id); }
      });
      el.addEventListener('pointermove', (e) => { if (!this.twPick) return; const id = e.target.closest('[data-twline]') ? '' : this.twAt(e); if (id !== this.twPick.over) { this.twPick.over = id; this.dirty = true; } });
      el.addEventListener('wheel', (e) => { if (this.h) this.h.wheel(e); }, { passive: false }); // (the event itself: a copy of it has lost what tells a mouse from a trackpad)
      this.ovEl.parentNode.appendChild(el); this.twEl = el; this.twSig = this.twCam = '';
    }
    this.twEl.style.visibility = this.seatS ? 'hidden' : ''; // (a room is in the hand: only the line about it stands there)
    const el = this.twEl, p = this.twPick, xs = this.twAsk ? this.twAsk.xs : [], many = xs.length > 1, all = this.twAsk ? xs.map((x) => x.id) : p ? [p.id].concat(p.over || []) : [], offs = xs.filter((x) => x.off).map((x) => x.id), ids = all.filter((x) => offs.indexOf(x) < 0);
    const sig = this.twAsk ? 'a' + ids.join() + '/' + offs.join() : p ? 'p' + ids.join() : '';
    if (sig !== this.twSig) {
      this.twSig = sig; this.twCam = null;
      const b = (k, t, dark) => '<button type="button" data-tw="' + k + '" style="pointer-events:auto; height:44px; padding:0 14px; border:0; border-radius:12px; background:' + (dark ? '#20291F' : '#F3F4EF') + '; color:' + (dark ? '#fff' : '#20291F') + '; font:inherit; font-size:14px; font-weight:600; cursor:pointer; white-space:nowrap">' + t + '</button>', esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const box = (t, r) => '<div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 16px; display:flex; align-items:center; gap:10px; font-size:14px; font-weight:500; white-space:nowrap">' + t + r + '</div>';
      this.twHtml = this.twAsk ? box('<span>' + esc(twinAsk(this.twAsk, twinNames(ids.map((i) => this.roomById(i).name)), this.roomById(this.twAsk.id).name, (k) => this.flDevName(k))) + (many ? '<span style="font-weight:400; color:#6B7566"> · click a room to leave it out</span>' : '') + '</span>', b('no', this.twAsk.make ? 'Cancel' : 'No') + b('go', twinYes(this.twAsk, ids.length === 1), 1)) : p ? box(this.gdLine('click', 'Click the room that ' + esc(this.roomById(p.id).name) + ' should be like'), b('cancel', 'Cancel')) : '';
      el.querySelector('[data-twground]').style.display = p ? 'block' : 'none'; el.querySelector('[data-twground]').style.pointerEvents = p ? 'auto' : 'none';
    }
    // (a long one starts beside the 3D and Plan buttons, not under them)
    { const q = this.gdSpot(this.twHtml || '', 312, 312, false), ln = el.querySelector('[data-twline]'), k = q.css + q.html; if (k !== this.twLn || !ln.firstChild !== !q.html) { this.twLn = k; ln.style.cssText = 'position:absolute; display:flex; justify-content:center; ' + q.css; ln.innerHTML = q.html; } }
    const cs = sig && sig + this.pathCamSig(); if (cs === this.twCam) return; this.twCam = cs;
    const b0 = el.getBoundingClientRect(), poly = (id) => { const f = this.fp(this.roomById(id)); return [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map((q) => { const s = this.pathScr(q[0], q[1]); return Math.round(s.x - b0.left) + ',' + Math.round(s.y - b0.top); }).join(' '); };
    el.querySelector('svg').innerHTML = all.map((id) => { const own = (p && id === p.id) || offs.indexOf(id) >= 0; return '<polygon ' + (many ? 'data-twroom="' + id + '" role="button" aria-label="' + (own ? 'Take ' : 'Leave ') + String(this.roomById(id).name).replace(/[&<"]/g, ' ') + (own ? ' in' : ' out') + '" style="pointer-events:all; cursor:pointer" ' : '') + 'points="' + poly(id) + '" fill="rgba(46,125,87,' + (own ? 0 : 0.16) + ')" stroke="#2E7D57" stroke-width="2.5" stroke-linejoin="round"' + (own ? ' stroke-dasharray="7 6"' : '') + '/>'; }).join('');
  }
});
