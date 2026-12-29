// C30: a walkway put through all lanes is one walkway, also where the pens of the lanes let its pieces stand apart: one name, all of it lit, its dot, a typed width and Delete go for all of it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC30', async (U) => {
  const gaps = async () => { const s = await K.see(U); return s.lanes.map((l) => l.runs.slice(1).map((q) => Math.round(q.gap)).join('+') || '-').join(' '); }, count = async (n) => { await K.set(U, 'rn:0', n); };
  const lit = () => U.peek(() => { const f = window.__flow, w = f.FL.pk && f.flWalkOf(f.flGeom(), f.FL.pk); return w ? { name: w.name, n: (w.qs || [w.q]).length } : null; });
  const up = async (m) => { const v = await U.peek(() => { const f = window.__flow, q = f.flScale(f.flRm(), 300, 800); return { x: q.vx, y: q.vy }; }), d = (await K.dots(U, '[data-gap]'))[0]; if (!U.ok(!!d, 'it has a dot')) return; await U.drag(d, { x: d.x + v.x * m, y: d.y + v.y * m }, { ms: 1300 }); };
  await U.farm(); await U.edit(); await K.room(U, [1010, 760]); await U.press('Add the first lane', 900); await U.press('Gestation stall', 1200); await count(20);
  await U.press('Add lane', 900); await U.tap('[data-fl="spot:0:right"]', 1000); await U.press('Farrowing crate', 1300); await count(7);
  await U.press('Add a walkway across', 900); await U.press('Add the walkway', 1300); U.say(await gaps()); await U.press('Walkway 1 m', 1000); let l = await lit(); U.say(l, await U.panel()); U.ok(l && l.n === 2 && /lanes A and B/.test(l.name), 'the card names both lanes and both are lit: ' + (l && l.name)); await U.shot('1_two');
  await up(1.2); let q = await gaps(); U.ok(/^(\d{3}) \1$/.test(q) && q !== '100 100', 'the dot makes both wider: ' + q); await U.shot('2_wider');
  await up(-0.9); q = await gaps(); U.ok(/^(\d+) \1$/.test(q), 'and narrower: ' + q); l = await lit(); U.ok(l && l.n === 2, 'still one walkway'); await U.key('Meta+z', 800);
  await K.set(U, 'ww', '2'); q = await gaps(); U.ok(q === '200 200', 'a typed width: ' + q); await U.key('Escape', 700); await U.key('Escape', 700); if ((await U.peek(() => window.__flow.ui().view)) !== 'room') U.say('at the farm'); else { await U.key('Escape', 900); }
  // the sample farm: five lanes, the last one far out of line with the others
  await U.press('Farm', 900).catch(() => 0); await U.tag('Gestation 1', 'room'); await U.tag('B', 'lane', 1200); await U.press('Add a walkway across', 1000); await U.press('Add the walkway', 1300); await U.press('Walkway 1 m', 1100); q = await gaps(); const n = (q.match(/100/g) || []).length; l = await lit(); await U.shot('3_gestation'); U.ok(l && l.n === n, 'Gestation 1: it went through ' + n + ' lanes (' + q + '), the card says: ' + (l && l.name));
  await up(1); const q2 = await gaps(); U.ok(!/100/.test(q2) && new Set(q2.split(' ').filter((x) => x !== '-')).size === 1, 'the dot moves all of them: ' + q2); await U.shot('4_pulled');
});
