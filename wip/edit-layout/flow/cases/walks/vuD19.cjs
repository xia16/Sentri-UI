// D19: after a visit to Edit layout a click on the first sow of a lane opens her card, as before.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD19', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), hold = async (p) => { await U.page.mouse.move(p.x, p.y); await U.wait(250); await U.page.mouse.down(); await U.wait(170); await U.page.mouse.up(); await U.wait(1700); };
  const big = () => U.peek(() => { const b = [...document.querySelectorAll('button')].find((e) => /^Lane A/.test(e.getAttribute('aria-label') || '') && e.getBoundingClientRect().width > 1); if (!b) return ''; const r = b.getBoundingClientRect(), h = (d) => { const e = document.elementFromPoint(r.left + r.width / 2, r.top - d); return !!e && (e === b || b.contains(e)); }; return h(6); });
  await U.farm(); await V.room('g1'); const p = await V.penPt('A1'), q = await V.penPt('C1'); await hold(p); const a = (await V.txt()).slice(0, 40); await V.back('g1'); await V.up();
  await U.edit(); await U.tag('Gestation 1', 'room', 2000).catch(() => 0); U.ok((await big()) === true, 'in Edit layout the letter can be pressed a little beside it as well'); await U.press('Done', 2500); if ((await V.view()) !== 'room') await V.room('g1'); await V.up(); await V.room('g1');
  await hold(p); const b = (await V.txt()).slice(0, 40); await U.shot('1_after'); U.ok(a === b && /Sow · A1/.test(b), 'A1: ' + a + ' | ' + b); await V.back('g1'); await hold(q); const c = (await V.txt()).slice(0, 40); U.ok(/Sow · C1/.test(c), 'C1: ' + c); await V.back('g1');
  await U.tag('A', 'lane', 1200); const l = await V.txt(); U.ok(/^Lane A/.test(l), 'the letter itself opens the lane: ' + l.slice(0, 40));
});
