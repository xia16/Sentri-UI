// 14 of the developers' second report: with scrollbars that are always shown no card of Edit layout has a bar along its bottom, nothing in it is cut, and its edges are the same with the bar and without
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p14', async (U) => {
  const C = require(process.env.FLOW + '/tools/cards.cjs')(U), step = async (n, fn, shot) => { try { await fn(); await C.whole(n, shot); } catch (e) { U.ok(false, n + ' was not reached: ' + String(e.message || e).slice(0, 160)); await U.shot('stuck_' + n.replace(/\W+/g, '_')); } };
  const free = async () => { for (let i = 0; i < 6 && await U.peek(() => { const F = window.__flow.FL; return F && (F.add || F.sel || F.pk || F.pick || F.ed) ? 1 : 0; }); i++) await U.key('Escape', 400); };
  await U.farm(); await U.edit();
  await step('zone', () => U.tag('Production Zone 1', null, 1500)); await U.key('Escape', 600);
  await U.tag('Nursery 2', 'room', 2600);
  await step('room details', () => U.tap('[data-fl="rsz:open"]', 800)); await step('duplicate room', () => U.press('Duplicate room', 900)); await free();
  await step('door', async () => { const t = (await U.tags('door'))[0]; await U.at(t.x, t.y, 900); }); await free();
  await step('kinds of device', () => U.press('Add device', 900), true); await free();
  await step('device', async () => { const t = (await U.tags('device'))[0]; await U.at(t.x, t.y, 900); }); await free();
  await step('lane', () => U.tag('A', 'lane', 900), true);
  await step('lane, sizes open', async () => { await U.tap('[data-fl="exact:group"]', 600); }, true);
  await step('another kind of pen', () => U.tap('[data-fl^="swap:"]', 900), true); await U.key('Escape', 500);
  await step('Add pens', () => U.press('Add pens', 900), true); await free();
  await step('empty lane', async () => { await U.press('Add lane', 1200); await U.tap('[data-fl^="spot:"],[data-fl^="endrow:"]', 1500); }, true);
  await step('new lane with pens', () => U.tap('[data-pre]', 1500), true);
  await step('two groups', async () => { await U.press('Add pens', 900); await U.tap('[data-pre] >> nth=2', 1500); }, true);
  await step('walkway across', async () => { await free(); await U.tag('A', 'lane', 900); await U.press('Add a walkway across', 900); });
});
