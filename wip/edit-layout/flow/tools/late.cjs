// fonts that arrive late, with a room's name on the screen
const { hands } = require('./farmer.cjs');
(async () => { const U = await hands('late', {}); await U.farm(); await U.wait(500);
  await U.edit(); await U.wait(1500); const F = await (async () => { for (const f of U.page.frames()) { try { if (await f.evaluate(() => !!window.__flow)) return f; } catch (e) {} } })(); const n = await F.evaluate(() => { const v = window.__flow; let n = 0; v.labels.forEach((L) => { if (L.kind === 'room') n++; L.w = 0; if (L.ws) L.ws = []; }); v.dirty = true; return n; });
  await U.wait(1200); console.log(process.env.NAME, 'rooms named:', n, 'errors:', U.errs.length, U.errs[0] || ''); await U.page.screenshot({ path: process.env.OUT + '/late_' + process.env.NAME + '.png' }); await U.close(); })().catch((e) => { console.log('stopped', e.message.slice(0, 200)); process.exit(1); });
