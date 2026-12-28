// f11b: beside a room without pens: a click near the middle of the offered place takes it; the gap by a click, by dragging and by drawing
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f11b', async (U) => {
  const H = require('../rooms_hand.cjs')(U); await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 2000); const Q = await H.box('Quarantine 1');
  const last = () => U.peek(() => { const f = window.__flow, l = f.M().rooms, r = l[l.length - 1]; return { n: r.name, f: f.fp(r) }; }), out = async () => { await H.up('Add section'); await U.key('Meta+z', 1000); if (!(await U.buttons()).includes('Add section')) await H.up('Add section'); };
  const gapOf = (a, b, side) => (side > 0 ? a.x0 - b.x1 : b.x0 - a.x1), tag = async () => { const t = (await U.tags('ghost'))[0]; return t ? t.text : ''; };
  const offer = () => U.peek(() => { const s = window.__flow.flSug, e = window.__flow.flEnds; return [s].concat(e).map((q) => ({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 })); });
  const by = async (nm, f, side, gap, shot) => {
    await U.press('Add room', 1300); const o = (await offer()).find((q) => Math.abs(side > 0 ? q.x0 - f.x1 : q.x1 - f.x0) < 0.1), w = o ? o.x1 - o.x0 : 9.5, z = o ? (o.z0 + o.z1) / 2 : (f.z0 + f.z1) / 2, p = await H.scr(side > 0 ? f.x1 + gap + w / 2 : f.x0 - gap - w / 2, z);
    await U.hover({ x: p.x - 30, y: p.y - 20 }, 200); await U.hover(p, 500); const t = await tag(); if (shot) await U.shot(shot); await H.click(p, 1700); const r = await last(), g = gapOf(r.f, f, side); U.ok(r.n !== nm && Math.abs(g - gap) < 0.06, (side > 0 ? 'right of ' : 'left of ') + nm + ', meant ' + gap + ' m: ' + g.toFixed(2) + ' m'); U.ok(t.includes(gap ? gap + ' m from ' + nm : 'against ' + nm), 'the label said it before the click: ' + t); await out();
  };
  // near the middle of the offered place, not on it: taken all the same
  await U.press('Add room', 1300); const o = (await offer())[0]; await H.click(await H.scr((o.x0 + o.x1) / 2 + 0.5, (o.z0 + o.z1) / 2 + 2.5), 1700); const k = await last(); U.ok(Math.abs(k.f.x0 - o.x0) + Math.abs(k.f.z0 - o.z0) < 0.05, 'a click half a metre beside its middle takes the offered place');
  // that one has no pens: the same beside it, further along
  await H.up('Add section'); const E = k.f; for (const g of [0, 1, 2, 3]) await by(k.n, E, 1, g, g === 2 ? 'bare_2' : '');
  // dragged: the empty room 2 m off, then against (to 10 cm: since the third pass of round 34 a whole metre does not pull a room that is dragged, so that 2.4 m can be left)
  const t0 = (await U.tags('room')).find((q) => q.text.includes(k.n)), mx = (E.x0 + E.x1) / 2, mz = (E.z0 + E.z1) / 2, a = await H.scr(mx, mz), move = async (dx, shot) => { const b = await H.scr(mx + dx, mz), t = (await U.tags('room')).find((q) => q.text.includes(k.n)); await U.drag(t, { x: t.x + b.x - a.x, y: t.y + b.y - a.y }, { ms: 1300, mid: shot }); const r = await last(); await U.key('Meta+z', 900); return r.f.x0 - Q.x1; };
  for (const g of [1, 2, 3]) { const v = await move(g + 0.04, 'drag_' + g); U.ok(Math.abs(v - g) < 0.11, 'dragged ' + g + ' m off: ' + v.toFixed(2)); }
  { const v = await move(0.3, 'drag_0'); U.ok(Math.abs(v) < 0.03, 'dragged and let go 0.3 m off: it stays against it: ' + v.toFixed(2)); }
  await U.key('Meta+z', 1000);
  // drawn, from 1 and from 2 m beside it
  for (const g of [1, 2]) { await U.press('Add room', 1200); await U.drag(await H.scr(Q.x1 + g, Q.z0 + 2), await H.scr(Q.x1 + g + 8, Q.z1 - 1), { ms: 1700, mid: 'drawn_' + g }); const r = await last(); U.ok(r.n !== 'Quarantine 1' && Math.abs(r.f.x0 - Q.x1 - g) < 0.12, 'drawn from ' + g + ' m beside it: ' + (r.f.x0 - Q.x1).toFixed(2)); await out(); }
});
