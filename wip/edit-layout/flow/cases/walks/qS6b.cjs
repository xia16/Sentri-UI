// S6: a lane with one short group of pens is dragged along the room too, seen from above, in a turned room, in a room with lane A at the right, and in a room with a set size
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), L2 = require(process.env.FLOW + '/tools/lanes2_lib.cjs'), K = L2.K;
walk('qS6b', async (U) => {
  await U.farm(); await U.edit();
  const at = () => U.peek(() => { const f = window.__flow, p = f.Dv().room[f.flRoom().id].pens.filter((x) => /^B/.test(x.code)), v = p.map((x) => x.v); return { u: Math.round(p[0].u), v: Math.round((Math.min(...v) + Math.max(...v)) / 2), L: Math.round(f.flGeom().L), n: p.length, out: (f.Dv().room[f.flRoom().id].out || []).length, st: f.hist.past.length }; });
  const lanes = [{ name: 'A', runs: [{ type: 'nurs', n: 20 }] }, { name: 'B', gap: 150, runs: [{ type: 'nurs', n: 2 }] }];
  const CASES = [['from above', { lanes: lanes }], ['3D, turned', { lanes: lanes, rot: 90 }, '3D'], ['lane A at the right', { lanes: lanes, aLeft: false }], ['set size', { lanes: lanes, outline: L2.box(1000, 3400) }]];
  for (const [nm, room, view] of CASES) {
    await L2.start(U, Object.assign({ name: 'Barn 7' }, JSON.parse(JSON.stringify(room))), view); const a = await at(), p = await U.pt(a.u, a.v), q = await U.pt(a.u, a.v + 900);
    await U.drag(p, q, { steps: 20, hold: 200 }); await U.wait(500); const b = await at(); await U.shot(nm.replace(/\W+/g, '_')); U.ok(b.v > a.v + 700 && b.v < a.v + 1100, nm + ': the pens went ' + (b.v - a.v) + ' cm along, asked 900'); U.ok(b.L === a.L && !b.out && b.st === a.st + 1, nm + ': the room keeps its length, all inside, one step ' + JSON.stringify([a, b]));
    await U.key('Meta+z', 800); const c = await at(); U.ok(c.v === a.v, nm + ': Undo'); if (view === '3D') await U.press('Plan', 500);
  }
});
