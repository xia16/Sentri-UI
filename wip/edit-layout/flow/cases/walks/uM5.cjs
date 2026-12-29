// uM5.cjs (M5): a choice that is on already makes no step of its own, and Undo brings back the last thing that changed
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uM5', async (U) => {
  const n = () => U.peek(() => window.__flow.FL.ed.hist.length), part = async (k) => { const e = await P.ed(U); await U.tap('[data-fl="ed:part:' + e.parts.findIndex((p) => p.k === k) + '"]', 900); };
  await P.open(U, 'Sick room', 'A'); await P.set(U, 'edw', '2.6'); U.ok((await n()) === 1, 'a width typed: one step');
  await part('gate'); await U.tap('[data-fl="ed:ghinge:right"]', 700); await U.tap('[data-fl="ed:leaves:1"]', 700); await U.shot('gate'); U.ok((await n()) === 1, 'the hinge and the leaf it has already: ' + (await n()) + ' step');
  await U.key('Escape', 600); await U.tap('[data-fl="ed:wallcard"]', 800); await U.tap('[data-fl="ed:side:left,solid"]', 600); await U.key('Escape', 600); await P.set(U, 'edw', '2.6'); U.ok((await n()) === 1, 'the wall and the width as they are: ' + (await n()) + ' step');
  await U.key('Meta+z', 700); U.ok((await P.ed(U)).w === 250, 'one Undo gives the width back: ' + (await P.ed(U)).w);
});
