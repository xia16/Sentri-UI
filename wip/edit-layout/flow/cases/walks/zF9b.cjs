// round 42, F9 and F6 besides: the dots of two pens built as a pair stand clear of both gates, and a stall whose parts have one place does not ask to drag a part
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF9b', async (U) => {
  const line = () => U.peek(() => { const g = document.querySelector('[data-guide]'); return g ? g.innerText.trim() : ''; });
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Edit pen', 2000); U.ok((await line()) === 'Drag a dot to change the size of the pen', 'a stall whose parts have one place: ' + (await line())); await U.shot('stall'); await U.tap('[data-fl="ed:leave"]', 900);
  await U.key('Escape', 700); await U.key('Escape', 700); await U.tag('Nursery 1', 'room', 2200); await U.tag('A', 'lane', 1200);
  for (const id of ['grow', 'nursery', 'floorfed']) {
    await U.press('Add pens', 900).catch(() => 0); await U.press('Custom pen', 1500); await P.start(U, id); await U.tap('[data-fl="ed:pair"]', 1200); await U.shot(id); const w = (await P.ed(U)).w, ps = (await P.drawn(U)).filter((p) => p.box && /front|back/.test(p.at)), ds = await U.peek(() => { const f = window.__flow; return f.flEdDots(f.FL.ed).map((d) => ({ id: d.id, x: Math.round(d.x) })); });
    const on = []; ds.filter((d) => /:[fb]$/.test(d.id)).forEach((d) => ps.filter((p) => p.k === 'gate' && (p.at === 'front') === (d.id === 'pen:f')).forEach((p) => { const u = d.x > w / 2 ? w - d.x : d.x; if (u > p.box[0] - 4) if (u < p.box[2] + 4) on.push(d.id + ' at ' + d.x + ', the gate ' + p.box[0] + ' to ' + p.box[2]); if (Math.abs(d.x - w / 2) < 8) on.push(d.id + ' on the wall between them'); })); U.ok(!on.length && ds.length === 4, id + ' as a pair: ' + JSON.stringify(ds) + ' ' + on.join(', '));
    await U.tap('[data-fl="ed:cancel"]', 1500); if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900);
  }
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
