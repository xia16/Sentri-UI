// D13 and what stood beside D17: who is still to be checked stays the same sow when pens go; the card, the count and the map agree about a sow that needs a look.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD13', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  // (what the map is coloured by, by the sow's own number)
  const st = (b, t, room) => U.peek(([b, t, room]) => { const f = window.__l3, o = {}; f.bvMembers(b).forEach((x) => { if (x.roomId === room) o[x.cell.tag || (x.cell.was || x.code)] = [f.bvState(b, x.roomId, x.code, t), x.code]; }); return { o: o, n: f.bvCounts(b, t) }; }, [b, t, room]);
  const list = (q) => Object.keys(q.o).filter((k) => q.o[k][0] !== 'checked').map((k) => k + '@' + q.o[k][1] + ' ' + q.o[k][0]).join(', '), moved = (a, b) => Object.keys(b.o).filter((k) => !a.o[k] || a.o[k][0] !== b.o[k][0]).map((k) => k + '@' + b.o[k][1] + ': ' + (a.o[k] || [])[0] + ' > ' + b.o[k][0]);
  await U.farm(); await V.room('fr2'); const a = await st('32', 'post', 'fr2'); U.say(a.n, list(a));
  await V.pen('A7'); const c7 = await V.txt(); await U.shot('1_A7'); U.ok(/Post-farrowing check.*To do/.test(c7) && Object.values(a.o).find((x) => x[1] === 'A7')[0] === 'todo', 'the card of A7 says To do, and so does the map: ' + (c7.match(/Post-farrowing.{0,60}/) || [''])[0]);
  await U.press('Batch 32', 1200); const cb = await V.txt(); U.say(cb.slice(0, 400)); await U.tap('[data-a="task:post"]', 1300); const ct = await V.txt(); U.say(ct.slice(0, 500)); await U.shot('2_task'); U.ok(new RegExp('To do ?' + a.n.todo + '\\b|\\b' + a.n.todo + ' ?To do').test(ct), 'the task counts ' + a.n.todo + ' to do'); await U.press('Close', 1300);
  await V.back('fr2'); await V.pen('A1'); const c1 = await V.txt(); await V.back('fr2');
  await U.edit(); await U.tag('A', 'lane', 1000); for (let i = 0; i < 3; i++) await U.tap('[data-fl="nminus:0"]', 700); await U.press('Done', 3000); const b = await st('32', 'post', 'fr2'); U.say(b.n, list(b)); U.ok(!moved(a, b).length && Object.keys(b.o).length === 48, 'three pens fewer: everybody else as before ' + moved(a, b).join(', '));
  await V.pen('A1'); const c2 = await V.txt(); U.ok(c1 === c2, 'the card of A1 says the same: ' + c2.slice(0, 160)); await U.shot('3_A1'); await V.back('fr2');
  await U.edit(); await U.tag('B', 'lane', 900); await U.tap('[data-fl="dellane"]', 1300); await U.press('Done', 3000); const d = await st('32', 'post', 'fr2'); U.say(d.n, list(d)); U.ok(!moved(a, d).length && Object.keys(d.o).length === 23, 'lane B gone: the same ' + moved(a, d).join(', '));
});
