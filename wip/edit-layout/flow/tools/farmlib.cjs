// a farmer's steps at farm level, with the mouse and keyboard only (peek reads where a place on the ground lies on the screen)
exports.lib = (U) => {
  const L = {};
  L.empty = async () => { await U.farm(); await U.edit(); await U.peek(() => { const f = window.__flow; f.freshModel('empty'); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }); await U.wait(900); U.zero(); };
  L.scr = async (x, z) => { const p = await U.peek((q) => { const f = window.__flow, s = f.pathScr(q[0], q[1]), b = f.renderer.domElement.getBoundingClientRect(); return [s.x, s.y, b.left, b.top, innerWidth, s.x > b.left + b.width - 14 || s.y > b.top + b.height * 0.88 || s.x < b.left + 14 || s.y < b.top + 84]; }, [x, z]), b = await (await U.A.frameElement()).boundingBox(), k = b.width / p[4]; return { x: b.x + p[0] * k, y: b.y + p[1] * k, off: p[5] }; };
  L.field = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 150); await U.type(String(v), 50); await U.key('Enter', 400); };
  L.rooms = () => U.peek(() => { const f = window.__flow; return f.M().rooms.map((r) => { const q = f.fp(r); return { id: r.id, name: r.name, rot: r.rot || 0, x0: +q.x0.toFixed(2), z0: +q.z0.toFixed(2), x1: +q.x1.toFixed(2), z1: +q.z1.toFixed(2) }; }); });
  L.paths = () => U.peek(() => (window.__flow.M().paths || []).map((p) => [p.w || 120, p.pts, p.auto ? 'auto' : 'drawn']));
  // Add room with its middle at x, z (metres on the site), its lanes [[pen, n], ...] in one lane each; `same`: more lanes like the last
  L.room = async (x, z, name, lanes, o) => {
    o = o || {}; const n0 = o.first ? 0 : (await L.rooms()).length; await U.press(n0 ? 'Add room' : 'Add the first room', n0 ? 900 : 1600);
    if (n0) { let p = await L.scr(x, z); for (let k = 0; k < 4 && p.off; k++) { await U.tap('[aria-label="Zoom out"]', 1000); p = await L.scr(x, z); } await U.page.mouse.move(p.x - 6, p.y - 4); await U.wait(120); await U.at(p.x, p.y, 1500); }
    await U.type(name, 50); await U.key('Enter', 380);
    for (let i = 0; i < lanes.length; i++) {
      const q = lanes[i];
      if (i && JSON.stringify(q) === JSON.stringify(lanes[i - 1]) && (await U.has('[data-fl="duplane"]'))) { await U.tap('[data-fl="duplane"]', 650); continue; }
      if (!i) await U.press('Add the first lane', 600); else { await U.press('Add lane', 700); const last = await U.peek(() => window.__flow.flRows(window.__flow.flGeom()).length - 1); await U.tap('[data-fl="spot:' + last + ':right"]', 700); }
      if (!(await U.has('[data-pre]'))) await U.press('Add pens', 400); await U.press(q[0], 450); await U.type(String(q[1]), 50); await U.key('Enter', 380);
    }
    for (let k = 0; k < 3 && (await U.peek(() => !!window.__flow.FL.sel)); k++) await U.key('Escape', 420);
    if (o.w || o.l || o.face || o.dup) {
      if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 500); // (the card of a new room is open already)
      if (o.w) await L.field('rmw', o.w); if (o.l) await L.field('rml', o.l);
      if (o.face) { await U.face({ down: 0, right: 1, up: 2, left: 3 }[o.face]); if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 420); }
      if (o.dup) { await U.press('Duplicate room', 450); await U.type(String(o.dup), 50); if (o.cor) { await U.tap('[data-fl="dup:cor"]', 350); if (o.cor !== true && o.cor !== 2.4) await L.field('dupc', o.cor); } await U.tap('[data-fl="dup:go"]', 1500); return; }
    }
    if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 350);
    await U.tap('[data-fl="back"]', 1000);
  };
  L.zone = async (x, z, name) => { await U.press('Add zone', 700); let p = await L.scr(x, z); for (let k = 0; k < 4 && p.off; k++) { await U.tap('[aria-label="Zoom out"]', 1000); p = await L.scr(x, z); } await U.page.mouse.move(p.x - 5, p.y); await U.wait(150); await U.at(p.x, p.y, 1200); await U.type(name, 50); await U.key('Enter', 700); };
  // bring a place on the site into view; drag a room by its middle (what was pressed stays under the pointer)
  L.seen = async (x, z) => { let p = await L.scr(x, z); for (let k = 0; k < 6 && p.off; k++) { await U.tap('[aria-label="Zoom out"]', 700); p = await L.scr(x, z); } return p; };
  // the view glides after a click: wait until a place stands still on the screen before aiming at it
  L.still = async (x, z) => { let a = await L.scr(x, z); for (let k = 0; k < 12; k++) { await U.wait(140); const b = await L.scr(x, z); if (Math.hypot(a.x - b.x, a.y - b.y) < 0.7) return b; a = b; } return a; };
  // where to take hold of a room: a place in it that lights up as this room when the pointer is on it (a wall of the room before it can stand in the way)
  L.grip = async (b) => { for (const u of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const w of [0.5, 0.7, 0.3, 0.85, 0.15]) { const x = b.x0 + (b.x1 - b.x0) * u, z = b.z0 + (b.z1 - b.z0) * w, p = await L.scr(x, z); if (p.off) continue; await U.page.mouse.move(p.x - 2, p.y); await U.page.mouse.move(p.x, p.y); await U.wait(60); const h = await U.peek((q) => { const f = window.__flow, e = document.elementFromPoint(q[0], q[1]); return [f.hoverRoom || '', e === f.renderer.domElement]; }, await L.inn(p)); if (h[1] && h[0] === b.id) return { x: x, z: z }; } return { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, lost: true }; };
  L.inn = async (p) => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth); return [(p.x - b.x) * w / b.width, (p.y - b.y) * w / b.width]; };
  // near enough to take hold of it: the wheel, as long as both the room and where it goes stay in view
  L.near = async (b, dx, dz) => { const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2; for (let k = 0; k < 10; k++) { const p = await L.scr(b.x0, b.z0), q = await L.scr(b.x1, b.z1), w = Math.min(Math.abs(p.x - q.x), Math.abs(p.y - q.y)), far = Math.hypot(dx, dz) * w / Math.min(b.x1 - b.x0, b.z1 - b.z0); if (w > 70 && (far < 0.1 || far > 16)) break; /* (for half a metre one goes nearer than for ten) */ const m = await L.scr(mx + dx / 2, mz + dz / 2); await U.page.mouse.move(m.x, m.y); await U.page.mouse.wheel(0, -160); await U.wait(260); const a = await L.scr(mx, mz), z = await L.scr(mx + dx, mz + dz); if (a.off || z.off) { await U.page.mouse.move(m.x, m.y); await U.page.mouse.wheel(0, 160); await U.wait(260); break; } } };
  L.drag = async (b, dx, dz) => { const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2; await L.seen(mx + dx, mz + dz); await L.seen(mx, mz); await L.near(b, dx, dz); await L.still(mx, mz); let g = await L.grip(b), flat = false; if (g.lost) { flat = true; await U.press('Plan', 1300); await L.seen(mx + dx, mz + dz); await L.seen(mx, mz); await L.near(b, dx, dz); await L.still(mx, mz); g = await L.grip(b); } const a = await L.scr(g.x, g.z), z = await L.scr(g.x + dx, g.z + dz), pg = U.page; await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await U.wait(380); await pg.mouse.move((a.x + z.x) / 2, (a.y + z.y) / 2, { steps: 5 }); await pg.mouse.move(z.x, z.y, { steps: 6 }); await U.wait(150); await pg.mouse.up(); await U.wait(800); U.drags = (U.drags || 0) + 1; if (flat) await U.press('3D', 1300); };
  // before a way is drawn: as near as its points allow, the way in the middle of the view (two fingers move the view, the wheel goes nearer)
  L.closer = async (pts) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], span = async () => { const q = []; for (const p of pts) q.push(await L.scr(p[0], p[1])); return q; };
    const V = U.page.viewportSize(), C = [V.width / 2, V.height / 2 + 20], middle = async () => { for (let k = 0; k < 14; k++) { const a = await L.scr(mid[0], mid[1]), dx = a.x - C[0], dy = a.y - C[1]; if (Math.hypot(dx, dy) < 30) break; await U.page.mouse.move(C[0], C[1]); for (let n = 0; n < 12 && n * 28 < Math.max(Math.abs(dx), Math.abs(dy)); n++) { await U.page.mouse.wheel(Math.max(-28, Math.min(28, Math.trunc(dx) - Math.sign(dx) * Math.min(Math.abs(Math.trunc(dx)), n * 28))), Math.max(-28, Math.min(28, Math.trunc(dy) - Math.sign(dy) * Math.min(Math.abs(Math.trunc(dy)), n * 28)))); await U.wait(12); } await U.wait(200); } };
    await middle();
    for (let k = 0; k < 14; k++) { const q = await span(); if (Math.min(...q.slice(1).map((b, i) => Math.hypot(b.x - q[i].x, b.y - q[i].y))) > 400) break; await U.page.mouse.move(C[0], C[1]); await U.page.mouse.wheel(0, -160); await U.wait(260); if ((await span()).some((p) => p.off)) { await U.page.mouse.wheel(0, 160); await U.wait(260); break; } }
    if ((await span()).some((p) => p.off)) await L.fit(); await L.still(mid[0], mid[1]);
  };
  L.drawing = () => U.peek(() => !!window.__flow.pathDraw);
  L.up = async () => { for (let k = 0; k < 4; k++) { const v = await U.peek(() => { const u = window.__flow.ui(); return u.view === 'farm' && !u.zoneId; }); if (v) break; const B = await U.buttons(), n = B.includes('Up one level') ? '[aria-label="Up one level"]' : '[data-fl="back"]'; await U.tap(n, 900); } if (L.flat) { L.flat = false; await U.press('3D', 1300); } };
  L.suggest = async () => { await U.press('Add path', 500); await U.press('Suggest paths', 900); };
  L.plan = async () => { await U.press('Plan', 1500); };
  L.fit = async () => { await U.tap('[aria-label="Fit to the screen"]', 900); };
  // what must hold: no room on another, every door reached, the paths in one piece and through no room
  L.check = () => U.peek(() => {
    const f = window.__flow, M = f.M(), rs = M.rooms.map((r) => Object.assign({ name: r.name, id: r.id }, f.fp(r))), P = (M.paths || []).map((p) => ({ own: !p.auto, w: (p.w || 120) / 100, pts: p.pts.map((q) => ({ x: q[0] / 100, z: q[1] / 100 })) })), out = { rooms: rs.length, paths: P.length, bad: [] };
    const d = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)); return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz); }, dp = (p, q) => Math.min.apply(null, q.pts.slice(1).map((b, i) => d(p, q.pts[i], b)));
    const cross = (p, q) => p.pts.slice(1).some((b, i) => q.pts.slice(1).some((d, j) => { const a = p.pts[i], c = q.pts[j], o = (k) => Math.min(Math.max(a[k], b[k]), Math.max(c[k], d[k])) - Math.max(Math.min(a[k], b[k]), Math.min(c[k], d[k])); return o('x') >= -0.01 && o('z') >= -0.01; }));
    rs.forEach((a, i) => rs.forEach((b, j) => { if (j > i && a.x0 < b.x1 - 0.02 && a.x1 > b.x0 + 0.02 && a.z0 < b.z1 - 0.02 && a.z1 > b.z0 + 0.02) out.bad.push(a.name + ' stands on ' + b.name); }));
    P.forEach((p, k) => p.pts.slice(1).forEach((b, i) => { const a = p.pts[i]; rs.forEach((r) => { let t0 = 0, t1 = 1; [['x', r.x0 + 0.15, r.x1 - 0.15], ['z', r.z0 + 0.15, r.z1 - 0.15]].forEach((q) => { const D = b[q[0]] - a[q[0]]; if (Math.abs(D) < 1e-6) { if (a[q[0]] <= q[1] || a[q[0]] >= q[2]) t1 = -1; return; } const u = (q[1] - a[q[0]]) / D, v = (q[2] - a[q[0]]) / D; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }); if (t1 - t0 > 0.001 && (t1 - t0) * Math.hypot(b.x - a.x, b.z - a.z) > 0.2) out.bad.push('path ' + (k + 1) + ' runs through ' + r.name); }); }));
    if (P.length) { rs.forEach((r) => { const t = f.flDoorTo(r.id, 0); const ds = f.E.doorSites(M, [r.id]); if (!ds.some((s) => { const q = f.flDoorTo(r.id, s.k); return q && q.kind !== 'out'; })) out.bad.push('no way to ' + r.name); });
      // one can walk from any path to any other: along the paths, over the yard road, and through a room by its doors
      const rd = f.pathRoad && f.pathRoad(), np = P.length; if (rd) P.push({ w: 3, pts: [{ x: rd.x0, z: rd.z }, { x: rd.x1, z: rd.z }], road: true });
      const up = {}, root = (k) => { while (up[k] !== undefined && up[k] !== k) k = up[k]; return k; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; };
      P.forEach((p, i) => P.forEach((q, j) => { if (j > i && (cross(p, q) || p.pts.some((a) => dp(a, q) <= q.w / 2 + 0.15) || q.pts.some((a) => dp(a, p) <= p.w / 2 + 0.15))) join('p' + i, 'p' + j); }));
      f.E.doorSites(M).forEach((s) => { P.forEach((p, i) => { if (dp({ x: s.x / 100, z: s.z / 100 }, p) <= Math.max(1, p.w / 2 + 0.4)) join('p' + i, 'r' + s.room); }); if (s.to && s.to.kind === 'room') join('r' + s.room, 'r' + s.to.id); });
      const by = {}; P.forEach((p, i) => { const k = root('p' + i); (by[k] = by[k] || []).push(i); }); const all = Object.values(by).sort((a, b) => b.length - a.length); out.parts = all.map((l) => l.length); const lone = all.slice(1).reduce((n, l) => n + l.filter((i) => i < np && !P[i].own).length, 0); if (lone) out.bad.push(lone + ' of ' + np + ' paths stand apart'); }
    if (P.length && P[P.length - 1].road) P.pop(); const lens = P.map((p) => p.pts.length - 2).reduce((a, b) => a + b, 0); out.bends = lens; out.widths = P.map((p) => p.w); return out; });
  return L;
};
