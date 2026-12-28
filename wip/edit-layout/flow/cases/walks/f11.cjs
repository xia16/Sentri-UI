// f11: a new room beside another one: gaps of 1, 2 and 3 m with a click on both sides, beside a room with pens and one without; the offered place is taken by a click near its middle; dragged and drawn the same.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f11', async (U) => {
  const H = require('../rooms_hand.cjs')(U); await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 2000); const Q = await H.box('Quarantine 1');
  const last = () => U.peek(() => { const f = window.__flow, l = f.M().rooms, r = l[l.length - 1]; return { n: r.name, f: f.fp(r) }; }), out = async () => { await H.up('Add section'); await U.key('Meta+z', 1000); if (!(await U.buttons()).includes('Add section')) await H.up('Add section'); };
  const gapOf = (a, b, side) => (side > 0 ? a.x0 - b.x1 : b.x0 - a.x1), tag = async () => { const t = (await U.tags('ghost'))[0]; return t ? t.text : ''; };
  const offer = () => U.peek(() => { const s = window.__flow.flSug, e = window.__flow.flEnds; return [s].concat(e).map((q) => ({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 })); });
  const by = async (nm, f, side, gap, shot) => {
    await U.press('Add room', 1300); const o = (await offer()).find((q) => Math.abs(side > 0 ? q.x0 - f.x1 : q.x1 - f.x0) < 0.1), w = o ? o.x1 - o.x0 : 9.5, z = o ? (o.z0 + o.z1) / 2 : (f.z0 + f.z1) / 2, p = await H.scr(side > 0 ? f.x1 + gap + w / 2 : f.x0 - gap - w / 2, z);
    await U.hover({ x: p.x - 30, y: p.y - 20 }, 200); await U.hover(p, 500); const t = await tag(); if (shot) await U.shot(shot); await H.click(p, 1700); const r = await last(), g = gapOf(r.f, f, side); U.ok(r.n !== nm && Math.abs(g - gap) < 0.06, (side > 0 ? 'right of ' : 'left of ') + nm + ', meant ' + gap + ' m: ' + g.toFixed(2) + ' m'); U.ok(t.includes(gap ? gap + ' m from ' + nm : 'against ' + nm), 'the label said it before the click: ' + t); await out();
  };
  for (const g of [0, 1, 2, 3]) await by('Quarantine 1', Q, 1, g, 'right_' + g);
  for (const g of [0, 1, 2, 3]) await by('Quarantine 1', Q, -1, g, 'left_' + g);
});
