// xP3.cjs (P3): as many - as + give the pen back as it was: the lying area at its wall, a row in the middle of a longer pen in the middle. Each press is still one step for Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('xP3', async (U) => {
  const st = async () => { const e = await P.ed(U); return JSON.stringify([e.w, e.l, e.parts.map((p) => JSON.stringify(p)).sort()]); }, n = () => U.peek(() => window.__flow.FL.ed.hist.length), row = async () => { const e = await P.ed(U); await U.tap('[data-fl="ed:part:' + e.parts.findIndex((p) => p.k === 'stalls') + '"]', 900); };
  const area = async () => { const e = await P.ed(U), a = e.parts.find((p) => p.k === 'area'); return a ? Math.round(a.opt.z - a.opt.l / 2 + e.l / 2) : null; }, times = async (b, k) => { for (let i = 0; i < k; i++) await U.tap('[data-fl="ed:' + b + '"]', 450); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'tpen');
  await row(); const s0 = await st(), a0 = await area(); for (let r = 0; r < 3; r++) { await times('bplus', 4); await times('bminus', 4); } await U.shot('tpen'); U.ok((await st()) === s0, 'T-pen, three times 4 more and 4 fewer: the area ' + a0 + ' > ' + (await area()) + ' cm from its wall'); U.ok((await n()) === 24, (await n()) + ' presses, as many steps');
  await times('bplus', 2); const s2 = await st(); await U.key('Meta+z', 500); await U.key('Meta+z', 500); U.ok((await st()) === s0, 'two more, undone'); await U.key('Meta+Shift+z', 500); await U.key('Meta+Shift+z', 500); U.ok((await st()) === s2, 'and done again');
  await U.key('Escape', 500); await U.press('Cancel', 1800); await U.shot('cancel'); if (!(await U.find('Custom pen'))) await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'fpen'); await P.set(U, 'edl', '9'); await row(); const s1 = await st();
  await times('bplus', 5); await times('bminus', 5); await U.shot('row'); U.ok((await st()) === s1, 'a row in the middle of a pen of 9 m, 5 more and 5 fewer: ' + JSON.stringify((await P.ed(U)).parts.find((p) => p.k === 'stalls')));
});
