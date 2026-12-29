// A zone is removed and its rooms stay: fence, hedge and road stay round them, the view stays where it is with Undo, also when no zone is left (round 44)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wfence', async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit();
  const look = () => U.peek(() => {
    const f = window.__flow, o = f.off, root = f.lsRoot, b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; let silos = 0;
    if (root) root.children.forEach((m) => { if (m.material === f.lm.silo) silos = m.count; if (m.material !== f.lm.fence) return; const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const x = a[i * 16 + 12] - o.x, z = a[i * 16 + 14] - o.z; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); } });
    const c = f.tw ? f.tw.to : f.cam, u = f.ui(); return { grounds: !!root, silos: silos, fence: root ? Object.fromEntries(Object.entries(b).map((e) => [e[0], Math.round(e[1] * 10) / 10])) : null, out: f.M().rooms.filter((r) => { const q = f.fp(r); return !root || q.x0 < b.x0 || q.x1 > b.x1 || q.z0 < b.z0 || q.z1 > b.z1; }).map((r) => r.name), road: root ? f.siteRoad() : null, at: [u.zoneId, u.secId].join('/'), cam: [c.tx, c.tz, c.dist].map((v) => Math.round(v * 10) / 10), zones: f.M().zones.map((z) => z.name) };
  });
  const keep = async (n, what) => { await U.tag(n, what, 2000); await U.tap('[aria-label*="details:" i]', 1200); await U.press('Remove ' + (what === 'sec' ? 'section' : 'zone') + ', keep the rooms', 2500); };
  const near = (a, b, d) => a && b && ['x0', 'x1', 'z0', 'z1'].every((k) => Math.abs(a[k] - b[k]) <= d), same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.6);
  const s0 = await look(); U.say(s0); U.ok(!s0.out.length && s0.grounds, 'the fence is round every room');
  await keep('Isolation Zone', 'zone'); await H.farm(); const s1 = await look(); U.say(s1); await U.shot('1kept'); U.ok(!s1.out.length, 'Isolation Zone removed, rooms kept: every room is inside the fence ' + s1.out);
  await U.press('Undo', 2500); const s2 = await look(); await U.shot('2undo'); U.ok(s2.zones.length === s0.zones.length && same(s2.cam, s1.cam), 'Undo leaves the whole farm in view ' + s1.cam + ' > ' + s2.cam); U.ok(near(s2.fence, s0.fence, 0.2), 'and the fence is where it was');
  await U.press('Redo', 2500); await U.press('Undo', 2500); const s3 = await look(); U.ok(same(s3.cam, s1.cam), 'also after Redo and Undo again');
  await U.press('Redo', 2500); await keep('Production Zone 1', 'zone'); await H.farm(); const s4 = await look(); U.say(s4); await U.shot('4none'); U.ok(!s4.zones.length && s4.grounds && !s4.out.length && near(s4.fence, s0.fence, 4), 'no zone is left: the grounds stay round the rooms');
  U.ok(s4.road && Math.abs(s4.road.x - s0.road.x) < 1 && Math.abs(s4.road.r.z1 - s0.road.r.z1) < 1 && s4.silos === s0.silos, 'and the road and the silos stay'); await U.press('Plan', 1800); await U.shot('5plan'); await U.press('3D', 1800);
  await U.press('Undo', 2500); await U.press('Undo', 2500); const s5 = await look(); U.ok(near(s5.fence, s0.fence, 0.2) && Math.abs(s5.road.x - s0.road.x) < 0.1, 'two Undos: as it was');
  // one level down: a section of a zone
  await U.tag('Production Zone 1', 'zone', 2000); await keep('Nursery', 'sec'); await U.press('Fit to the screen', 1800); const c1 = await look(); await U.press('Undo', 2500); const c2 = await look(); await U.shot('6sec'); U.ok(same(c1.cam, c2.cam) && c1.at === c2.at, 'Undo of Remove section leaves the view where it is ' + c1.cam + ' > ' + c2.cam);
});
