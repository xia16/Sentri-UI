// zF33: a room grows and pushes the zone beside its own away. Turned half round and by quarters: the zone never comes back onto the ground of the other one, and Undo gives back exactly what was there. PART=quarter: a room that stands alone in its zone, which turns by quarters
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const quarter = process.env.PART === 'quarter', tag = quarter ? 'Quarantine 1' : 'Room 4', name = quarter ? tag : 'Farrowing Room 4', pens = quarter ? '22' : '40';
walk('zF33', async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U), doc = () => U.peek(() => JSON.stringify(window.__flow.M())); await U.farm(); await U.edit();
  await U.tag(tag, 'room', 2400); await U.tag('A', 'lane', 1200); await U.tap('[data-fl-in="rn:0"]', 300); await U.key('Meta+a', 80); await U.type(pens); await U.key('Enter', 1500); await H.clear('grown');
  await U.key('Escape', 500); await U.key('Escape', 500); const at = (await H.st()).at; if (at[3] !== name) await U.tag(tag, 'room', 2400);
  await U.tap('[data-fl="rsz:open"]', 1000);
  const face = () => U.peek(() => { const f = window.__flow; return f.flRoom().rot || 0; });
  for (let i = 0; i < 3; i++) {
    const r0 = await face(), d0 = await doc(); await U.press('Turn the room', 1800); const r1 = await face(), d1 = await doc(); await H.clear('turned from ' + r0 + ' to ' + r1); await U.shot('t' + i);
    await U.key('Meta+z', 1500); U.ok((await doc()) === d0, 'one Undo: the whole farm as it was'); await U.key('Meta+Shift+z', 1500); U.ok((await doc()) === d1, 'Redo');
  }
  await U.tap('[data-fl="back"]', 1500); if ((await H.st()).at[0] !== 'farm') await U.tap('[data-fl="back"]', 1500); await H.farm(); await U.press('Plan', 1800); await U.shot('farm');
});
