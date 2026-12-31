// 14, Farm view: with scrollbars that are always shown no card, list or menu has a bar along its bottom or cuts what stands in it. The cards that no button of this page opens (tasks come from the Treatment page, batches from their page) are opened the way those pages do it
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p14v', async (U) => {
  const C = require(process.env.FLOW + '/tools/cards.cjs')(U), V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), g = (f, a) => U.peek(f, a);
  const step = async (n, fn, shot) => { try { await fn(); await C.whole(n, shot); } catch (e) { U.ok(false, n + ' was not reached: ' + String(e.message || e).slice(0, 160)); await U.shot('stuck_' + n.replace(/\W+/g, '_')); } }, act = (a) => g((a) => window.__l3.ovAct(a), a);
  await U.farm(); await C.whole('farm, chat open');
  await step('devices of the farm', () => U.press('Devices', 1200)); for (const k of ['kd:camera', 'kd:feeder', 'kd:climate']) { await step('kind ' + k, () => U.tap('[data-a="' + k + '"]', 900)); await U.press('Back', 500).catch(() => 0); if (!(await U.has('[data-a="kd:climate"]'))) { await U.key('Escape', 500); if (!(await U.has('[data-a="kd:climate"]'))) await U.press('Devices', 900); } } await U.key('Escape', 500); await act('close');
  await step('more view', () => U.press('More view', 700), true); await U.key('Escape', 400);
  await V.room('g3'); await step('devices of a room', () => U.press('Devices', 1200)); const ds = await g(() => [...document.querySelectorAll('[data-zone="panel"] [data-a^="dv:"]')].map((e) => e.getAttribute('data-a'))); for (const d of [...new Set(ds)].slice(0, 5)) { await step('device ' + d, () => U.tap('[data-a="' + d + '"]', 900)); await U.press('Back', 600).catch(() => 0); if (!(await U.has('[data-a="' + ds[0] + '"]'))) { await act('close'); await U.press('Devices', 900); } } await act('close');
  await step('lane', () => U.tag('A', 'lane', 900)); await U.key('Escape', 500);
  await step('pen', () => V.pen('A2'), true); await step('pig', () => U.tap('[data-a="gpneed"]', 1000), true);
  const tabs = await g(() => [...document.querySelectorAll('[data-zone="panel"] [data-a]')].map((e) => e.getAttribute('data-a'))); for (const t of [...new Set(tabs)].filter((x) => /tab|log|perf|more|all/i.test(x)).slice(0, 5)) { await step('pig ' + t, () => U.tap('[data-a="' + t + '"]', 800)); await U.press('Back', 600); }
  await U.key('Escape', 500); await U.key('Escape', 800);
  await step('select', async () => { await U.press('Select', 900); await V.pen('A1', 800); }); await U.press('Cancel', 800).catch(() => 0);
  for (const p of ['list', 'batch', 'dates', 'pigs']) await step('batches: ' + p, async () => { await g((p) => { const f = window.__l3; f.openBatch('32'); f.ovSet({ panel: p, batchId: '32', hist: [], pop: '' }); }, p); await U.wait(900); });
  await act('close');
  for (const id of await g(() => Object.keys(window.__l3.tkDefs()))) await step('task ' + id, async () => { await g((id) => window.dispatchEvent(new CustomEvent('sentri:task', { detail: { id: id } })), id); await U.wait(1300); });
});
