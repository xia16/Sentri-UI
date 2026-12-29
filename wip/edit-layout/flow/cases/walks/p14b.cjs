// 14, the pen editor and the cards of the farm: the same as p14
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p14b', async (U) => {
  const C = require(process.env.FLOW + '/tools/cards.cjs')(U), step = async (n, fn, shot) => { try { await fn(); await C.whole(n, shot); } catch (e) { U.ok(false, n + ' was not reached: ' + String(e.message || e).slice(0, 160)); await U.shot('stuck_' + n.replace(/\W+/g, '_')); } };
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2600); await U.tag('A', 'lane', 900);
  await step('pen', () => U.press('Edit pen', 1700), true);
  await step('pen, sizes open', () => U.tap('[data-fl="ed:exact"]', 600), true);
  await step('parts to add', () => U.tap('[data-fl="ed:addpart"]', 800), true); await U.key('Escape', 500);
  const n = await U.A.locator('[data-edcard="type"] [data-fl^="ed:part:"]').count();
  for (let i = 0; i < Math.min(n, 5); i++) { await step('part ' + i, async () => { const b = await U.locBox(U.A.locator('[data-edcard="type"] [data-fl^="ed:part:"]').nth(i)); await U.at(b.x + 40, b.y + b.height / 2, 800); }, i === 0); if (i === 0 && (await U.has('[data-fl="ed:exact"][aria-expanded="false"]'))) await step('part, sizes open', () => U.tap('[data-fl="ed:exact"]', 600)); await U.key('Escape', 600); }
  for (const k of ['Floor', 'Walls', 'Sides', 'Slats']) { const b = await U.find(k); if (b) { await step(k, () => U.at(b.x + 40, b.y + b.height / 2, 800)); await U.key('Escape', 500); } }
  if (await U.peek(() => !!window.__flow.FL.ed)) await U.press('Back', 1500);
  await step('start from', async () => { if (!(await U.has('[data-panel]'))) await U.tag('A', 'lane', 900); await U.press('Add pens', 900); await U.tap('[data-fl="np:open"]', 1500); }, true);
});
