// a pen of weaners opened over the card of a batch: Esc goes from the pig to the pen and from the pen back to the batch, one step each, and the batch stays on; the X of the pen ends both
process.env.DBG = process.env.DBG || '1'; // (it looks into the page of Farm view)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wPenBatch', async (U) => {
  const V = require('../../tools/viewhands.cjs')(U), st = () => U.peek(() => { const f = window.__l3, O = f.ovS(), b = f.ui().bv; return O.panel + '/' + (b ? b.id : ''); }), is = async (w, t) => { const s = await st(); U.ok(s === w, t + ': ' + s); };
  await U.farm(); await V.room('fr2'); await V.pen('A9'); await U.press('Batch 32', 1200); await V.up(); await V.room('n1'); await is('batch/32', 'the batch, in the nursery');
  await V.pen('A3', 2500); await is('gp/32', 'the pen over it'); await U.shot('pen'); const p = await V.penPt('A3'); await U.at(p.x, p.y, 1500); await is('gppig/32', 'a pig of the pen'); await U.key('Escape', 1300); await is('gp/32', 'Esc: the pen'); await U.key('Escape', 1500); await is('batch/32', 'Esc: the batch'); await U.shot('back');
  await V.pen('A3', 2500); await U.press('Select', 1500); await is('batch/32', 'Select in the pen: the batch beside the picking'); await U.press('Cancel', 1300); await V.pen('A3', 2500); await U.tap('[data-a="gpx"]', 1500); await is('/', 'the X of the pen');
}, { vw: 1440, vh: 900 });
