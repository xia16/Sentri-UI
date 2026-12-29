// D18, the examples that name a sow by her pen: a treatment that runs in lanes B and D goes with its sows when lane B is called K; a sow whose pen is gone leaves the list.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD18c', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), open = async () => { await U.peek(() => { window.dispatchEvent(new CustomEvent('sentri:task', { detail: { id: 'rx09' } })); }); await U.wait(2500); }, lit = () => U.peek(() => { const f = window.__l3, C = f.IP.cell.g2, T = f.tkTask(); return Object.keys(C).filter((k) => C[k] && T.state('g2', k)).map((k) => k + ' ' + T.state('g2', k) + ' ' + C[k].tag); });
  const shut = async () => { for (let i = 0; i < 4; i++) await U.key('Escape', 700); await U.peek(() => { const f = window.__l3; (f.ovS().tks || []).slice().forEach((k) => f.tkClose(k)); }); await U.wait(600); };
  await U.farm(); await open(); const a = await lit(); U.say(a, (await V.txt()).slice(0, 300)); await U.shot('1_before'); U.ok(a.length === 4, 'four sows are treated'); await shut(); if ((await V.view()) !== 'room') await V.room('g2');
  await U.edit(); await U.tag('B', 'lane', 900); await U.tap('[data-fl-in="name"]', 500); await U.key('Meta+A', 100); await U.type('K'); await U.key('Enter', 1300); await U.shot('2_K'); await U.press('Done', 2800);
  await open(); const b = await lit(), t = await V.txt(); U.say(b, t.slice(0, 400)); await U.shot('3_after'); U.ok(a.map((x) => x.replace(/^\S+ /, '')).sort().join() === b.map((x) => x.replace(/^\S+ /, '')).sort().join() && b.some((x) => /^K15/.test(x)), 'the same four sows, two of them in lane K now');
});
