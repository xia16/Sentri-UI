// round 36, dev point 09: 3D and Plan keep the place one looks at, and how near it is. In Edit layout and in Farm view, at the farm and in a room, in the middle of a path and of a zone
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('p09', async (U) => { const M = way(U);
  // what lies in the middle of the free part of the map, how many pixels a metre is there, how the view is turned, and whether everything of the level is in sight
  const see = () => U.peek(() => { const c = window.__l3 || window.__flow, u = c.ui(), I = c.insets(u), b = c.renderer.domElement.getBoundingClientRect(); const g = c.pathGroundXY(b.left + (I.l + c.W - I.r) / 2, b.top + (I.t + c.H - I.b) / 2) || { x: 1e6, z: 1e6 };
    const a = c.pathScr(g.x, g.z), r = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const p = c.pathScr(g.x + Math.cos(k * Math.PI / 8), g.z + Math.sin(k * Math.PI / 8)); return Math.hypot(p.x - a.x, p.y - a.y); }), rs = u.view === 'room' ? c.M().rooms.filter((q) => q.id === u.roomId) : c.M().rooms;
    return { x: g.x, z: g.z, px: Math.max(...r), yaw: c.cam.yaw, plan: !!u.plan, up: c.cam.pitch > 1.5, all: rs.every((q) => { const f = c.fp(q); return [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]].every((k) => { const p = c.pathScr(k[0], k[1]); return p.x > b.left - 2 && p.x < b.right + 2 && p.y > b.top - 2 && p.y < b.bottom + 2; }); }) }; });
  const near = (a, b, m, w) => U.ok(Math.hypot(a.x - b.x, a.z - b.z) * a.px < 14 && Math.abs(b.px / a.px - 1) < 0.05, w + ': the middle moved ' + Math.round(Math.hypot(a.x - b.x, a.z - b.z) * a.px) + ' px, a metre was ' + a.px.toFixed(1) + ' px and is ' + b.px.toFixed(1));
  const zoomTo = async (kind, id, n) => { const p = await M.spot(kind, id); await U.page.mouse.move(p.x, p.y); for (let i = 0; i < n; i++) { await U.page.mouse.wheel(0, -120); await U.wait(60); } await U.wait(500); };
  const drag = async (dx, dy) => { const f = await M.fr(); await U.page.mouse.move(f.x + 700 * f.k, f.y + 480 * f.k); await U.page.mouse.down({ button: 'right' }); for (let i = 1; i <= 10; i++) { await U.page.mouse.move(f.x + (700 + dx * i / 10) * f.k, f.y + (480 + dy * i / 10) * f.k); await U.wait(16); } await U.page.mouse.up({ button: 'right' }); await U.wait(500); };
  const both = async (w) => { const a = await see(); await U.press('Plan', 1500); const p = await see(); U.ok(p.up && p.plan, w + ': from above'); near(a, p, 0, w + ', Plan'); await U.press('3D', 1500); const b = await see(); U.ok(!b.up && !b.plan, w + ': 3D again'); near(p, b, 0, w + ', 3D again'); U.ok(Math.abs(b.yaw - a.yaw) < 0.02, w + ': turned as it was (' + a.yaw.toFixed(2) + ', ' + b.yaw.toFixed(2) + ')'); return a; };
  await U.farm();
  // the whole farm stays the whole farm
  { const a = await see(); await U.press('Plan', 1500); const p = await see(); U.ok(a.all && p.all, 'Farm view, whole farm: whole in Plan'); await U.press('3D', 1500); const b = await see(); U.ok(b.all, 'and whole in 3D'); near(a, b, 0, 'and as it was'); }
  await zoomTo('room', 'fr2', 9); await both('Farm view, near a room'); await drag(260, 60); await both('Farm view, near a room, turned'); await U.shot('view_turned');
  await U.press('Fit to the screen', 1200);
  await U.edit(); { const a = await see(); await U.press('Plan', 1500); const p = await see(); U.ok(a.all && p.all, 'Edit layout, whole farm: whole in Plan'); await U.press('3D', 1500); U.ok((await see()).all, 'and whole in 3D'); }
  // in the middle of a path
  await zoomTo('room', 'n1', 5); await U.press('Add path', 700); { const f = await M.fr(); const d = await U.peek(() => { const c = window.__l3 || window.__flow, r = c.M().rooms.find((q) => q.id === 'n1'), q = c.fp(r), b = c.renderer.domElement.getBoundingClientRect(); for (let z = q.z1; z > q.z0; z -= 1) { const p = c.pathScr(q.x0 - 2.5, z); if (p.y < b.bottom - 120 && p.y > b.top + 110 && document.elementFromPoint(p.x, p.y) === c.renderer.domElement) return p; } return { x: 700, y: 450 }; }); await U.at(f.x + d.x * f.k, f.y + d.y * f.k, 500); }
  const pts = () => U.peek(() => { const c = window.__l3 || window.__flow; return c.pathDraw && c.pathDraw.pts ? c.pathDraw.pts.length : 0; }), n0 = await pts(); U.ok(n0 >= 1, 'a path is begun: ' + n0); await U.shot('path_3d'); await both('Edit layout, a path is being drawn'); await U.press('Plan', 1500); await U.shot('path_plan'); U.ok(await pts() === n0, 'the path is still being drawn'); await U.press('3D', 1500); await U.key('Escape'); await U.key('Escape');
  // twice, quickly
  { const a = await see(); await U.press('Plan', 150); await U.press('3D', 150); await U.press('Plan', 1500); near(a, await see(), 0, 'pressed three times quickly'); await U.press('3D', 1500); }
  // while a zone is being put down
  await U.press('Add zone', 700); await both('Edit layout, a zone is being added'); await U.key('Escape');
  await U.press('Fit to the screen', 1200);
  // in a room
  await U.tag('Gestation 2', 'room'); { const a = await see(); await U.press('Plan', 1500); const p = await see(); U.ok(a.all && p.all, 'a room as a whole: whole in Plan'); await U.press('3D', 1500); U.ok((await see()).all, 'and whole in 3D'); }
  { const f = await M.fr(); await U.page.mouse.move(f.x + 420 * f.k, f.y + 420 * f.k); for (let i = 0; i < 9; i++) { await U.page.mouse.wheel(0, -120); await U.wait(60); } await U.wait(500); } await both('Edit layout, near in a room'); await U.shot('room_3d'); await U.press('Plan', 1500); await U.shot('room_plan'); await U.press('3D', 1500);
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
