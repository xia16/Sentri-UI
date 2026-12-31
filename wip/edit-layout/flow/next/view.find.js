// view.find.js: search in View. Pasted after view.devs.js by tools/r9_view_patch.cjs.
//  - One button in the bar opens one card with one field. It finds zones, sections, rooms, lanes, pens, pigs by their ID and devices by kind or code.
//  - What it knows is read from the layout and from the pigs on the map when the card is opened, so a room that was renamed a moment ago has its new name.
//  - What is chosen is opened by the same calls as a click on the map, so its card is the same one.
//  - The card lies over the one that was open. Closed without a choice, that one is back as it was.
const FD_MAX = 8;
// lower case, without accents, and full-width letters and digits as plain ones
const fdNorm = (s) => String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fdWords = (s) => fdNorm(s).match(/\p{L}+|\p{N}+/gu) || [];
const fdBare = (s) => fdNorm(s).replace(/[^\p{L}\p{N}]/gu, '');
// what was typed, in up to three ways: as it stands, 'B 14' as B14, and 'G2B14' as G2 B14. Pure.
function fdAsk(q) {
  const raw = fdNorm(q).replace(/(^|[^\p{L}])(pens?|crates?|stalls?)(?=\d)/gu, '$1$2 ').split(/[\s,;/|\u00b7]+/).map(fdBare).filter(Boolean), join = [];
  raw.forEach((t) => { const p = join[join.length - 1]; if (p && /^\p{L}{1,3}$/u.test(p) && /^\d+$/.test(t)) join[join.length - 1] = p + t; else join.push(t); });
  const cut = raw.flatMap((t) => t.match(/\p{L}{4,}|\p{L}{1,3}\d+|\d+|\p{L}+/gu) || [t]), had = {};
  return [raw, join, cut].filter((l) => { const k = l.join(' '); return k && !had[k] && (had[k] = 1); });
}
// the short ways to write the name of a room: Farrowing Room 2 is FR2, F2 and Farrowing2. Pure.
function fdShort(name) {
  const w = fdWords(name), n = w.filter((x) => /^\d/.test(x)).join(''), l = w.filter((x) => !/^\d/.test(x)); if (!l.length) return [];
  return [...new Set((n ? [l.map((x) => x[0]).join('') + n, l[0][0] + n] : []).concat(l.length + (n ? 1 : 0) > 1 ? [w.join('')] : []))];
}
// one word that was typed against one word of a name: 0 the same, 1 its beginning, 2 a part of it, 9 no
const fdWord = (t, a) => { if (a === t) return 0; if (/^\d+$/.test(t)) return a.startsWith(t) ? 1 : 9; const u = t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t; return a.startsWith(u) ? 1 : t.length > 1 && a.includes(t) ? 2 : 9; };
// against an ID or a code: all of it, its last digits, its first ones, and any three in a row
const fdId = (t, a) => { if (a === t) return 0; if (!/^\d+$/.test(t)) return t.length < 2 || !a.startsWith(t) ? 9 : 1; if (a.replace(/\D/g, '') === t) return 0.5; return t.length < 3 ? 9 : a.endsWith(t) ? 0.6 : a.startsWith(t) ? 1 : a.includes(t) ? 2 : 9; };
// How well a thing fits what was typed: null, or [weak, score], the lower the better. Every word has to be found in it: in its own name (own, or ids), in where it is
// (at: whole numbers, begun words; far: the names of its section and zone, whose number counts only behind their own word), or as the word for its kind (gen); and one
// of them in its own name, or it only comes last. Pure.
function fdFit(it, T) {
  let s = 0, own = 0, gen = 0, lane = 0, hit = 0; const used = new Set(), dig = /\d/;
  for (let j = 0; j < T.length; j++) {
    const t = T[j], p = T[j - 1], num = /^\d+$/.test(t), one = /^\p{L}$/u.test(t), by = p || (T[1] && !dig.test(T[2] || '') ? T[1] : ''); let b = 9, w = -1;
    // (Camera 2, pen 14, crate 14: a number beside its name is its own, not the room's)
    if (num && it.nth && by && it.own.some((a) => fdWord(by, a) < 2)) { if (t !== it.nth) return null; continue; }
    if (num && it.num && by.length > 2 && it.gen.some((a) => fdWord(by, a) < 2)) { if (t !== it.num) return null; own++; hit = 1; continue; }
    // (lane B 14: the word is there for the pen, as long as its number is too)
    if (it.num && /^(lane|row)s?$/.test(t)) { lane = 1; continue; }
    // (one letter is not yet the code of a room: they all begin with that of their zone. And one or two do not say yet what is the matter with a pig: room g is not slow to get up)
    it.own.forEach((a, i) => { if ((one && i === it.cd) || (it.pig && t.length < 3)) return; const m = fdWord(t, a); if (m < b) { b = m; w = i; } }); (it.ids || []).forEach((a) => { const m = fdId(t, a); if (m < b) { b = m; w = -1; } });
    // (its bare number: alone, or beside the number of its room, as in Gestation 2 14)
    if (b > 2 && it.num === t && (T.length === 1 || (j ? /\d$/.test(p) : T.slice(1).some((x) => dig.test(x))))) { b = 2; hit = 1; }
    if (b <= 2) { own++; if (!b) hit = 1; s = Math.max(s, b); if (w >= 0) used.add(w); continue; }
    // (a single letter behind the word for a place is its name: lane z is not any lane in some zone)
    if (one && p && /^(lane|row|room|pen|section|zone)s?$/.test(p)) return null;
    if (it.at.some((a) => (/\d/.test(t) ? a === t : fdWord(t, a) < 2 && !(one && a === 'zone'))) || (p && num && (it.far || []).some((n) => n.indexOf(t) >= 0 && n.some((a) => !/\d/.test(a) && fdWord(p, a) < 2)))) { s += 0.05; continue; }
    // (the name of a room comes before the word for a kind: crate a7, in Crate house 9)
    if (t.length > 2 && it.gen.some((a) => fdWord(t, a) < 2)) { gen++; s += 0.06; continue; }
    return null;
  }
  if (lane && !hit) return null; if (!own) return gen ? [1, 3] : null;
  // (Gestation is the section of that name before it is Gestation 1)
  if (it.n && used.size < it.n && ![...used].some((i) => i >= it.n)) s += 0.3;
  return [s >= 2 ? 1 : 0, s];
}
// the things that fit, best first: what is in the room one is in, or in the zone or section one looks at, comes before the rest. here: { rid, sec, zone }. Pure.
function fdSearch(items, q, here) {
  const ways = fdAsk(q), out = []; if (!ways.length) return { list: [], n: 0 }; here = here || {};
  const own = (it) => (here.rid ? it.rid === here.rid : here.sec ? it.sec === here.sec : here.zone ? it.zone === here.zone : false), near = (it) => (here.rid && here.sec && it.sec === here.sec ? 0 : 1);
  items.forEach((it, i) => { let f = null; ways.forEach((T) => { const r = fdFit(it, T); if (r && (!f || r[0] < f[0] || (r[0] === f[0] && r[1] < f[1]))) f = r; }); if (f) out.push({ it: it, k: [f[0], own(it) ? 0 : 1, Math.round(f[1] * 100), near(it), it.o, i] }); });
  out.sort((a, b) => { for (let i = 0; i < a.k.length; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; });
  return { list: out.slice(0, FD_MAX).map((x) => x.it), n: out.length };
}
Object.assign(Component.prototype, {
  fdOn() { return this.ovS().panel === 'find' && this.ovOn(); },
  // the card that is open, or lies under the search: the map stays where it is for that one
  fdPane() { const O = this.ovS(), l = O.hist; return O.panel === 'find' ? (l.length ? l[l.length - 1].panel : '') : O.panel; },
  fdPlace(u) { return [u.view, u.zoneId, u.secId, u.roomId].join('/'); },
  // everything that can be found, in the order of the farm. k: its kind, o: the order of the kinds, name and sub: what its row says
  fdItems() {
    const M = this.M(), D = this.Dv(), P = this.IP, had = this.fdIx; if (had && had.M === M && had.D === D && had.P === P) return had.l;
    const l = [], by = new Intl.Collator('en', { numeric: true }), sorted = (a) => a.slice().sort((x, y) => by.compare(x.name || '', y.name || '')), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), plain = (w) => !/^\d/.test(w);
    const add = (k, o, name, sub, own, x) => l.push(Object.assign({ k: k, o: o, name: name, sub: sub, own: own, at: [], gen: [] }, x)), named = (n) => ({ own: fdWords(n).concat(fdShort(n)), n: fdWords(n).length });
    sorted(M.zones).forEach((z) => add('zone', 0, z.name, 'Zone', [], Object.assign(named(z.name), { id: z.id, zone: z.id, gen: ['zone'] })));
    sorted(M.sections).forEach((s) => { const z = this.zoneById(s.zone); add('sec', 1, s.name, 'Section' + (z ? ' \u00b7 ' + z.name : ''), [], Object.assign(named(s.name), { id: s.id, sec: s.id, zone: s.zone || '', at: z ? fdWords(z.name).filter(plain) : [], far: z ? [fdWords(z.name)] : [], gen: ['section'] })); });
    const twice = {}; M.rooms.forEach((r) => { twice[r.name] = (twice[r.name] || 0) + 1; });
    // (a pen is also called what its type is: a crate, a stall)
    const nouns = {}, noun = (id) => nouns[id] || (nouns[id] = fdWords((M.types.find((t) => t.id === id) || {}).name).filter((w) => /^(crate|stall)s?$/.test(w)));
    const later = { lane: [], pen: [], pig: [], dev: [] };
    sorted(M.rooms).forEach((r) => {
      const dv = D.room[r.id]; if (!dv) return; const s = this.secById(r.section), zid = this.zoneOfRoom(r), z = this.zoneById(zid), up = s ? s.name : z ? z.name : '', me = { rid: r.id, sec: r.section || '', zone: zid || '' };
      const far = [s, z].filter(Boolean).map((q) => fdWords(q.name)), around = far.flat().filter(plain), at = fdWords(r.name).concat(fdShort(r.name), around, 'room'), where = r.name + (twice[r.name] > 1 && up ? ', ' + up : '');
      add('room', 2, r.name, 'Room' + (up ? ' \u00b7 ' + up : ''), [], Object.assign(named(r.name), me, { id: r.id, at: around, far: far, gen: ['room'] })); { const q = l[l.length - 1]; q.cd = q.own.push(fdBare(dv.code)) - 1; }
      const nm = this.E.rowNames(r); nm.forEach((n, i) => { if (nm.indexOf(n) === i && !this.rowSpace(r, i)) later.lane.push(Object.assign({ k: 'lane', o: 3, name: this.vlName(r, i), sub: where, own: [fdBare(n)], at: at, far: far, gen: ['lane', 'row'], i: i }, me)); });
      // (a space is found by its name: it opens its own card, or that of the lane it stands in)
      (dv.spaces || []).forEach((q) => later.lane.push(Object.assign({ k: 'lane', o: 3, sub: where + (this.rowSpace(r, q.lane) ? '' : ' \u00b7 ' + this.vlName(r, q.lane)), at: at, far: far, gen: ['space'], i: q.lane }, named(q.name), { name: q.name }, me)));
      const cells = this.vdCells(r.id); dv.pens.concat(dv.drawn || []).forEach((p) => {
        const key = fdBare(p.code), c = cells[p.code]; later.pen.push(Object.assign({ k: 'pen', o: 4, name: 'Pen ' + p.code, sub: where, own: [key], num: (/\d+$/.exec(key) || [''])[0], at: at, far: far, gen: ['pen'].concat(noun(p.type)), code: p.code }, me)); if (!c || !c.kind) return;
        const w = pigKind(c), pig = (id, why) => { if (id) later.pig.push(Object.assign({ k: 'pig', o: 5, name: String(id), sub: (why ? cap(why) : cap(w.one)) + ' \u00b7 ' + p.code + ' \u00b7 ' + where, own: why ? fdWords(why).filter((x) => x.length > 2 && plain(x) && !/^(day|the|pen|few|two|sows?|pigs?)$/.test(x)) : [] /* (lame, cough: what is the matter with her is a way to find her) */, ids: [fdBare(id)], at: at.concat(key), far: far, gen: [w.one, 'pig'], code: p.code, pig: String(id) }, me)); };
        // (the very pigs that stand up when the pen is opened, and the number her card has)
        if (this.gpGroupCell(r.id, p.code)) this.gpPeople(r.id, p.code).forEach((q) => pig(q.id, q.st ? q.why : '')); else pig(c.tag || String(200000 + (this.hs(r.id + (c.was || p.code)) % 9999)), c.flag ? c.flag.pig || c.flag.why : '');
      });
      const more = { temp: ['temperature', 'sensor'], nh3: ['nh3', 'sensor'], feeder: ['feeder'], water: ['drinkers'], climate: ['controller'], fan: ['ventilation'] };
      this.vdAll(r.id).forEach((d) => { const n = d.name, no = (/ (\d+)$/.exec(n) || [])[1] || ''; later.dev.push(Object.assign({ k: 'dev', o: 6, name: n, sub: where + ' \u00b7 ' + this.vdWhere(d), own: fdWords(n).filter((w) => !/^\d/.test(w)).concat(more[d.kind] || []), ids: d.code ? [fdBare(d.code)] : [], nth: no, at: at, far: far, gen: ['device'], id: d.id }, me)); });
    });
    const all = l.concat(later.lane, later.pen, later.pig, later.dev); this.fdIx = { M: M, D: D, P: P, l: all }; return all;
  },
  // ---------- the card ----------
  fdOpen() {
    const O = this.ovS(), u = this.ui(); this.fdIx = null; this.tipHide();
    // (a camera's picture lies in the card that goes under)
    const cam = u.icam ? { dev: O.dev, icam: u.icam } : null; if (cam) { O.dev = ''; O.devShow = ''; this.put({ icam: null }); this.syncCamVis(); }
    if (O.panel) this.ovPush(); else O.hist = []; O.fd = { q: '', i: 0, at: this.fdPlace(u), fresh: true, cam: cam }; this.fdL = { list: [], n: 0 }; this.ovSet({ panel: 'find', pop: '' });
  },
  // what was open before is there again
  fdClose(quiet) { const O = this.ovS(); if (O.panel !== 'find') return; const was = O.hist.pop(), cam = O.fd && O.fd.cam; O.fd = null; this.fdIx = null; this.fdL = null; Object.assign(O, was || { panel: '' }); if (quiet) return; if (cam) { O.dev = cam.dev; this.put({ icam: cam.icam }); this.syncCamVis(); } this.gpEscT = this.ovEscT = performance.now(); this.ovPaint(); },
  // (somewhere else by another way, the chat or a task: the card goes)
  fdSync(u) { const O = this.ovS(); if (O.panel === 'find' && (!O.fd || O.fd.at !== this.fdPlace(u))) this.fdClose(true); },
  fdHtml() {
    const H = OVH, K = H.K;
    return '<div data-find="1" style="display: flex; align-items: center; gap: 4px;"><label style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 12px; box-sizing: border-box; border-radius: 12px; background: #fff; border: 1px solid ' + K.line + ';"><span style="display: inline-flex; color: ' + K.muted + ';">' + H.icon(this.fdIcon, 16) + '</span>' +
      '<input data-findin="1" type="text" role="combobox" aria-expanded="false" aria-controls="fdlist" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Search the farm" placeholder="Room, pen, pig or code" style="flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 14px; color: ' + K.ink + ';"></label>' +
      '<button type="button"' + H.A('close') + ' aria-label="Close the search" title="Close" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin-right: -10px; flex: none; border: 0; background: transparent; color: ' + K.muted + '; cursor: pointer; padding: 0;">' + H.icon(H.I.x, 18) + '</button></div><div data-findlist="1"></div>';
  },
  fdIcon: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14Zm5 12 4 4',
  fdRows() {
    const H = OVH, K = H.K, O = this.ovS(), L = this.fdL, quiet = (t, pad) => '<div role="status" style="padding: ' + pad + '; font-size: 13px; line-height: 18px; color: ' + K.muted + ';">' + t + '</div>'; if (!L || !fdAsk(O.fd.q).length) return '';
    if (!L.n) return quiet('Nothing found', '12px 4px 0');
    const row = (x, i) => '<button type="button" id="fd-' + i + '" role="option" tabindex="-1" aria-selected="' + (i === O.fd.i) + '"' + H.A('fdgo:' + i) + ' style="' + H.st({ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', minHeight: '52px', padding: '7px 10px', boxSizing: 'border-box', border: 0, borderRadius: '10px', background: i === O.fd.i ? K.press : 'transparent', font: 'inherit', color: K.ink, cursor: 'pointer', textAlign: 'left' }) + '"><span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;">' + H.t(x.name, { fontWeight: 600, whiteSpace: 'normal', overflowWrap: 'anywhere' }) + '<span style="font-size: 12.5px; line-height: 17px; color: ' + K.muted + '; overflow-wrap: anywhere;">' + H.esc(x.sub) + '</span></span>' + H.icon(H.I.chev, 15, { color: K.muted }) + '</button>';
    return '<div style="height: 12px;"></div>' + H.card('<div role="listbox" id="fdlist" aria-label="Found">' + L.list.map(row).join('') + '</div>' + (L.n > L.list.length ? quiet((L.n - L.list.length).toLocaleString('en-GB') + ' more', '6px 10px 8px') : ''), { pad: '6px' });
  },
  // only the rows are drawn anew while one types: the field stays the same one
  fdDraw() {
    const O = this.ovS(), el = this.ovBody && this.ovBody.querySelector('[data-findlist]'), f = this.ovBody && this.ovBody.querySelector('[data-findin]'); if (!el || !f || !O.fd) return; el.innerHTML = this.fdRows(); this.dirty = true; // (the card grows: the names of the map step aside from it)
    const n = this.fdL ? this.fdL.list.length : 0; f.setAttribute('aria-expanded', String(n > 0)); if (n) f.setAttribute('aria-activedescendant', 'fd-' + O.fd.i); else f.removeAttribute('aria-activedescendant');
  },
  fdType(q) { const O = this.ovS(), u = this.ui(); if (!O.fd) return; O.fd.q = q; O.fd.i = 0; this.fdL = fdSearch(this.fdItems(), q, { rid: u.view === 'room' ? u.roomId : '', sec: u.secId, zone: u.zoneId }); this.fdDraw(); },
  fdMark(i) {
    const O = this.ovS(), n = this.fdL ? this.fdL.list.length : 0; if (!n || !O.fd) return; O.fd.i = Math.max(0, Math.min(n - 1, i)); const K = OVH.K; this.ovBody.querySelectorAll('[data-findlist] [role="option"]').forEach((b, k) => { b.style.background = k === O.fd.i ? K.press : 'transparent'; b.setAttribute('aria-selected', String(k === O.fd.i)); if (k === O.fd.i) b.scrollIntoView({ block: 'nearest' }); });
    const f = this.ovBody.querySelector('[data-findin]'); if (f) f.setAttribute('aria-activedescendant', 'fd-' + O.fd.i);
  },
  // the overlay is drawn anew around the card: what was typed, the cursor and the rows are put back (before: true just before it is)
  fdKeep(before) {
    const O = this.ovS(), f = this.ovBody.querySelector('[data-findin]'); if (before) { const c = document.activeElement; this.fdWas = !f ? null : c === f ? [f.selectionStart, f.selectionEnd] : this.ovBody.contains(c) ? [f.value.length, f.value.length] : null; return; } // (after 3D or Plan one types on)
    if (!f || !O.fd) return; f.value = O.fd.q; this.fdDraw(); if (O.fd.fresh || this.fdWas) { f.focus({ preventScroll: true }); if (this.fdWas && !O.fd.fresh) f.setSelectionRange(this.fdWas[0], this.fdWas[1]); O.fd.fresh = false; }
  },
  fdKeys(body) {
    const card = (e) => (this.fdOn() && e.target && e.target.closest && e.target.closest('[data-zone="panel"]')) || null, field = (e) => !!(e.target.getAttribute && e.target.getAttribute('data-findin'));
    body.addEventListener('input', (e) => { if (field(e)) this.fdType(e.target.value); });
    // (Enter while a word is still being put together, in Chinese for one, belongs to that word)
    body.addEventListener('keydown', (e) => { if (!field(e) || e.isComposing || e.keyCode === 229) return; const O = this.ovS(), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && O.fd) { e.preventDefault(); this.fdMark(O.fd.i + d); } else if (e.key === 'Enter' && O.fd) { e.preventDefault(); if (!e.repeat) this.fdGo(O.fd.i); } });
    // a press on the card leaves the cursor in the field, and the row under the hand is the one that is marked
    // (so does one on 3D, Plan and the zoom, which leave the card open)
    body.addEventListener('mousedown', (e) => { if ((card(e) && !field(e)) || (this.fdOn() && e.target.closest && e.target.closest('[data-a^="vw:"],[data-a="viewmenu"]'))) e.preventDefault(); });
    body.addEventListener('mousemove', (e) => { const c = card(e), r = c && e.target.closest('[role="option"]'), at = e.screenX + ',' + e.screenY, moved = this.fdXY !== at; this.fdXY = at; if (r && moved) { const i = +r.id.slice(3); if (i !== this.ovS().fd.i) this.fdMark(i); } });
    body.addEventListener('contextmenu', (e) => { if (card(e) && !field(e)) { e.preventDefault(); this.fdClose(); } });
    // the names on the map that answer a click themselves (a lane's letter, a device): the card is gone before they do
    if (this.fdOff) return; this.fdOff = (e) => { if (this.alive !== false && this.ovBody && this.labelsEl && this.fdOn() && this.labelsEl.contains(e.target)) { if (e.type === 'contextmenu') e.preventDefault(); this.fdClose(true); this.ovPaint(); } }; ['click', 'contextmenu'].forEach((k) => window.addEventListener(k, this.fdOff, true));
  },
  // a click on the map while the card is open: the card goes. true: that was all, because nothing was clicked that opens
  fdTap(e, d, pick, bare) {
    const right = d.btn !== 0 || e.ctrlKey; this.fdClose(true); this.ovPaint(); if (right) return true; if (d.letter || d.name) return false; // (a lane's letter, the name of a room beside this one: they open what they say)
    if (this.ui().view !== 'room') return !(d.kind === 'room' || (d.kind === 'patch' && !bare));
    const h = pick(e); return !((h && (h.pen || h.roomId)) || (this.gpS() && this.gpHitAt(e)));
  },
  // the clicks on the bar and the card. true: done here
  fdAct(k, v) {
    const O = this.ovS(); if (k === 'find') { if (O.panel === 'find') this.fdClose(); else this.fdOpen(); return true; }
    if (O.panel !== 'find') return false; if (k === 'fdgo') { this.fdGo(+v); return true; } if (k === 'close' || k === 'back') { this.fdClose(); return true; }
    // (3D, Plan and the zoom leave it open; any other button does what it does without it)
    if (['vw', 'viewmenu', 'noop'].indexOf(k) < 0) this.fdClose(true); return false;
  },
  // picking pens (Select, the heat lamps) and pens that are shown end here: what is picked goes with it, and the map is in 3D again when it was that before
  ovPickEnd() { const O = this.ovS(); if (O.selecting) this.ovAct('selcancel'); if (O.picking) this.ovAct('pickcancel'); if (O.showing) this.ovAct('showdone'); },
  // one leaves the room for another one (rid), or for a level above. Select goes on in the next room; what is only about this room ends
  ovLeave(rid) { const O = this.ovS(), u = this.ui(); if (u.view !== 'room' || !this.ovOn(u)) return; if (O.selecting && rid) { this.ovLost(); O.picked = []; } else this.ovPickEnd(); if (O.dev) { O.dev = ''; O.devShow = ''; } },
  // several pens were picked and are let go of by something that is no Cancel (Esc, Back, another room): that is said, and Undo picks them again
  ovLost() { const w = this.ovPicks(); if (w && w.O.picked.length > 1) this.ovLostSay(w); },
  // the pens that are being picked, with what they are picked for; null when there are none
  ovPicks() {
    const O = this.ovS(), rid = this.ui().roomId; if (!this.ovOn() || !(O.selecting || O.picking) || !(O.picked || []).length) return null; const w = { rid: rid, by: this.ovBeside(), saved: this.ovSaved, was: O.picked.map((c) => this.penFirst(rid)[c] || c), O: {} };
    ['selecting', 'picking', 'pickWhat', 'pickDev', 'pickPens', 'picked', 'off', 'lvl', 'actOff'].forEach((k) => { w.O[k] = O[k]; }); return w;
  },
  // the card that stands beside the picking: a task, a batch or a list
  ovBeside() { const O = this.ovS(), b = this.ui().bv; return !O.panel ? '' : b ? 'batch ' + b.id : O.panel + ' ' + O.tk; },
  // back from Edit layout: the pens that were picked are picked again, those that are still there, under the number they have now. From another place that is said, with Undo
  ovPicksOn(w) {
    if (!w.was) { this.ovLostSay(w); return; } const u = this.ui(), id = w.O.picking ? w.O.pickDev : '', d = id && this.vdAll(w.rid).find((x) => x.id === id), f = this.penFirst(w.rid), l = Object.keys(f).filter((c) => w.was.indexOf(f[c]) >= 0 && (!d || d.pens.indexOf(c) >= 0)); if (!l.length || (id && !d)) return;
    const n = Object.assign({}, w, { was: null, O: Object.assign({}, w.O, { picked: l, pickPens: d ? d.pens : null }) }); if (u.view === 'room' && u.roomId === w.rid) this.ovPickBack(n); else if (l.length > 1) this.ovLostSay(n);
  },
  ovLostSay(w) {
    // (as many as the bar said: Select counts the pens with somebody in them)
    const n = (w.O.selecting && w.O.picked.filter((c) => this.ovPigs(w.rid, c).length).length) || w.O.picked.length; if (n < 2) return;
    const t = this.ui().toast, keep = !!(t && t.keep); this.showToast((keep ? t.text + ' · ' : '') + n + ' pens no longer picked', false, true); this.put({ toast: Object.assign({}, this.ui().toast, { info: false, pick: w, keep: keep }) });
  },
  ovPickBack(w0) {
    const w = w0 || (this.ui().toast || {}).pick, O = this.ovS(); if (!w) return; if (!w0) { clearTimeout(this.toastT); this.put({ toast: null }); } O.picked = []; this.ovPickEnd(); if (this.gpS()) this.gpClose(true); this.vlDrop();
    // (the card that was there while they were picked, and is still open, stays; any other goes)
    if (!O.panel || this.ovBeside() !== w.by) { if (this.tkLive()) this.tkCollapse(); if (this.ui().bv) this.ovAct('close'); if (O.panel) this.ovAct('popclose'); O.panel = ''; O.hist = []; }
    if (this.ui().view !== 'room' || this.ui().roomId !== w.rid) this.goRoom(w.rid); this.ovPlanIn(); this.ovSaved = w.saved; Object.assign(O, w.O); this.ovPsel = O.picked.join(','); this.setSel(O.picked.slice()); this.ovPaint();
  },
  // go to what was chosen and pick it
  fdGo(i) {
    const x = this.fdL && this.fdL.list[i]; if (!x) return; const O = this.ovS(); this.fdClose(true); let u = this.ui(); const here = !!x.rid && u.view === 'room' && u.roomId === x.rid;
    // pens are being picked in this room: it goes in with them, as with a click on the map
    if ((O.selecting || O.picking) && here && (x.k === 'pen' || x.k === 'pig' || x.k === 'lane')) { const all = x.k === 'lane' ? this.vlPens(this.roomById(x.rid), x.i) : [x.code], fresh = all.filter((c) => (O.picked || []).indexOf(c) < 0); if (fresh.length) this.vlToggle(fresh); this.ovPaint(); return; }
    // (another room, or this one: Select goes on there, as with a click on its name)
    if (O.selecting && x.k === 'room') { if (here) this.reframe(650); else this.goRoom(x.rid); this.ovPaint(); return; }
    this.ovPickEnd();
    const near = !!this.gpS(); if (near) this.gpClose(true); this.vlDrop(); if (this.ui().bv) this.ovAct('close'); O.panel = this.tkLive() ? 'tk' : ''; O.hist = []; O.dev = ''; O.devShow = ''; O.ticks = []; O.pop = '';
    if ((this.ui().psel || []).length) this.setSel([]); this.ovPsel = '';
    if (x.k === 'zone') this.goScope(x.id, ''); else if (x.k === 'sec') this.goScope(x.zone, x.id); else if (here) { if (x.k === 'room') this.reframe(650); } else this.goRoom(x.rid);
    if (x.k === 'lane') this.vlPick(x.rid, x.i); if (x.k === 'dev') this.vdOpen(x.id); if (near && here && (x.k === 'lane' || x.k === 'dev')) { this.reframe(650); this.vdKeep(); } /* (the view stood on the pen that was open) */
    if (x.code) { this.viewPick(x.code, false); this.ovPaint(); const g = this.gpS(); if (x.pig && g && g.code === x.code) this.gpPickId(x.pig); }
    this.ovPaint();
  }
});
// ---------- what needs a look: the count beside the name of the place, and the list it opens. The same red count stands on the rooms of the map; the list has every pen with a sign on it, the urgent ones first
Object.assign(Component.prototype, {
  lkAll(rooms) {
    const out = [], by = new Intl.Collator('en', { numeric: true }); if (!this.IP) return out;
    rooms.forEach((r) => { const cells = this.IP.cell[r.id] || {}; Object.keys(cells).filter((c) => cells[c] && cells[c].kind && cells[c].flag).sort(by.compare).forEach((c) => {
      // (who it is: her number, or how many of a group)
      const q = cells[c], f = q.flag, many = !!this.gpGroupCell(r.id, c), bad = many ? this.gpPeople(r.id, c).filter((x) => x.st) : [], id = !many ? this.ovPigData(r.id, c).tag : bad.length === 1 ? bad[0].id || '' : ''; const n = many ? bad.length || f.n || 1 : 1;
      out.push({ rid: r.id, room: r.name, code: c, lvl: f.lvl, why: String(f.pig || f.why).replace(/^\d+ (sows?|gilts?|pigs?|weaners?|piglets?) /, ''), id: id, who: many && bad.length === 1 ? id : '', n: n, word: pigKind(q) }); }); });
    return out.sort((a, b) => (b.lvl === 'urgent') - (a.lvl === 'urgent'));
  },
  lkChip(P, on) {
    const l = this.lkAll(P.rooms), K = OVH.K, red = l.filter((x) => x.lvl === 'urgent').length, n = red || l.length; if (!n) return ''; const say = [red ? red + ' urgent' : '', l.length - red ? l.length - red + ' to watch' : ''].filter(Boolean).join(', ');
    return '<button type="button"' + OVH.A('look') + ' aria-pressed="' + !!on + '" aria-label="Needs a look: ' + say + '" title="Needs a look: ' + say + '" style="' + OVH.st({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: '44px', minWidth: '44px', padding: '0 8px', flexShrink: 0, border: 0, borderRadius: '12px', background: on ? K.press : 'transparent', boxShadow: on ? 'inset 0 0 0 1.5px ' + K.ink : 'none', cursor: 'pointer', fontFamily: 'inherit' }) + '"><span style="' + OVH.st({ padding: '0 7px', borderRadius: '6px', background: red ? '#B3261E' : '#A35F00', color: '#FFFFFF', fontSize: '13px', lineHeight: '22px', fontWeight: 700 }) + '">! ' + n + '</span></button>';
  },
  lkKey(u) { return [u.view, u.zoneId, u.secId, u.roomId].join('/'); },
  lkHtml(u) {
    const H = OVH, K = H.K, O = this.ovS(), P = this.ovPlace(u); let L = O.lk; if (!L || L.at !== this.lkKey(u)) L = O.lk = { at: this.lkKey(u), rooms: P.rooms.map((r) => r.id), name: P.r ? P.r.name : P.name, one: !!P.r, last: '' };
    const l = this.lkAll(L.rooms.map((id) => this.roomById(id)).filter(Boolean)); this.lkL = l; const red = l.filter((x) => x.lvl === 'urgent').length, one = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const row = (x, i) => { const on = L.last === x.rid + ' ' + x.code, bad = x.lvl === 'urgent'; return '<button type="button"' + H.A('lkgo:' + i) + ' style="' + H.st({ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', minHeight: '56px', padding: '8px 10px', boxSizing: 'border-box', border: 0, borderRadius: '10px', background: on ? K.press : 'transparent', font: 'inherit', color: K.ink, cursor: 'pointer', textAlign: 'left' }) + '"><span aria-hidden="true" style="flex: none; width: 20px; height: 20px; border-radius: 6px; background: ' + (bad ? '#B3261E' : '#A35F00') + '; color: #fff; font-size: 13px; line-height: 20px; font-weight: 700; text-align: center;">!</span><span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;">' + H.t(one(x.why), { fontWeight: 600, whiteSpace: 'normal', overflowWrap: 'anywhere' }) + '<span style="font-size: 13px; line-height: 18px; color: ' + K.muted + '; overflow-wrap: anywhere;">' + H.esc([L.one ? '' : x.room, x.code, x.id || (x.n > 1 ? x.n + ' ' + x.word.many : '')].filter(Boolean).join(' \u00b7 ')) + '</span></span>' + H.icon(H.I.chev, 15, { color: K.muted }) + '</button>'; };
    const part = (t, a, b, mt) => (b > a ? H.sec(t, H.t(String(b - a), { fontSize: '13px', color: K.muted }), mt) + H.card(l.slice(a, b).map((x, i) => row(x, a + i)).join(''), { pad: '6px' }) : '');
    return H.head('Needs a look', L.name, '') + (l.length ? part('Urgent', 0, red, 16) + part('Watch', red, l.length, red ? 20 : 16) : H.sec('Nothing to look at', '', 16));
  },
  // the clicks. true: done here
  lkAct(k, v) {
    const O = this.ovS(), u = this.ui(); if (k === 'look') { if (O.panel === 'look') { this.ovAct('close'); return true; } if (O.selecting || O.picking || O.showing) this.ovPickEnd(); if (this.gpS()) this.gpClose(true); if (u.bv) this.closeBatch(); this.setSel([]); this.ovPsel = ''; O.lk = null; this.ovSet({ panel: 'look', hist: [], pop: '' }); this.vkShow(); /* (the farm moves out from under the list, as with Pigs and Devices) */ return true; }
    if (k !== 'lkgo') return false; const x = this.lkL && this.lkL[+v], L = O.lk; if (!x || !L) return true;
    // (the list lies under the card it opens: Back is the list again, as long as it was, with this row marked)
    if (!(u.view === 'room' && u.roomId === x.rid)) { O.panel = ''; O.hist = []; this.goRoom(x.rid); } L.last = x.rid + ' ' + x.code; L.at = this.lkKey(this.ui()); O.lk = L; O.panel = 'look'; O.hist = []; this.viewPick(x.code, false); this.ovPaint();
    { const g = x.who && this.gpS(); if (g && g.code === x.code) this.gpPickId(x.who); } return true; // (a row that names one pig of a pen opens that one, as Search does)
  }
});
