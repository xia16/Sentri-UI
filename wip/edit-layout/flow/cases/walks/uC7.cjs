// C7 and C8: a room with a corner cut off gets a larger 'Space at the door' as a rectangle does: the walls give way, no pen stands outside, the field stays on the card, one Undo; and the size is in whole steps of 10 cm
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC7', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), s = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), z = f.flSize(r); return { out: f.flPast(f.Dv().room[r.id]), w: z.W, l: z.L, c: r.outline ? r.outline.length : 4, dw: !!document.querySelector('[data-fl-in="dw"]') }; });
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Reshape walls', 1200);
  const p = await U.pt(1910, 3530), q = await U.pt(1460, 2830); await U.drag(p, q, { hold: 200 }); await U.tap('[data-fl="shape:close"]', 900); if (!(await U.has('[data-fl-in="dw"]'))) await U.press('Exact sizes', 900); const a = await s(), n = await H.past(); await U.shot('0cut'); U.ok(a.c > 4 && !a.out && a.dw, 'a corner is cut off, all pens inside: ' + JSON.stringify(a));
  for (const v of ['3', '30']) { await H.set('[data-fl-in="dw"]', v); const b = await s(), t = await H.said(); await U.shot('dw' + v); U.ok(!b.out && b.dw && b.c > 4, v + ' m at the door: ' + JSON.stringify(b) + ' ' + t.msg); U.ok(Math.abs(b.w % 10) < 0.01 && Math.abs(b.l % 10) < 0.01, 'whole steps of 10 cm: ' + b.w + ' x ' + b.l); }
  await U.key('Escape', 400); await U.key('Meta+z', 1200); await U.key('Meta+z', 1200); const c = await s(); U.ok(JSON.stringify([c.w, c.l, c.out]) === JSON.stringify([a.w, a.l, a.out]) && (await H.past()) === n, 'two Undos for two numbers: ' + JSON.stringify(c) + ', steps ' + (await H.past()) + ' of ' + n);
});
