// what the walks g11 to g43 share: things held in the hand, with the mouse or with one finger
//   const K = require('../hold_hand.cjs')(U); await K.hold(from, to, { esc: true }); await K.fingers(); ...
module.exports = (U) => {
  const P = U.page, K = {}; let cdp = null;
  const fr = async () => { const b = await (await U.A.frameElement()).boundingBox(); return { x: b.x, y: b.y, k: b.width / (await U.peek(() => innerWidth)) }; };
  const send = (type, ps) => cdp.send('Input.dispatchTouchEvent', { type: type, touchPoints: ps.map((p, i) => ({ x: p.x, y: p.y, id: i })) });
  // from now on a finger does it, not the mouse
  K.fingers = async () => { cdp = await P.context().newCDPSession(P); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }).catch(() => 0); U.at = async (x, y, ms) => { U.clicks++; await send('touchStart', [{ x: x, y: y }]); await P.waitForTimeout(80); await send('touchEnd', []); await U.wait(ms == null ? 800 : ms); }; };
  // pressed at a, taken to b in 20 steps; esc: Escape while it is held; shot: a picture while it is held; then let go (cancel: the system takes the finger away)
  K.hold = async (a, b, o) => {
    o = o || {}; U.drags++; const go = (p) => (cdp ? send('touchMove', [p]) : P.mouse.move(p.x, p.y));
    if (cdp) await send('touchStart', [a]); else { await P.mouse.move(a.x - 5, a.y - 3); await U.wait(90); await P.mouse.move(a.x, a.y); await U.wait(150); await P.mouse.down(); } await P.waitForTimeout(110);
    for (let i = 1; i <= 20; i++) { await go({ x: a.x + (b.x - a.x) * i / 20, y: a.y + (b.y - a.y) * i / 20 }); await P.waitForTimeout(24); } await U.wait(350); if (o.shot) await U.shot(o.shot);
    const mid = o.at ? await o.at() : null; if (o.esc) { await U.key('Escape', 700); if (o.shot) await U.shot(o.shot + '_esc'); } if (cdp) await send(o.cancel ? 'touchCancel' : 'touchEnd', []); else { if (o.esc) { await P.mouse.move(b.x + 6, b.y + 4, { steps: 3 }); await U.wait(120); } await P.mouse.up(); } await U.wait(o.ms || 1100); return mid;
  };
  // the middle of everything on the screen that a selector finds, with one of its attributes
  K.all = async (sel, attr) => { const f = await fr(); return (await U.peek((q) => [...document.querySelectorAll(q[0])].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute(q[1]) || '', x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }).filter((q) => q.w > 1), [sel, attr || 'aria-label'])).map((q) => ({ k: q.k, x: f.x + q.x * f.k, y: f.y + q.y * f.k, w: q.w * f.k, h: q.h * f.k })); };
  K.dots = () => K.all('[data-pull]', 'data-pull');
  // the mark of a device of this kind in the open room
  K.dev = async (kind) => { const f = await fr(), q = await U.peek((k) => { for (const L of window.__flow.labels.values()) if (L.kind === 'device' && L.devKind === k && L.el.style.display !== 'none') { const b = L.el.getBoundingClientRect(); if (b.width > 1) return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } return null; }, kind); if (!q) throw new Error('no device on the map: ' + kind); return { x: f.x + q.x * f.k, y: f.y + q.y * f.k }; };
  // a point of the open room, cm, on top of its walls
  K.wall = async (u, v) => { const f = await fr(), p = await U.peek((a) => { const c = window.__flow, q = c.flFarm(a[0], a[1]); return c.flWallScr(q[0], q[1]); }, [u, v]); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  K.size = () => U.peek(() => { const s = window.__flow.flSize(); return [s.W, s.L]; });
  // up to the farm with Esc, and there until the names of the rooms are drawn
  K.home = async () => { for (let i = 0; i < 7; i++) { const u = await U.peek(() => { const u = window.__flow.ui(); return u.view + (u.zoneId || '') + (u.secId || ''); }); if (u === 'farm') break; await U.key('Escape', 800); } for (let i = 0; i < 20 && (await U.tags('room')).length < 5; i++) await U.wait(400); await U.wait(500); };
  // the farm as it is stored, and how many steps can be undone
  K.doc = () => U.peek(() => { const f = window.__flow, M = f.M(); return JSON.stringify([M.rooms, M.sections, M.zones, M.paths || []]); });
  K.past = () => U.peek(() => window.__flow.hist.past.length);
  K.card = () => U.peek(() => { const F = window.__flow.FL; return JSON.stringify([F.pk, F.sel]); });
  K.line = () => U.peek(() => { const e = document.querySelector('[data-guide]'); return e && +e.style.opacity ? e.innerText.trim() : ''; });
  return K;
};
