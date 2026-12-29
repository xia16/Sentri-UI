// D18: a pig stays with her own pen: a lane renamed, deleted, made anew with an old letter, letters changed round.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD18', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), tag = (w, c) => String(w[c] || 'none').split(':')[0], n = (w) => Object.keys(w).length;
  const ren = async (l, t) => { await U.tag(l, 'lane', 900); await U.tap('[data-fl-in="name"]', 500); await U.key('Meta+A', 100); await U.type(t); await U.key('Enter', 1300); };
  const del = async (l) => { await U.tag(l, 'lane', 900); await U.tap('[data-fl="dellane"]', 1300); }, edit = () => U.press('Edit layout', 2300), done = () => U.press('Done', 2300);
  await U.farm(); await V.room('g2'); const w0 = await V.who('g2'), own = (w, m) => Object.keys(w).filter((c) => { const l = c.replace(/\d+$/, ''), f = m[l]; return !f || tag(w, c) !== tag(w0, f + c.slice(l.length)); });
  const same = async (what, m) => { const w = await V.who('g2'), bad = own(w, m), k = Object.values(m), all = Object.keys(w0).filter((c) => k.indexOf(c.replace(/\d+$/, '')) >= 0).length; U.ok(!bad.length && n(w) === all, what + ': ' + n(w) + ' of ' + all + ' sows, each in her own pen' + (bad.length ? ', wrong: ' + bad.slice(0, 5).map((c) => c + '=' + w[c]).join(' ') : '')); };
  await edit(); await ren('B', 'K'); await done(); await same('B is called K', { A: 'A', K: 'B', C: 'C', D: 'D' });
  await edit(); await del('A'); await done(); await same('then lane A is deleted', { K: 'B', C: 'C', D: 'D' }); await U.shot('1_K');
  await edit(); await ren('K', 'A'); await ren('C', 'B'); await ren('D', 'C'); await done(); await same('the letters closed up', { A: 'B', B: 'C', C: 'D' });
  await V.pen('A8', 2000); const card = await V.txt(); U.ok(card.includes(tag(w0, 'B8')), 'the card of A8 is the sow who stood in B8: ' + card.slice(0, 70)); await U.shot('2_card'); await V.back('g2');
});
