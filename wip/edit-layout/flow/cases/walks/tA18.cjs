// A18: a second door near the main door has its own name tag, and its arrow and its opening are the door: a click opens its card, a drag moves it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA18', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); let s = await K.see(U); const m = s.doors.find((d) => d.main);
 await U.press('Add door', 1000); let p = await U.pt(m.off - 300, 0); await K.held(U, p, 150, 1200); await U.key('Escape', 800); s = await K.see(U); const i = s.doors.findIndex((d) => !d.main), d = s.doors[i]; U.ok(s.doors.length === 2, 'two doors at ' + s.doors.map((x) => x.off + ' (' + x.w + ' wide)').join(', '));
 const at = async (out) => { const q = await U.peek((a) => { const f = window.__flow, g = f.flGeom(), x = g.doors[a[0]], w = f.E.worldAt(f.flRoom(), g, x.u + 0, x.v - a[1]); void w; return [x.u, x.v - a[1]]; }, [i, out]); return U.pt(q[0], q[1]); };
 // a place of the opening that no letter covers
 const free = async () => { const ls = await U.tags('lane'); for (const du of [0, -20, 20, -40, 40, -60, 60]) for (const out of [0, 10, 30]) { const q = await U.peek((a) => { const x = window.__flow.flGeom().doors[a[0]]; return [x.u + a[1], x.v - a[2]]; }, [i, du, out]), c = await U.pt(q[0], q[1]); if (!ls.some((l) => Math.abs(l.x - c.x) < l.w / 2 + 2 && Math.abs(l.y - c.y) < 19)) return c; } return null; };
 for (const v of ['3D', 'Plan']) {
  await U.press(v, 1600).catch(() => 0); const t = (await U.tags('door')).map((x) => x.text); await U.shot(v + '_rest'); U.ok(t.filter((x) => x === 'Door').length === 1 && t.filter((x) => x === 'Main door').length === 1, v + ', the tags: ' + t.join(', '));
  for (const [nm, out] of [['arrow', 150], ['opening', 0]]) {
   p = nm === 'arrow' ? await at(out) : await free(); if (!p) { console.log('   (' + v + ': the whole opening is under letters)'); continue; } await K.held(U, p, 150, 1000); s = await K.see(U); await U.shot(v + '_' + nm); U.ok(s.pk && s.pk.k === 'door' && s.pk.i === i, v + ', a click on the ' + nm + ': ' + JSON.stringify(s.pk || s.sel)); const t2 = (await U.tags('door')).map((x) => x.text); U.ok(t2.length === 2, 'both tags while its card is open: ' + t2.join(', ')); await U.key('Escape', 700); await U.key('Escape', 700); if (!(await K.see(U)).lanes.length) await U.tag('Gestation 1', 'room');
   const h = (await K.see(U)).past, e = await U.pt(d.off - 200, 0), e0 = await U.pt(d.off, 0); await U.drag(p, { x: p.x + e.x - e0.x, y: p.y + e.y - e0.y }, { hold: 200 }); s = await K.see(U); U.ok(Math.abs(s.doors[i].off - (d.off - 200)) < 40, v + ', dragged by the ' + nm + ': ' + d.off + ' to ' + s.doors[i].off); await U.key('Escape', 500); while ((await K.see(U)).past > h) await U.key('Meta+z', 900);
  }
 }
 const t = (await U.tags('door')).find((x) => x.text === 'Door'); if (t) { await U.at(t.x, t.y, 1000); s = await K.see(U); U.ok(s.pk && s.pk.i === i, 'a click on its tag: ' + JSON.stringify(s.pk)); }
 // the letters of the lanes are still picked, by the letter and beside it
 await U.key('Escape', 600); const l = (await U.tags('lane')).find((x) => x.text === 'E'); await U.at(l.x, l.y, 1000); s = await K.see(U); U.ok(s.sel && s.sel.lane === 4, 'the letter E: ' + JSON.stringify(s.sel));
});
