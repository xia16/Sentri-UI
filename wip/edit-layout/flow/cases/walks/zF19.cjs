// F19: Select and picking pens for the heat lamps are never on both: the second takes over, with the pens that were picked. (round 42)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF19', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), st = () => U.peek(() => { const f = window.__l3, u = f.ui(), O = f.ovS(); return { plan: !!u.plan, on: [O.picking ? 'lamps' : '', O.selecting ? 'select' : ''].filter(Boolean).join('+'), picked: (O.picked || []).join(' '), psel: (u.psel || []).join(' ') }; });
  const ctl = () => U.peek(() => !!document.querySelector('[data-a="vw:toPlan"]'));
  await U.farm(); await V.room('fr2'); await U.press('Select', 1200); await V.pen('A3', 700); await V.pen('A5', 700); await U.press('Devices', 1000); await U.press('Heat lamps', 1000); await U.press('Pick pens', 1400);
  let s = await st(); await U.shot('1pick'); U.ok(s.on === 'lamps' && s.picked === 'A3 A5' && s.psel === 'A3 A5', 'Pick pens after Select: the bar of the lamps, with the two pens: ' + JSON.stringify(s)); U.ok(/Apply to 2 pens/.test(await V.bar()), 'the bar says so');
  await U.press('Cancel', 1500); s = await st(); await U.shot('2cancel'); U.ok(!s.on && !s.plan && !s.psel && (await ctl()), 'Cancel ends it, one press, in 3D: ' + JSON.stringify(s) + ' ' + (await V.bar()).slice(-40));
  // (the lamps are still marked in the list and on the map: the mark opens their page as the tile does)
  await U.press('Devices', 1300); const m = (await U.tags('device'))[0]; await U.shot('2mark'); U.ok(!!m, 'the mark of the lamps on the map'); if (m) await U.at(m.x, m.y, 1300); U.ok(/^Heat lamps/.test(await V.txt()), 'a click on it opens their page: ' + (await V.txt()).slice(0, 30)); if (!/^Heat lamps/.test(await V.txt())) await U.tap('[data-zone="panel"] [data-a="dv:fr2-heat"]', 1200);
  await U.press('Pick pens', 1400); await V.pen('B3', 700); await U.press('Select', 1400); s = await st(); await U.shot('3select'); U.ok(s.on === 'select' && s.picked === 'B3' && s.plan && /1 sow/.test(await V.bar()) && !/Apply/.test(await V.bar()), 'Select while pens are picked for the lamps: ' + JSON.stringify(s));
  await V.pen('A3', 700); s = await st(); U.ok(s.picked === 'B3 A3', 'the next pen counts for Select: ' + s.picked); await U.press('Cancel', 1500); s = await st(); await U.shot('4cancel'); U.ok(!s.on && !s.plan && (await ctl()), 'Cancel ends it: ' + JSON.stringify(s));
  // there and back again, and Esc
  await U.press('Select', 1200); await V.pen('A3', 700); await U.press('Devices', 1000); await U.tap('[data-zone="panel"] [data-a="dv:fr2-heat"]', 1200); await U.press('Pick pens', 1400); await U.press('Select', 1200); await U.key('Escape', 1500); s = await st(); U.ok(!s.on && !s.plan && !s.psel, 'Esc after going there and back: ' + JSON.stringify(s));
  U.ok(!U.errs.length, 'no errors');
});
