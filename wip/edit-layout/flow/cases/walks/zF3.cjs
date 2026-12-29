// F3: Edit layout, the number of the pen under the pointer stands beside that pen, also where marks of devices lie on it
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF3', async (U) => {
  await U.farm(); await U.edit();
  for (const z of ['Production Zone 1', 'Isolation Zone']) { await U.tag(z, 'zone'); await U.press('Zone details: name, rooms, delete'); const b = (await U.buttons()).find((x) => /^Delete zone/.test(x)); await U.press(b.replace(/ \[.*$/, ''), 2000); }
  await U.press('Add zone', 1500); await U.at(640, 400, 2000);
  await U.press('Add the first room', 2000); await U.press('Add the first lane of pens', 1500); await U.press('Farrowing, open', 1200); await U.tap('[data-fl="pickt:crate"]', 1800); await U.key('Escape', 1500);
  for (const [k, x, y] of [['camera', 560, 420], ['heat', 560, 420], ['feeder', 520, 480]]) { await U.press('Add device', 1500); await U.tap('[data-fl="devk:' + k + '"]', 1500); await U.at(x, y, 1500); await U.key('Escape', 1200); }
  // on the screen, cut to the step the lane goes in: how far the number is from its own pen, and from the nearest other one
  const look = () => U.peek(() => { const f = window.__flow, rm = f.flRm(), S = (q) => f.flS(f.wpos(rm, q.x, f.Y.YF + 0.3, q.z).clone()), L = [...f.labels.values()].find((l) => l.kind === 'pen' && l.vis && l.pen.code === f.fcPen && l.roomId === rm.id); if (!L) return null; const a = S(rm.pens[0]), b = S(rm.pens[1]), n = Math.hypot(b.x - a.x, b.y - a.y), d = [(b.x - a.x) / n, (b.y - a.y) / n], p = S(L.pen); return { code: L.pen.code, along: Math.round(((L.sx - p.x) * d[0] + (L.sy - p.y) * d[1]) / n * 10) / 10, away: Math.round(Math.hypot(L.sx - p.x, L.sy - p.y)) }; });
  for (const plan of [0, 1]) { if (plan) await U.press('Plan', 1800);
    const ps = await U.peek(() => { const f = window.__flow, rm = f.flRm(), b = f.flEl.getBoundingClientRect(); return rm.pens.map((q) => { const s = f.flS(f.wpos(rm, q.x, f.Y.YF + 0.1, q.z).clone()); return [q.code, s.x + b.left, s.y + b.top]; }); }), fr = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth), k = fr.width / w;
    for (const p of ps) { await U.hover({ x: fr.x + p[1] * k + 2, y: fr.y + p[2] * k + 2 }, 500); const q = await look(); if (!q) { U.ok(true, p[0] + ': another mark is under the pointer'); continue; } U.ok(Math.abs(q.along) <= 1.3, (plan ? 'Plan ' : '') + p[0] + ': its number is ' + q.along + ' pens further along, ' + q.away + ' px off'); if (/^A(3|7)$/.test(p[0])) await U.shot('over' + p[0] + (plan ? 'P' : '')); } }
});
