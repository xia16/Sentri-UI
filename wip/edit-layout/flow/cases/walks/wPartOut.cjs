// 4a12: the rooms that moved over for a part of a wall come back when that part is taken away: Delete corner, its corner or its outer wall dragged back, and Fit to the pens after Make it a rectangle
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wPartOut', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U);
  const at = () => U.peek(() => window.__flow.M().rooms.map((r) => [r.name, Math.round(window.__flow.fp(r).x0 * 100)])), off = (a, b) => a.filter((x, i) => Math.abs(x[1] - b[i][1]) > 2).map((x) => x[0]);
  const dots = async () => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth), k = b.width / w; return (await U.peek(() => [...document.querySelectorAll('[data-pull]')].map((e) => { const q = e.getBoundingClientRect(); return { k: e.getAttribute('data-pull'), x: q.x + q.width / 2, y: q.y + q.height / 2 }; }))).map((d) => ({ k: d.k, x: b.x + d.x * k, y: b.y + d.y * k })); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 1800); if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 900);
  await U.press('Reshape walls', 1000); const w0 = await at(), a = await U.pt(300, 300), b = await U.pt(900, 300), dx = b.x - a.x, dy = b.y - a.y;
  const out = async () => { const m = (await dots()).find((d) => d.k.startsWith('mid:1:')); await U.drag(m, { x: m.x + dx, y: m.y + dy }, { hold: 250, steps: 25, ms: 1600 }); const o = off(await at(), w0); U.ok(o.length > 5, 'a part of the wall pulled out: ' + o.length + ' rooms moved over'); }, corner = async (i) => (await dots()).find((d) => /corner|step/.test(d.k) && d.k.endsWith(':' + i));
  const back = async (t) => { const o = off(await at(), w0), s = await H.said(); U.ok(!o.length, t + ': every room is back ' + o.join(', ')); U.ok(!/moved over/.test(s.msg + s.toast), t + ': nothing is said about rooms that moved over: ' + JSON.stringify(s)); };
  await out(); await U.shot('1out'); let c = await corner(3); await U.at(c.x, c.y, 1000); await U.press('Delete corner', 1600); await U.shot('2deleted'); await back('Delete corner');
  await U.press('Undo', 1300); U.ok(off(await at(), w0).length > 5, 'Undo: moved over again'); await U.press('Redo', 1300); await back('Redo'); await U.press('Undo', 1300);
  await U.press('Undo', 1300); U.ok(!off(await at(), w0).length, 'Undo twice: as at the start');
  await out(); c = await corner(3); await U.drag(c, { x: c.x - dx, y: c.y - dy }, { hold: 250, steps: 25, ms: 1600 }); await U.shot('3dragged'); await back('the corner dragged back');
  await out(); await U.press('Make it a rectangle', 1500); U.ok(off(await at(), w0).length > 5, 'Make it a rectangle: as wide as the part, so they stay where they are'); await U.shot('4rect');
  await U.key('Escape', 900); if (!(await U.has('[data-fl="rsz:grow"]'))) await U.tap('[data-fl="rsz:open"]', 900); await U.press('Fit to the pens', 1600); await U.shot('5fit'); await back('Fit to the pens');
  await U.key('Escape', 700); await U.press('Plan', 1500); await U.shot('6plan');
});
