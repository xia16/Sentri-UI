// the marks of the devices: they do not jump while a lane is dragged, and the mark of a device on a wall stays at its wall, inside the room, or is left out (10, 62)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g10_62', async (U) => {
  await U.farm(); await U.edit(); const pg = U.page;
  const marks = () => U.peek(() => { const f = window.__flow, u = f.ui(), rm = f.flRm(), D = f.Dv().room[u.roomId], bb = f.flEl.getBoundingClientRect(), s = f.flSize(), o = {};
    f.labels.forEach((L) => { if (L.kind !== 'device' || L.roomId !== u.roomId || !L.el || L.el.style.display === 'none') return; const d = D.devices.find((x) => x.id === L.devId), b = L.el.getBoundingClientRect(), x = b.left + b.width / 2 - bb.left, y = b.top + b.height / 2 - bb.top, h = L.local.y - f.Y.YF;
      const c = [[0, 0], [s.W, 0], [s.W, s.L], [0, s.L]].map((q) => f.flScr(rm, q[0], q[1], h)), q = f.flScr(rm, d.u, d.v, h), cut = (a, z) => { const n = Math.hypot(z.x - a.x, z.y - a.y); return ((z.x - a.x) * (y - a.y) - (z.y - a.y) * (x - a.x)) / n; }, e = c.map((a, i) => cut(a, c[(i + 1) % 4])), sg = Math.sign(e.reduce((a, z) => a + z, 0));
      o[L.devId] = { x: x, y: y, kind: d.kind, wall: d.at === 'wall', off: Math.hypot(x - q.x, y - q.y), out: Math.max(...e.map((z) => -z * sg)) }; }); return o; });
  const drag = async (room, lane, dx, plan) => {
    await U.tag(room, 'room', 1900); if (plan) await U.press('Plan', 1500); const t = (await U.tags('lane')).find((q) => q.text === lane); await pg.mouse.move(t.x, t.y); await U.wait(300); await pg.mouse.down(); await U.wait(200); let last = await marks(); const hops = {}, gone = {};
    for (let i = 1; i <= 34; i++) { await pg.mouse.move(t.x + dx * i / 34, t.y + (plan ? 0 : dx * 0.28 * i / 34)); await U.wait(90); const n = await marks(); Object.keys(last).forEach((k) => { if (!n[k]) { gone[k] = 1; return; } if (Math.hypot(n[k].x - last[k].x, n[k].y - last[k].y) > 20) hops[k] = (hops[k] || 0) + 1; }); last = Object.assign({}, last, n); }
    await U.shot(room.replace(/\W/g, '') + (plan ? '_plan' : '') + '_drag'); await pg.mouse.up(); await U.wait(900); const m = Math.max(0, ...Object.values(hops));
    U.ok(m <= 1, room + (plan ? ' in Plan' : '') + ', lane ' + lane + ' dragged: no mark jumps more than once ' + JSON.stringify(hops)); U.ok(!Object.keys(gone).length, room + ': no mark goes away in the drag ' + Object.keys(gone).join()); await U.shot(room.replace(/\W/g, '') + (plan ? '_plan' : '') + '_let_go');
    await U.key('Escape', 600); await U.key('Escape', 600); if (plan) await U.press('3D', 1200); for (let i = 0; i < 4 && !(await U.tags('room')).some((q) => q.text === 'Gestation 1' || q.text === 'Nursery 1'); i++) await U.key('Escape', 1000);
  };
  await drag('Gestation 1', 'A', 40); await drag('Gestation 2', 'D', -40); await drag('Gestation 1', 'C', 40, true);
  await U.tag('Nursery 1', 'room', 2300);
  const wall = async (what) => { const m = await marks(), l = Object.values(m), w = l.filter((q) => q.wall); U.ok(w.every((q) => q.off < 62), what + ': on a wall, each at its device or left out: ' + w.map((q) => q.kind + ' ' + Math.round(q.off) + ' px').join(', ')); U.ok(l.every((q) => q.out < 6), what + ': every mark in the room (' + l.filter((q) => q.out >= 6).map((q) => q.kind + ' ' + Math.round(q.out) + ' px outside').join(', ') + ')'); await U.shot(what.replace(/\W/g, '_')); return l; };
  const all = await wall('Nursery 1'); U.ok(all.length === 9, 'nothing picked: all nine are there (' + all.length + ')'); for (const l of ['A', 'B']) { await U.tag(l, 'lane', 1000); await wall('lane ' + l); await U.key('Escape', 700); }
  await U.tap('[data-fl="rsz:open"]', 900); await wall('details'); const dot = () => U.peek(() => { const e = document.querySelector('[data-pull="wall:x0"]'), b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }), fb = await (await U.A.frameElement()).boundingBox(), k = fb.width / await U.A.evaluate(() => innerWidth), d = await dot(), at = { x: fb.x + d.x * k, y: fb.y + d.y * k }; await U.drag(at, { x: at.x + 90, y: at.y + 25 }); await wall('left wall in');
});
