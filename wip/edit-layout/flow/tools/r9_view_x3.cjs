const O = require('./one.cjs');
(async () => {
  const S = await O.open('x3'); const { page, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3000); const A = app();
  await A.getByText("Farm view", { exact: true }).first().click(); await page.waitForTimeout(5000);
  console.log(await A.evaluate(() => { const c = window.__l3, m = c.M(); return JSON.stringify({ types: m.types.map((t) => [t.id, t.name, t.w, t.l, t.preset, t.base, (t.uses || []).join('/'), !!t.parts]), rooms: m.rooms.map((r) => r.id + ':' + r.lanes.map((l) => (l.runs || []).map((u) => u.type + 'x' + u.n).join('+')).join('|') + (r.ends ? ' ends ' + JSON.stringify(r.ends.map((e) => e.runs.map((u) => u.type + 'x' + u.n))) : '')), cells: Object.keys(c.IP.cell).map((k) => k + ':' + JSON.stringify(Object.values(c.IP.cell[k]).slice(0, 2))) , ph: c.rooms.map((rm) => rm.id + ':' + [...new Set(rm.pens.map((p) => p.t + '@' + p.h.toFixed(2) + ' ' + p.sx.toFixed(2) + 'x' + p.sz.toFixed(2) + ' f' + JSON.stringify(p.front) + (p.mirror ? 'M' : '')))].join(',')) }, null, 1); }));
  await close();
})();
