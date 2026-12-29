// over.cjs: what stands over the map and what of the map lies under it, for walks. Reads the page, changes nothing.
//   const V = require(process.env.FLOW + '/tools/over.cjs')(U);  await V.ok('Farm view, Devices open');   (run with DBG=1)
// under(): names and marks that a bar, a card, a menu or the line at the bottom cuts, and things to drag that a click would not reach; nameless(): zones and sections that show much of themselves and have no name;
// mid(): the ground in the middle of the free part of the map, how many pixels a metre is there, and whether everything of the level is in sight
module.exports = (U) => {
  const V = {};
  V.under = () => U.peek(() => {
    const c = window.__l3 || window.__flow, S = c.labelsEl.parentNode, sb = S.getBoundingClientRect(), R = Math.round, out = [], seen = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const reach = (e, n) => { const b = e.getBoundingClientRect(); if (!seen(e) || b.width < 2) return; const x = b.left + b.width / 2, y = b.top + b.height / 2; if (x < sb.left || x > sb.right || y < sb.top || y > sb.bottom) return; const h = document.elementFromPoint(x, y); if (h && (h === e || e.contains(h))) return; out.push(n + ' at ' + R(x - sb.left) + ',' + R(y - sb.top) + ' cannot be taken'); };
    S.querySelectorAll('[data-py],[data-ph],[data-pm],[data-pw],[data-pull],[data-gap]').forEach((e) => reach(e, e.getAttribute('aria-label') || 'a dot'));
    const bars = [...S.querySelectorAll('*')].filter((e) => { if (c.labelsEl.contains(e) || c.mountEl.contains(e) || (c.ovTipEl && c.ovTipEl.contains(e))) return false; if (getComputedStyle(e).boxShadow === 'none' || !seen(e)) return false; const b = e.getBoundingClientRect(); return b.width > 90 && b.height > 27; });
    c.labels.forEach((L) => { if (!L.el || !L.shown) return; const q = L.el.getBoundingClientRect(), n = L.kind + ' "' + (L.el.textContent || '').trim().slice(0, 24) + '"'; if (['zone', 'sec', 'lane', 'door'].includes(L.kind)) reach(L.el, n);
      bars.forEach((e) => { const b = e.getBoundingClientRect(), w = Math.min(q.right, b.right) - Math.max(q.left, b.left), h = Math.min(q.bottom, b.bottom) - Math.max(q.top, b.top); if (w > 1 && h > 1) out.push(n + ' is ' + R(w) + ' x ' + R(h) + ' px under "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 24) + '"'); }); });
    return out; });
  V.nameless = () => U.peek(() => {
    const c = window.__l3 || window.__flow, v = new c.T.Vector3(), W = c.W, H = c.H, S = c.labelsEl.parentNode, out = [], cv = c.renderer.domElement, sb = cv.getBoundingClientRect(); if (c.ui().view === 'room') return out;
    c.labels.forEach((L) => { if ((L.kind !== 'zone' && L.kind !== 'sec') || L.shown) return; const rc = c.rectOf(L.kind, L.pid); if (!rc) return; let n = 0; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { v.set(rc.x0 + (rc.x1 - rc.x0) * i / 20 + c.off.x, 0, rc.z0 + (rc.z1 - rc.z0) * j / 20 + c.off.z).project(c.camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; if (v.z > 1 || x < 4 || x > W - 4 || y < 4 || y > H - 4) continue; const h = document.elementFromPoint(sb.left + x, sb.top + y); if (h === cv || (h && c.labelsEl.contains(h))) n++; } if (n > 60) out.push(L.kind + ' "' + L.text + '" has no name though ' + Math.round(n / 4.41) + ' % of it is in sight'); });
    return out; });
  V.mid = () => U.peek(() => { const c = window.__l3 || window.__flow, u = c.ui(), I = c.insets(u), b = c.renderer.domElement.getBoundingClientRect(), g = c.pathGroundXY(b.left + (I.l + c.W - I.r) / 2, b.top + (I.t + c.H - I.b) / 2) || { x: 1e6, z: 1e6 };
    const a = c.pathScr(g.x, g.z), r = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const p = c.pathScr(g.x + Math.cos(k * Math.PI / 8), g.z + Math.sin(k * Math.PI / 8)); return Math.hypot(p.x - a.x, p.y - a.y); }), rs = u.view === 'room' ? c.M().rooms.filter((q) => q.id === u.roomId) : c.M().rooms;
    return { x: g.x, z: g.z, px: Math.max(...r), W: c.W, H: c.H, yaw: c.cam.yaw, all: rs.every((q) => { const f = c.fp(q); return [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]].every((k) => { const p = c.pathScr(k[0], k[1]); return p.x > b.left - 2 && p.x < b.right + 2 && p.y > b.top - 2 && p.y < b.bottom + 2; }); }) }; });
  V.ok = async (n, shot) => { await U.wait(250); const a = await V.under(), g = await V.nameless(), l = a.concat(g); U.ok(!l.length, n + (l.length ? ': ' + l.slice(0, 4).join(' | ') : '')); if (shot) await U.shot(shot); return l; };
  // the wheel over a room, then the pointer goes off the map
  V.zoom = async (M, id, n) => { const p = await M.spot('room', id), f = await M.fr(); if (!p) throw new Error('no free place on ' + id); await U.page.mouse.move(p.x, p.y); for (let i = 0; i < Math.abs(n); i++) { await U.page.mouse.wheel(0, n > 0 ? -120 : 120); await U.wait(50); } await U.wait(600); await U.page.mouse.move(f.x + 100 * f.k, f.y + 20 * f.k); await U.wait(300); };
  V.turn = async (M, dx, dy) => { const f = await M.fr(), P = U.page; await P.mouse.move(f.x + 900 * f.k, f.y + 480 * f.k); await P.mouse.down({ button: 'right' }); for (let i = 1; i <= 10; i++) { await P.mouse.move(f.x + (900 + dx * i / 10) * f.k, f.y + (480 + dy * i / 10) * f.k); await U.wait(16); } await P.mouse.up({ button: 'right' }); await U.wait(600); };
  return V;
};
