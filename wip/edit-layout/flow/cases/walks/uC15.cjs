// C15: a wall is pulled: the pens and the main door stay where they stood. (Gestation 3: pens A1 and A3 jumped to the other side of their lane, the door to the other end; Quarantine 1: the door)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC15', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), d = f.Dv().room[r.id]; return { W: Math.round(g.W), door: g.doors.filter((x) => x.main).map((x) => Math.round(x.u))[0], pens: d.pens.map((p) => [p.code, Math.round(p.u), Math.round(p.v)].join()).join(' ') }; });
  await U.farm(); await U.edit();
  for (const n of (process.env.ROOMS || 'Gestation 3,Quarantine 1').split(',')) {
    await U.tag(n, 'room', 2200); await U.tap('[data-fl="rsz:open"]', 1200); const a = await st(); await U.shot(n.replace(/ /g, '') + '_0');
    for (const du of [50, 150, 400]) { await H.pull('wall:x1', du, 0); const b = await st(); await U.shot(n.replace(/ /g, '') + '_' + du); U.ok(b.W >= a.W + du - 30, n + ' ' + du + ' cm wider: ' + a.W + ' to ' + b.W); U.ok(b.pens === a.pens, n + ' +' + du + ': the pens stay'); U.ok(Math.abs(b.door - a.door) < 20, n + ' +' + du + ': the main door stays, ' + a.door + ' to ' + b.door); await U.key('Meta+z', 1200); const c = await st(); U.ok(c.pens === a.pens && c.door === a.door && c.W === a.W, 'Undo'); }
    // wider, and back again to where it was
    await H.pull('wall:x1', 150, 0); await H.pull('wall:x1', -150, 0); const d = await st(); U.ok(d.pens === a.pens && Math.abs(d.door - a.door) < 20, n + ' there and back: ' + a.W + ' to ' + d.W + ', door ' + d.door); await U.shot(n.replace(/ /g, '') + '_back'); await H.up();
  }
});
