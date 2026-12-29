// 20: a stall put against the wall that has the gate and the trough: it stands there beside the gate, the pen keeps its size (the click did nothing, and the stall was gone without a word).
// Round 37: in the middle of that wall it would stand in front of the gate, which has no place left there: it is not placed, and the words say why (qS8)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p20b', async (U) => {
  const ed = () => U.peek(() => { const e = window.__flow.FL.ed; return e ? { stalls: e.parts.filter((p) => p.kind === 'stalls').reduce((a, p) => a + (p.n || 1), 0), size: e.w + ' x ' + e.l, hand: !!e.drag } : null; });
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2400); await U.tag('A', 'lane', 1000);
  for (const [g, id] of [['Nursery', 'flatdeck'], ['Sick pigs', 'sick']]) {
    await U.press('Add pens', 700); await U.press('Custom pen', 1500); const sel = '[data-has][aria-label^="' + g + '"]'; if (await U.peek((s) => document.querySelector(s).getAttribute('aria-expanded') === 'false', sel)) await U.tap(sel, 500);
    await U.tap('[data-fl="np:pick:' + id + '"]', 1800); const e0 = await ed(); await U.press('Add part', 700); await U.press('Stalls', 700);
    const c = await U.peek(() => { const f = window.__flow, g = f.flE.group.position, q = f.flS(new f.T.Vector3(g.x - f.FL.ed.w / 200 * 0.8, 0.06, g.z + f.FL.ed.l / 200 * 0.92)), b = f.renderer.domElement.getBoundingClientRect(); return [q.x + b.left, q.y + b.top]; });
    await U.page.mouse.move(c[0], c[1] - 80, { steps: 6 }); await U.page.mouse.move(c[0], c[1], { steps: 6 }); await U.wait(300); await U.at(c[0], c[1], 1200); const e = await ed(); await U.shot(id);
    U.ok(e && e.stalls === 1 && e.size === e0.size && !e.hand, id + ': one stall at the front wall, ' + JSON.stringify(e)); await U.key('Meta+z', 700); const u = await ed(); U.ok(u && u.stalls === 0, 'Undo takes it out');
    for (let i = 0; i < 3 && await ed(); i++) await U.press('Cancel', 1200);
  }
});
