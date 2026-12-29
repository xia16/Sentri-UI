// A30: a walkway across all lanes is one walkway: a typed width goes to every lane, as the dot does, and the card and the green floor say so
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA30', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.tag('B', 'lane', 1200);
 const gaps = (s) => s.lanes.slice(0, 4).map((l) => (l.runs[1] ? l.runs[1].gap : 0)).join(' '); // (E, with larger pens, is cut 0.4 m off: it belongs to it too, uC30)
 await U.press('Add a walkway across', 1200); await U.press('Add the walkway', 1500); let s = await K.see(U); U.ok(gaps(s) === '100 100 100 100', 'cut in every lane: ' + gaps(s));
 await U.tap('[data-fl="towalk:1"]', 1000); await U.shot('card'); let t = await U.panel(); U.ok(/Through lanes A, B, C, D and E/.test(t), 'the card: ' + t.slice(0, 60));
 const d = (await K.dots(U, '[data-gap]'))[0]; await U.drag(d, { x: d.x + 15, y: d.y - 30 }, { hold: 200 }); s = await K.see(U); const g = gaps(s).split(' '); U.ok(+g[0] > 100 && g.every((x) => x === g[0]), 'dragged: ' + gaps(s)); await U.key('Meta+z', 1200); s = await K.see(U); U.ok(gaps(s) === '100 100 100 100', 'Undo: ' + gaps(s));
 if (!(s.pk && s.pk.k === 'walk')) { await U.tag('B', 'lane', 1200); await U.tap('[data-fl="towalk:1"]', 1000); }
 const h = s.past; await K.set(U, 'ww', 3); s = await K.see(U); await U.shot('typed'); U.ok(gaps(s) === '300 300 300 300' && s.past === h + 1, 'typed 3: ' + gaps(s)); await U.key('Escape', 600);
 await U.key('Meta+z', 1200); s = await K.see(U); U.ok(gaps(s) === '100 100 100 100', 'one Undo: ' + gaps(s)); await U.key('Meta+Shift+z', 1200); s = await K.see(U); U.ok(gaps(s) === '300 300 300 300', 'Redo: ' + gaps(s));
});
