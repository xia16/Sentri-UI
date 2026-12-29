// L15: at 1280 x 720 a path is drawn, a room is moved, Cmd+Z: the whole farm stays in sight
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uL15', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), see = async (t) => { const q = await U.peek(() => { const f = window.__flow, el = f.renderer.domElement.getBoundingClientRect(), M = f.M(), b = f.bbox(M.rooms.filter((r) => r.at)), z = M.zones.map((x) => f.rectOf('zone', x.id)).filter(Boolean), c = []; z.concat([b]).forEach((r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].forEach((p) => { const s = f.pathScr(p[0], p[1]); c.push([s.x - el.left, s.y - el.top]); })); return { l: Math.round(Math.min(...c.map((p) => p[0]))), r: Math.round(el.width - Math.max(...c.map((p) => p[0]))), t: Math.round(Math.min(...c.map((p) => p[1]))), b: Math.round(el.height - Math.max(...c.map((p) => p[1]))), cam: [f.cam.tx, f.cam.tz, f.cam.dist].map((v) => Math.round(v * 10) / 10) }; }); await U.shot(t); U.ok(q.l >= -2 && q.r >= -2, t + ': ' + JSON.stringify(q)); return q; };
  await U.farm(); await U.edit(); const a = await see('0');
  for (const mode of ['3D', 'Plan']) { await U.press(mode, 1500); await see(mode + '_1');
    await U.press('Add path', 1000); await H.click(await H.farm(-20, 20), 500); await H.click(await H.farm(20, 20), 500); await U.key('Enter', 1500); await see(mode + '_2path'); await U.key('Escape', 700); await U.key('Escape', 700);
    for (const [n, dx, dz] of [['Sick room', 0, 6], ['Gestation 1', -22, 8], ['Quarantine 1', 20, -8]]) {
      const t = (await U.tags('room')).find((x) => x.text.indexOf(n) >= 0), d = await H.farm(0, 0), e = await H.farm(dx, dz); await U.drag({ x: t.x, y: t.y }, { x: t.x + e.x - d.x, y: t.y + e.y - d.y }, { hold: 200, rest: 400, ms: 1800 }); await U.shot(mode + '_moved_' + n.replace(' ', '')); await U.key('Meta+z', 1800); await see(mode + '_undo_' + n.replace(' ', '')); }
    await U.key('Meta+z', 1500); }
}, { vw: 1280, vh: 720 });
