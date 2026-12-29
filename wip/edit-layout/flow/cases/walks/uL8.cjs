// uL8.cjs (L8): in a very narrow pen a wet-dry feeder does not go through the opposite wall; a drop feeder counts "From the left" from its own edge
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uL8', async (U) => {
  const feeder = async () => { const e = await P.ed(U), i = e.parts.findIndex((p) => p.k === 'feeder'); return { b: (await P.drawn(U))[i].box, w: e.w, i: i, msg: e.msg }; };
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await U.tap('[data-fl="np:pick:nurs"]', 1800);
  let q = await feeder(); await U.tap('[data-fl="ed:part:' + q.i + '"]', 900); await U.tap('[data-fl="ed:kind:wetdry"]', 900); await U.key('Escape', 600); await P.set(U, 'edw', '0.66'); q = await feeder(); await U.shot('narrow'); U.ok(q.b[0] >= -q.w / 2 - 3, 'the feeder starts at ' + q.b[0] + ', the pen at ' + -q.w / 2 + ': ' + q.msg);
  await P.set(U, 'edw', '1.5'); q = await feeder(); await U.tap('[data-fl="ed:part:' + q.i + '"]', 900); await U.tap('[data-fl="ed:kind:drop"]', 900); await P.set(U, 'edp-pz', '0'); q = await feeder(); const e = await P.ed(U); await U.shot('drop'); const pos = e.parts[q.i].pos; U.ok(Math.abs(pos - 50) * e.l / 100 > e.l / 2 - 16, 'the drop feeder at 0 m from the back: its middle ' + Math.round(e.l / 2 - Math.abs(pos - 50) * e.l / 100) + ' cm from the wall, ' + JSON.stringify(e.parts[q.i]));
});
