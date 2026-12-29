// flow.keys.js: one rule for taking back and for confirming, at every step (round 36).
// The right button does what Esc does: it sends the page an Esc, so the two can not come apart again. Two things it does not do. It never leaves the place one is in (a room, a zone, the
// pen editor), because a right press is also how the view is turned. And it does not take the cursor out of a field: that would save what is half typed, where Esc drops it.
// Enter presses the dark button of the card or the message that is open, and nothing else.

// a hand slips a few pixels in a click: only past 8 of them, counted on the screen, is it a drag (the same number as for the left button, see h.move). Pure.
const KEY_SLIP = 8;
function keyMoved(a, e) { return (Math.hypot(e.screenX - a.sx, e.screenY - a.sy) || Math.hypot(e.clientX - a.x, e.clientY - a.y)) > KEY_SLIP; }
// the button that Enter presses, or null. bs: [{ id, dark, on, seen }], in the order of the page: on is a choice that is switched on (it is dark as well, and pressing it does nothing).
// Not those that leave a place or begin something new: they are in the bar, or in the middle of an empty room (nor the letter of the lane that is picked, a mark on the map). With two cards on the screen the last one is in front. Pure.
const KEY_NOT = /^(done|vw:modeToggle|ed:save|addlane|first|cdone)$/;
function keyGoOf(bs) { const l = bs.filter((b) => b.dark && b.seen && !b.on && !KEY_NOT.test(b.id)); return l[l.length - 1] || null; }

