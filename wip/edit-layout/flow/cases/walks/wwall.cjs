// round 45, 4b27 and 4b28: a wall that is pulled by hand moves only itself. Lanes, main door and devices stay where they are on the farm, on whichever side it is (the dots on the walls, with the details of the room open)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wwall', async (U) => {
  await U.farm(); await U.edit(); await U.tag(process.env.RM || 'Nursery 1', 'room'); await U.press('Plan', 1500);
  // where the things of the room are on the farm, cm
  const at = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), D = f.Dv().room[r.id], w = (u, v) => { const p = f.E.worldAt(r, g, u, v); return [Math.round(p.x), Math.round(p.z)]; }, o = {}; D.pens.forEach((p) => { o['pen ' + p.code] = w(p.u, p.v); }); D.doors.forEach((x, i) => { o['door ' + i] = w(x.u, x.v); }); (D.devices || []).forEach((x) => { if (x.at === 'wall' || x.at === 'room') o[x.id] = w(x.u, x.v); }); const b = f.E.wallBox(r, g); return { o, box: b, W: g.W, L: g.L }; });
  for (const [s, k, sg] of [['x0', 0, -1], ['x1', 0, 1], ['z1', 1, 1], ['z0', 1, -1]]) {
    await U.key('Escape', 700); if (!(await U.peek(() => !!window.__flow.flRoom()))) await U.tag(process.env.RM || 'Nursery 1', 'room');
    await U.tap('[data-fl="rsz:open"]', 900); const a = await at(), g = await U.peek((s) => { const f = window.__flow, q = f.flWallGrip(s), b = f.flEl.getBoundingClientRect(), p = { x: q.x + b.left, y: q.y + b.top }; return { x: p.x, y: p.y }; }, s), b0 = await (await U.A.frameElement()).boundingBox(), kk = b0.width / await U.A.evaluate(() => innerWidth), p = { x: b0.x + g.x * kk, y: b0.y + g.y * kk };
    await U.drag(p, { x: p.x + (k ? 0 : sg * 45), y: p.y + (k ? sg * 45 : 0) }, { hold: 200, rest: 400 }); await U.wait(700); await U.shot(s);
    const b = await at(), gone = Math.abs(b.box[s] - a.box[s]), off = Object.keys(a.o).filter((n) => { const m = a.o[n], q = b.o[n], on = Math.abs(m[k] - a.box[s]) < 30; return !q || Math.abs(q[k] - m[k] - (on ? sg * gone : 0)) > 2 || Math.abs(q[1 - k] - m[1 - k]) > 2; });
    U.ok(gone > 100, s + ': the wall went ' + gone + ' cm'); U.ok(!off.length, s + ': nothing else went' + (off.length ? ', but ' + off.length + ': ' + off.slice(0, 5).join(', ') : '')); U.ok(['x0', 'x1', 'z0', 'z1'].every((e) => e === s || Math.abs(a.box[e] - b.box[e]) <= 1), s + ': the three other walls stay');
    await U.tap('[data-fl="undo"]', 1200); const c = await at(); U.ok(JSON.stringify(c) === JSON.stringify(a), s + ': Undo brings it back');
  }
});
