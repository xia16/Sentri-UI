// C28: a space beside the letter of its lane is picked by a click on its middle and moved by a drag, in Plan as in 3D. C29: its row in the card shows no picture of a pen
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC28', async (U) => {
  const sp = async () => { const q = await U.peek(() => { const f = window.__flow, r = f.flRoom(), s = (f.Dv().room[r.id].spaces || [])[0], g = f.flGeom(); return s && { u: s.u, v: s.v, run: s.run, lane: s.lane, s: Math.round(f.flLane(g, s.lane).s) }; }); return q && Object.assign(q, { p: await U.pt(q.u, q.v) }); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.tag('E', 'lane', 1200); await U.press('Add space', 1000);
  await U.tap('[data-fl="stat:4"]', 1300); await U.key('Enter', 700); await U.key('Escape', 500); await U.tag('E', 'lane', 1200);
  const row = U.A.locator('[data-grow="1"]').first(), b = await U.locBox(row); await U.hover({ x: b.x + 90, y: b.y + 28 }, 1100); U.ok(!(await U.peek(() => [...document.querySelectorAll('[data-hovbig],[data-hovshow],canvas')].filter((e) => e.offsetWidth > 60 && e.offsetWidth < 600).length)), 'resting on the row Space shows no picture of a pen'); await U.shot('1_row');
  const gr = await U.locBox(U.A.locator('[data-grip="1"]').first()), g0 = await U.locBox(U.A.locator('[data-grow="0"]').first()); await U.drag({ x: gr.x + 14, y: gr.y + gr.height / 2 }, { x: gr.x + 14, y: g0.y - 20 }, { ms: 1200 }); U.ok((await sp()).run === 0, 'the space stands first in its lane');
  for (const m of ['Plan', '3D']) {
    await U.press(m, 1500); while ((await K.see(U)).sel) await U.key('Escape', 600); let s = await sp(); await K.held(U, s.p, 150, 1000); let k = await K.see(U); U.ok(k.sel && k.sel.lane === 4 && k.sel.run === 0, m + ': one click on its middle picks it: ' + JSON.stringify(k.sel)); await U.shot(m + '_picked');
    s = await sp(); const v = await U.peek(() => { const f = window.__flow, q = f.flScale(f.flRm(), 1700, 300); return { x: q.vx, y: q.vy }; }); await U.drag(s.p, { x: s.p.x + v.x, y: s.p.y + v.y }, { hold: 150, ms: 1000 }); let t = await sp(); U.ok(t.s === s.s && t.run === 0, m + ': a short drag moves neither the lane nor the space: ' + s.s + ' ' + t.s);
    s = await sp(); await U.drag(s.p, { x: s.p.x + v.x * 14, y: s.p.y + v.y * 14 }, { hold: 150, ms: 1200, steps: 24, mid: m + '_held' }); t = await sp(); U.ok(t.run > 0 && t.s === s.s, m + ': a long drag takes it past the pens, the lane stays: place ' + t.run); await U.key('Meta+z', 1200); U.ok((await sp()).run === 0, m + ': Undo');
  }
  // the letter still moves its lane
  await U.press('Plan', 1300); const t = (await U.tags('lane')).find((x) => x.text === 'E'), s = await sp(); await U.drag(t, { x: t.x, y: t.y - 50 }, { ms: 1200 }); U.ok((await sp()).s > s.s + 100, 'its letter moves the lane: ' + s.s + ' > ' + (await sp()).s);
});
