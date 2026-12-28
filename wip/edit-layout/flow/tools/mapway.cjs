// mapway.cjs: places on the map for walks: where a room, a section's bare ground or a point of the farm lies on the screen, and which place is open.
//   process.env.DBG = '1'; // before farmer.cjs is loaded: View can be looked into as well
//   const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), M = require(process.env.FLOW + '/tools/mapway.cjs')(U);
module.exports = (U) => {
  const P = U.page, L = {};
  L.fr = async () => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth); return { x: b.x, y: b.y, k: b.width / w }; };
  L.at = () => U.peek(() => { const u = (window.__l3 || window.__flow).ui(); return u.view === 'room' ? 'room ' + u.roomId : u.secId ? 'sec ' + u.secId : u.zoneId ? 'zone ' + u.zoneId : 'farm'; });
  L.cam = () => U.peek(() => { const f = window.__l3 || window.__flow, c = f.cam; return { dist: c.dist, y: f.camera.position.y, tx: c.tx, tz: c.tz, yaw: c.yaw, pitch: c.pitch }; });
  // the point under a place of the screen, on the ground, in metres of the scene; and back
  L.ground = async (p) => { const f = await L.fr(); return U.peek((a) => { const c = window.__l3 || window.__flow, T = c.T, b = c.renderer.domElement.getBoundingClientRect(), n = new T.Vector2((a[0] - b.left) / b.width * 2 - 1, -(a[1] - b.top) / b.height * 2 + 1), r = new T.Raycaster(), p = new T.Vector3(); c.applyCam(); r.setFromCamera(n, c.camera); return r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -c.Y.YS), p) ? [p.x, p.z] : null; }, [(p.x - f.x) / f.k, (p.y - f.y) / f.k]); };
  L.screen = async (g) => { const f = await L.fr(), p = await U.peek((a) => { const c = window.__l3 || window.__flow, b = c.renderer.domElement.getBoundingClientRect(), v = new c.T.Vector3(a[0], c.Y.YS, a[1]).project(c.camera); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; }, g); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  // a free place on the map: kind 'room' (id), 'sec' (bare ground of that section), 'zone' (ground of that zone and of no section), 'none' (ground of nothing). near: the free
  // place nearest to that one. null when all of it is covered or off the screen
  L.spot = async (kind, id) => { const f = await L.fr(), p = await U.peek(([kind, id]) => { const c = window.__l3 || window.__flow, el = c.renderer.domElement, b = el.getBoundingClientRect(), out = [], n = new c.T.Vector2(), q = new c.T.Vector3();
    for (let y = b.top + 90; y < b.bottom - 90; y += 6) for (let x = b.left + 30; x < b.right - 30; x += 8) { if (document.elementFromPoint(x, y) !== el) continue; n.set((x - b.left) / b.width * 2 - 1, -(y - b.top) / b.height * 2 + 1); c.ray.setFromCamera(n, c.camera);
      const hit = c.ray.intersectObjects(c.rooms.map((r) => r.hit).concat(c.rooms.map((r) => r.hitF).filter(Boolean)), false)[0], rm = hit && c.rooms.find((r) => r.hit === hit.object || r.hitF === hit.object); let k = '';
      if (rm) k = 'room ' + rm.id; else { if (!c.ray.ray.intersectPlane(c.gplane, q) || (c.pathAt && c.pathAt(x, y))) continue; const gx = q.x - c.off.x, gz = q.z - c.off.z, s = c.secAt(gx, gz), z = c.zoneAt(gx, gz); k = s ? 'sec ' + s.id : z ? 'zone ' + z.id : 'none'; }
      if (k === kind + (id ? ' ' + id : '')) out.push([x, y]); }
    // (the one with the most of its own kind round it, so that a few pixels beside it are the same ground)
    const has = new Set(out.map((p) => p.join())), deep = (p) => { let d = 0; while (d < 9 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every((v) => has.has([p[0] + v[0] * 8 * (d + 1), p[1] + v[1] * 6 * (d + 1)].join()))) d++; return d; }; let best = null, bd = -1; out.forEach((p) => { const d = deep(p); if (d > bd) { bd = d; best = p; } }); return best; }, [kind, id]); return p && { x: f.x + p[0] * f.k, y: f.y + p[1] * f.k }; };
  // the room that lies under a place of the screen, as a click there would find it
  L.under = async (p) => { const f = await L.fr(); return U.peek(([x, y]) => { const c = window.__l3 || window.__flow, b = c.renderer.domElement.getBoundingClientRect(); c.applyCam(); c.ray.setFromCamera(new c.T.Vector2((x - b.left) / b.width * 2 - 1, -(y - b.top) / b.height * 2 + 1), c.camera); const hit = c.ray.intersectObjects(c.rooms.map((r) => r.hit).concat(c.rooms.map((r) => r.hitF).filter(Boolean)), false)[0], r = hit && c.rooms.find((r) => r.hit === hit.object || r.hitF === hit.object); return r ? 'room ' + r.id : ''; }, [(p.x - f.x) / f.k, (p.y - f.y) / f.k]); };
  // what the pointer looks like there, and what is lit
  L.over = async (p) => { await P.mouse.move(p.x - 3, p.y); await P.mouse.move(p.x, p.y); await U.wait(350); return U.peek(() => { const f = window.__l3 || window.__flow, h = f.hoverChip; return { cursor: f.renderer.domElement.style.cursor, lit: h ? h.k + ' ' + h.id : '' }; }); };
  // a press as a hand does it: hold in ms, slip in pixels on the screen
  L.press = async (p, hold, slip) => { U.clicks++; await P.mouse.move(p.x, p.y); await P.mouse.down(); await P.waitForTimeout((hold || 90) / 2); if (slip) { await P.mouse.move(p.x + slip / 2, p.y + 1); await P.mouse.move(p.x + slip, p.y + 1); } await P.waitForTimeout((hold || 90) / 2); await P.mouse.up(); };
  L.room = (id) => U.peek((id) => { const f = window.__l3 || window.__flow, r = f.M().rooms.find((x) => x.id === id); return r ? [r.at.x, r.at.z] : null; }, id);
  // back to the farm with the keyboard
  L.home = async () => { for (let i = 0; i < 6 && (await L.at()) !== 'farm'; i++) await U.key('Escape', 900); await P.waitForTimeout(500); };
  // the wheel as a real device sends it: [dx, dy, ms to the next, wheelDeltaY]; mode 1: lines. Playwright's own wheel says 120 for every step, which no trackpad does
  L.wheel = async (p, evs, o) => { o = o || {}; const f = await L.fr(); await P.mouse.move(p.x, p.y); await U.peek(async ([x, y, evs, o]) => { const t = (n) => new Promise((r) => setTimeout(r, n)); for (const [dx, dy, ms, wd] of evs) { const e = new WheelEvent('wheel', { deltaX: dx, deltaY: dy, deltaMode: o.mode || 0, wheelDeltaY: wd != null ? wd : -3 * dy, wheelDeltaX: wd != null ? 0 : -3 * dx, ctrlKey: !!o.ctrl, clientX: x, clientY: y, bubbles: true, cancelable: true }); (document.elementFromPoint(x, y) || document.body).dispatchEvent(e); await t(ms); } }, [(p.x - f.x) / f.k, (p.y - f.y) / f.k, evs, o]); };
  return L;
};
