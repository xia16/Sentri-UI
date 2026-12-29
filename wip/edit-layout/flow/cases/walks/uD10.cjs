// uD10.cjs (D10): with How many, feeding stations and drop feeders stop where the pen is full, and none stands through a wall
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD10', async (U) => {
  const out = async () => { const e = await P.ed(U), i = e.parts.findIndex((p) => p.k === 'feeder'), b = (await P.drawn(U))[i].box; return { n: (e.parts[i].opt || {}).n || 1, over: Math.max(-e.w / 2 - b[0], b[2] - e.w / 2, -e.l / 2 - b[1], b[3] - e.l / 2), msg: e.msg, b: b }; };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await U.tap('[data-fl="np:pick:esf"]', 1800); await U.tap('[data-fl="ed:part:0"]', 900);
  for (let i = 0; i < 9; i++) await U.tap('[data-fl="ed:dn:1"]', 500); let q = await out(); await U.shot('esf'); U.ok(q.over <= 3 && q.n >= 5 && /^There is room for \d+ here$/.test(q.msg), q.n + ' stations, over the wall ' + q.over + ' cm: ' + q.msg);
  await P.set(U, 'eddn', '12'); q = await out(); U.ok(q.over <= 3, '12 typed: ' + q.n + ', ' + q.msg); await U.tap('[data-fl="ed:turn"]', 900); q = await out(); await U.shot('turned'); U.ok(q.over <= 3, 'turned: ' + q.over + ' cm over, ' + (await P.ed(U)).msg); await U.key('Escape', 600); await P.set(U, 'edw', '6'); q = await out(); U.ok(q.over <= 3, 'the pen made smaller: ' + q.over + ' cm over at ' + (await P.ed(U)).w);
});
