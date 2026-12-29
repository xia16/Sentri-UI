// D13, the nursery: the group that is behind on weight stays the same group when a pen before it goes.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD13b', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), late = () => U.peek(() => { const f = window.__l3; return f.bvMembers('31').filter((x) => f.bvState('31', x.roomId, x.code, 'nurs') === 'watch').map((x) => x.code + (x.cell.flag ? ' ' + x.cell.flag.why : '')); });
  await U.farm(); await V.room('n2'); U.say(await late()); await V.pen('A12'); const c0 = await V.txt(); await U.shot('1_A12'); await V.back('n2');
  await U.edit(); const p = await U.peek(() => { const d = window.__flow.Dv().room.n2.pens.find((q) => q.code === 'A1'); return [d.u, d.v]; }); for (let k = 0; k < 2; k++) { const q = await U.pt(p[0], p[1]); await U.at(q.x, q.y, 1300); } await U.shot('2_pen'); U.say((await U.panel()).slice(0, 80)); await U.key('Delete', 1300); await U.press('Done', 3000);
  const l = await late(); U.say(l); U.ok(l[0] === 'A11 Loose stools' && l[1] === 'B3' && l[2] === 'B19', 'it is A11 now, B3 and B19 as before: ' + l.join(', ')); await V.pen('A11'); const c1 = await V.txt(); await U.shot('3_A11'); U.ok(/Behind on weight/.test(c0) === /Behind on weight/.test(c1), 'her card: ' + c1.slice(0, 200));
});
