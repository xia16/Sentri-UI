const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c7', async (U) => { await U.farm(); await U.edit(); const pg = U.page;
  const labs = () => U.peek(() => { const f = window.__flow, o = {}; f.labels.forEach((L, k) => { const e = L.el; if (!e || !e.isConnected || !L.vis) return; const s = getComputedStyle(e); const t = (e.textContent || '').trim(); if (t) o[t] = +s.opacity; }); return o; });
  const base = await labs(); await U.tag('Gestation 1', 'room', 1500); await U.press('Add door', 800); await U.press('Done', 2500); const a = await labs(); U.say('names after Done in Add door', Object.entries(a).filter((x) => x[1] < 0.99).slice(0, 6), Object.keys(a).length); await U.shot('done');
  await U.press('Edit layout', 1800); U.say((await U.state()).level || ''); await U.key('Escape', 700); await U.key('Escape', 700); await U.shot('up');
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('Yard'); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500); await U.press('Straw yard', 700); await U.type('6'); await U.key('Enter', 700); await U.press('Fit', 900).catch(() => 0); await U.shot('straw');
  await U.key('Escape', 500); const n0 = Object.keys(await labs()); await U.shot('closed'); U.say('names', n0.join(' '));
  await U.tap('[data-fl="rsz:open"]', 600); await U.press('Delete room', 1500); await U.shot('deleted'); await U.tap('[data-fl="undo"]', 1500).catch(async () => { await U.press('Undo', 1500); }); await U.shot('undone'); });