Object.assign(Component.prototype, {
  keysOn() {
    if (this.keysB) return; this.keysB = true;
    const mac = /Mac/.test(navigator.platform || ''), field = (t) => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || !!t.isContentEditable);
    const mine = (t) => this.alive && !!this.rootEl && !!t && this.rootEl.contains(t);
    // (on a Mac a click with the Ctrl key is a right click)
    const right = (e) => e.button === 2 || (e.button === 0 && e.ctrlKey && (mac || this.ui().vm === 'edit'));
    // is the left button down (or a finger): then something may be in the hand
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, (e) => { if (e.isTrusted) this.keyDn = n !== 'pointercancel' && !!(e.buttons & 1); }, true));
    // a double click on a button of a card is one click: the first one closed the card or changed it, and the second would press what came up in its place, the map behind it, or make one more of the same.
    // It counts twice only for the same + or - or Turn (again)
    let bin = null; const keyOf = (t) => { const b = t && t.closest && t.closest('button'); return b ? b.getAttribute('data-fl') || b.getAttribute('data-pa') || b.getAttribute('aria-label') || b.textContent : ''; }, near = (e, ms) => performance.now() - bin.t < ms && Math.hypot(e.clientX - bin.x, e.clientY - bin.y) < 24;
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick'].forEach((n) => window.addEventListener(n, (e) => {
      if (!bin) return; if (n === 'pointerdown') { bin.on = near(e, bin.ms) && !(bin.again && keyOf(e.target) === bin.key); if (!bin.on) { bin = null; return; } } if (!bin.on && !(n === 'dblclick' && near(e, 1200))) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (n === 'click') bin.on = false; else if (n === 'pointerup') setTimeout(() => { if (bin) bin.on = false; }, 60);
    }, true));
    window.addEventListener('click', (e) => {
      const b = e.detail && e.target.closest && e.target.closest('button'), w = b && (b.textContent.trim() || ''), al = (b && b.getAttribute('aria-label')) || '', del = b && /^\s*(Delete|Remove|Done|Edit layout)\b/.test(w || al);
      if (del || (b && b.closest('[data-panel],[data-pcard],[data-edcard]') && !b.closest('[data-edpart]'))) bin = { t: performance.now(), x: e.clientX, y: e.clientY, ms: del ? 650 : 500, key: keyOf(b), again: !del && (w ? /^Turn( the (room|pen))?$/.test(w) : !/, (on|off)$/.test(al)) };
    }, true);
    window.addEventListener('pointerdown', (e) => {
      if (!this.alive) return; this.egCam = null; this.keyTab = this.keyOut = false; if (this.labelsEl) this.labelsEl.classList.add('fmhand'); this.keyAt = null; this.keyHit = null; this.keyMid = false;
      if (e.pointerType !== 'touch' && right(e) && mine(e.target) && !field(e.target)) this.keyAt = { x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY };
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (!this.alive) return; if (this.keyAt && keyMoved(this.keyAt, e)) this.keyAt = null;
      // (pressed while the left button holds something: the browser tells it as a move. With the pointer past the edge of the window only the letting go of it is told)
      if (e.button === 2 && (e.buttons & 1)) { const dn = !!(e.buttons & 2); if (dn || !this.keyMid) this.flLetGo(); this.keyMid = dn; }
    }, true);
    window.addEventListener('pointerup', (e) => { if (!this.alive || !this.keyAt) return; this.keyAt = null; this.keyHit = e; setTimeout(() => { if (this.alive) this.flLetGo(); }, 0); }, true);
    window.addEventListener('pointercancel', () => { this.keyAt = null; }, true);
    window.addEventListener('mousedown', (e) => { if (right(e) && mine(e.target) && !field(e.target) && field(document.activeElement)) e.preventDefault(); }, true);
    // (the browser's own menu stays on a text field: Paste is in it)
    window.addEventListener('contextmenu', (e) => { if (mine(e.target) && !field(e.target)) e.preventDefault(); }, true);
    window.addEventListener('keydown', (e) => {
      if (!this.alive) return;
      // (Chinese and other writing that takes several keys for a character: Enter takes the character and Esc drops it. Safari says the last of them only by its number)
      if (e.isComposing || e.keyCode === 229) { e.stopImmediatePropagation(); return; }
      // (Delete, Undo and the like wait until the hand is empty, whatever it holds: a room, a path, a dot, a pen)
      if (this.keyDn && (e.key === 'Enter' || !field(e.target)) && (/^(Delete|Backspace|Enter)$/.test(e.key) || ((e.metaKey || e.ctrlKey) && /^[zydga]$/i.test(e.key)))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      // (a name that was pressed keeps the focus, and with the next key the browser drew its ring round it: only one who goes by Tab sees that ring)
      // (one who has just gone out of a field by Tab or Enter means text with Backspace, not the room, the zone or the lane whose card is open)
      if (this.keyOut && !field(e.target) && /^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (/^(Tab|Enter)$/.test(e.key)) this.keyOut = field(e.target); else if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) this.keyOut = false;
      if (e.key === 'Tab') { this.keyTab = true; if (this.labelsEl) this.labelsEl.classList.remove('fmhand'); }
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) this.keyEnter(e, field(e.target));
    }, true);
  },
  // a card (el) is about to be drawn anew: the field in it that has the cursor, or the button one stands on by Tab. keyPut gives it to the same one of the new card. What was typed stays; a value
  // nobody typed in is the new one
  keyCur(el) {
    const a = document.activeElement; if (!a || !el || !el.contains(a)) return null; const by = ['data-pa-in', 'data-fl-in', 'data-pa', 'data-fl', 'data-a'].find((n) => a.hasAttribute(n)), f = a.tagName === 'INPUT'; if (!by || (!f && !this.keyTab)) return null;
    return { a: a, q: '[' + by + '="' + a.getAttribute(by) + '"]', f: f, v: f && a.value !== a.defaultValue ? a.value : null, s: f ? a.selectionStart : 0, e: f ? a.selectionEnd : 0, all: f && !a.selectionStart && a.selectionEnd === a.value.length };
  },
  keyPut(el, c) {
    const i = c && document.activeElement !== c.a && el.querySelector(c.q); if (!i) return; i.focus({ preventScroll: true }); if (!c.f) return;
    // (the browser does not call it a change when the text was put there by the page)
    if (c.v != null) { i.value = c.v; i.addEventListener('blur', () => { if (i.value === c.v && !i._no) i.dispatchEvent(new Event('change', { bubbles: true })); }, { once: true }); }
    if (c.all) i.select(); else try { i.setSelectionRange(c.s, c.e); } catch (x) { /* a number field has none */ }
  },
  // what Esc does, by the right button. While it runs keyRc is set, and goUp and flEdEsc stay where they are
  flLetGo() {
    const u = this.ui(), a = document.activeElement; if (!u.ready || u.mode === 'intro') return;
    const t = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && this.rootEl && this.rootEl.contains(a) ? a : document.body;
    this.keyRc = true; try { t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); } finally { this.keyRc = false; }
  },
  keyEnter(e, typing) {
    const t = e.target, u = this.ui(); if (typing || !u.ready || u.mode === 'intro' || !(t === document.body || (this.rootEl && this.rootEl.contains(t)))) return;
    // (a path that is drawn has its own Enter, in flow.paths.js)
    if (this.pathOn && this.pathOn(u)) return;
    const see = (b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = r.width > 1 && document.elementFromPoint(x, y); return !!h && (b === h || b.contains(h)); };
    // one who goes from button to button with Tab presses the one he stands on. After a click with the mouse the button keeps the focus too, and Enter pressed it a second time
    const own = t.closest && t.closest('button, a, summary, [role="button"], [tabindex]'); if (own && this.keyTab && see(own)) return;
    if (own) e.preventDefault(); if (e.repeat) return;
    const lb = this.labelsEl, go = keyGoOf([...this.rootEl.querySelectorAll('button')].filter((b) => !(lb && lb.contains(b))).map((b) => ({ el: b, id: b.getAttribute('data-fl') || b.getAttribute('data-pa') || b.getAttribute('data-tw') || b.getAttribute('data-a') || '', on: /^true$/.test(b.getAttribute('aria-pressed') || b.getAttribute('aria-checked') || b.getAttribute('aria-disabled') || ''), dark: /^rgb\((32, 41, 31|18, 24, 21|17, 21, 17)\)$/.test(getComputedStyle(b).backgroundColor), seen: false })).filter((b) => b.dark).map((b) => Object.assign(b, { seen: see(b.el) })));
    if (go) { e.preventDefault(); e.stopImmediatePropagation(); this.keyPress(go.el); }
  },
  // (two quick presses are one: the second would say yes to a question that came up after the first)
  keyPress(q) { const t = performance.now(), b = typeof q === 'string' ? this.rootEl.querySelector(q) : q; if (!b || t - (this.keyGoT || 0) < 450) return; this.keyGoT = t; b.click(); }
});
