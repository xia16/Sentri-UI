// faults 48 and 59: a room with another name has the same sows with the same facts. Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg48', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), card = async (id, pen) => { await V.pen(pen); const t = await V.txt(); return t; };
  await U.farm();
  for (const [id, pen, nm, old] of [['g1', 'A10', 'Dry sow house', 'Gestation 1'], ['fr2', 'A7', 'Sow house 7', 'Farrowing Room 2'], ['sick', 'B1', 'Farrowing overflow', 'Sick room']]) {
    await V.room(id); const a = await card(id, pen); await U.shot(id + '_before'); await V.back(id);
    await U.edit(); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl-in="rmname"]', 300); await U.key('Meta+a', 100); await U.type(nm); await U.key('Enter', 900); await U.key('Escape', 600); await U.press('Done', 1800);
    if ((await V.view()) !== 'room') await V.room(id);
    const b = await card(id, pen); await U.shot(id + '_after'); U.ok(a.includes(old) && b.includes(nm), 'the new name is on the card'); U.ok(a.replace(old, nm) === b, 'only the name is another\n   ' + a + '\n   ' + b); await V.back(id); await V.up();
  }
});
