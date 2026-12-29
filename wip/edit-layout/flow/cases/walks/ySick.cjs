// round 41: a pen type let go on the + at the end of a lane goes into that lane, however thin the strip is that the + stands on (Sick room: 15 cm between lane A and the lane across the back). On the lane across itself it goes into that one
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('ySick', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 2200);
  const n = () => U.peek(() => { const f = window.__flow, g = f.flGeom(); return f.flRows(g).map((l) => l.name + ':' + (l.runs || []).map((q) => q.n).join('+')).join(' '); });
  for (const v of ['3D', 'Plan']) {
    await U.press(v, 1500);
    for (const i of [0, 1, 2]) {
      await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); const n0 = await n(), b = await U.locBox(U.A.locator('[data-pre]').first()), m = U.page.mouse; await m.move(b.x + 40, b.y + 20); await m.down(); await m.move(b.x - 80, b.y + 60, { steps: 8 }); await U.wait(200);
      const t = await U.peek((i) => { const f = window.__flow, F = f.FL, b = f.flEl.getBoundingClientRect(), g = f.flGeom(), L = f.flLane(g, i), C = f.flLane(g, g.lanes.length); if (i < 2) { const q = F.tg.find((x) => x.key === 'e' + i + ':end'), s = f.flScr(f.flRm(), L.um, (L.end + g.ends[0].v0) / 2); return { x: s.x + b.left, y: s.y + b.top, ring: q && [q.x, q.y], gap: g.ends[0].v0 - L.end }; } const s = f.flSpot(f.flRm(), g, C, C.um, (C.s + C.end) / 2); return { x: s.x + b.left, y: s.y + b.top }; }, i);
      await m.move(t.x, t.y, { steps: 16 }); await U.wait(400); const hot = await U.peek(() => { const f = window.__flow; return f.FL.drag && f.FL.drag.over; }); if (i === 0) await U.shot(v + '_held'); await m.up(); await U.wait(1500); const n1 = await n(); if (i === 0) await U.shot(v + '_after');
      const ch = n1.split(' ').filter((s, k) => s !== n0.split(' ')[k]).map((s) => s.split(':')[0]).join(); U.say(v, i, t, hot, n0, '->', n1); U.ok(ch === 'ABC'[i], v + ': let go at ' + (i < 2 ? 'the + behind lane ' + 'AB'[i] : 'lane C') + ' it goes into ' + (ch || 'none'));
      if (n1 !== n0) await U.tap('[data-fl="undo"]', 1000); for (let k = 0; k < 4 && ((await K.see(U)).sel || (await K.see(U)).pk); k++) await U.key('Escape', 600);
    }
  }
});
