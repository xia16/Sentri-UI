// Farm view, other farms: seen whole in Plan every room has its name, also one by the edge of the map with a long name, and it stands on its own room. Zoomed out most of them still have one
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), { load } = require(process.env.FLOW + '/tools/viewfarm.cjs');
walk('wRoomNames', async (U) => {
  // rooms without a name, and names that stand away from their room
  const see = () => U.peek(() => { const f = window.__l3, o = { none: [], far: [], n: f.rooms.length }; f.rooms.forEach((rm) => { const L = f.labels.get('room:' + rm.id), b = new f.T.Box3().setFromObject(rm.g), c = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]].map((q) => { const v = new f.T.Vector3(q[0], 0, q[1]).project(f.camera); return [(v.x + 1) / 2 * f.W, (1 - v.y) / 2 * f.H]; }), at = (k, g) => g(...c.map((q) => q[k])); if (!L || !L.shown) o.none.push(rm.r.name); else if (L.sx < at(0, Math.min) - 45 || L.sx > at(0, Math.max) + 45 || L.sy < at(1, Math.min) - 45 || L.sy > at(1, Math.max) + 45) o.far.push(rm.r.name); }); return o; });
  await U.farm(); let s;
  for (const [file, out2] of [['cases/farms/odd.json', 3], ['cases/farms/h-farm.json', 4], ['cases/farms/two-wings.json', 3]]) {
    const n = file.replace(/.*\/|\.json/g, ''); await load(U, file); await U.press('Plan', 1300); await U.press('Fit to the screen', 1000); s = await see(); U.ok(!s.none.length && !s.far.length, n + ', seen whole: every room has its name ' + JSON.stringify(s)); await U.shot(n);
    await U.press('Zoom out', 700); await U.press('Zoom out', 700); s = await see(); U.ok(s.none.length <= out2 && !s.far.length, n + ', twice zoomed out: at most ' + out2 + ' without one ' + JSON.stringify(s)); await U.shot(n + '_out');
    // one that has none shows it when it is pointed at
    if (n === 'two-wings' && s.none.length) { const p = await U.peek((name) => { const f = window.__l3, rm = f.rooms.find((r) => r.r.name === name), b = new f.T.Box3().setFromObject(rm.g), m = b.getCenter(new f.T.Vector3()).project(f.camera), c = f.renderer.domElement.getBoundingClientRect(); return { x: c.left + (m.x + 1) / 2 * c.width, y: c.top + (1 - m.y) / 2 * c.height }; }, s.none[0]), V = require(process.env.FLOW + '/tools/viewhands.cjs')(U); await U.hover(await V.scr(p), 500); const h = await see(); U.ok(h.none.indexOf(s.none[0]) < 0, 'pointed at, ' + s.none[0] + ' shows its name ' + JSON.stringify(h.none)); await U.shot(n + '_point'); }
    await U.press('3D', 1000);
  }
  U.ok(!U.errs.length, 'no errors');
});
