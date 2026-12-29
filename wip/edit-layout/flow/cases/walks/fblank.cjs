// round 34: however near one goes, the camera stays above the ground and something useful is on the screen
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('fblank', async (U) => { const M = way(U), N = 4.000244140625;
  // how many kinds of thing the map shows: rooms that lie on the screen
  const seen = () => U.peek(() => { const f = window.__l3 || window.__flow, el = f.renderer.domElement, b = el.getBoundingClientRect(), n = new f.T.Vector2(), hits = f.rooms.map((r) => r.hit), ids = new Set(); f.applyCam(); let on = 0, all = 0; for (let i = 1; i < 14; i++) for (let j = 2; j < 13; j++) { all++; n.set(i / 7 - 1, 1 - j / 7); f.ray.setFromCamera(n, f.camera); const q = f.ray.ray.intersectPlane(f.gplane, new f.T.Vector3()); if (q) on++; const h = f.ray.intersectObjects(hits, false)[0]; if (h) ids.add(h.object); } return { ground: Math.round(on / all * 100), rooms: ids.size }; });
  const look = async (name) => { const c = await M.cam(), s = await seen(); U.ok(c.y > 2 && s.ground > 95, name + ': the camera is ' + c.y.toFixed(1) + ' m above the ground, ' + s.ground + '% of the map shows ground, ' + s.rooms + ' rooms in sight, distance ' + c.dist.toFixed(0)); };
  const plan = async (on) => { await U.press(on ? 'Plan' : '3D', 1100); };
  await U.farm(); const mid = { x: 1010, y: 520 };
  for (const vm of ['View', 'Edit']) { if (vm === 'Edit') await U.edit();
    for (let i = 0; i < 12; i++) await U.press('Zoom in', 450); await look(vm + ', 12 clicks on +'); await U.shot(vm + '_plus');
    // from there it goes on: slide, turn away, and out again
    const a = await M.cam(); await U.press('Zoom out', 500); const b = await M.cam(); U.ok(b.dist > a.dist * 1.2, vm + ': the first click on - goes out again'); await U.press('Fit to the screen', 900);
    await M.wheel(mid, Array.from({ length: 40 }, () => [0, -N * 6, 40, 72])); await U.wait(300); await look(vm + ', the wheel turned in for long'); await U.shot(vm + '_wheel'); await U.press('Fit to the screen', 900);
    await M.wheel(mid, Array.from({ length: 60 }, () => [0, -12, 16, 120]), { ctrl: true }); await U.wait(300); await look(vm + ', a long pinch'); await U.press('Fit to the screen', 900);
    await plan(true); for (let i = 0; i < 12; i++) await U.press('Zoom in', 450); await look(vm + ', Plan, 12 clicks on +'); await U.shot(vm + '_plan'); await U.press('Fit to the screen', 900); await plan(false);
    // and as far out as it goes
    await M.wheel(mid, Array.from({ length: 40 }, () => [0, N * 6, 40, -72])); await U.wait(300); const o = await M.cam(); U.ok(o.dist < 2000 && (await seen()).rooms >= 1, vm + ': as far out as it goes the farm is still there (' + o.dist.toFixed(0) + ' m)'); await U.press('Fit to the screen', 900);
    // inside a room one can go much nearer
    { const p = await M.spot('room', 'g2'); await U.at(p.x, p.y, 1700); } for (let i = 0; i < 12; i++) await U.press('Zoom in', 450); await look(vm + ', in a room, 12 clicks on +'); await U.shot(vm + '_room'); await M.home(); await U.press('Fit to the screen', 900); }
});
