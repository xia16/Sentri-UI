// 4a10: a doorway between two rooms stays whole when one of them is turned, is dragged along the wall or gets another size; when the rooms come apart, that is said
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wDoorway', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U);
  // every door of the two rooms: which doors lead into the other room, and which open on its bare wall
  const look = () => U.peek(() => { const f = window.__flow, d = f.M(), S = f.E.doorSites(d).filter((s) => /^Nursery [12]$/.test(f.roomById(s.room).name)); return { joined: S.filter((s) => s.to && s.to.kind === 'room').length, shut: S.filter((s) => !(s.to && s.to.kind === 'room') && d.rooms.some((r) => { if (r.id === s.room || !r.at) return false; const b = f.fp(r), x = s.x / 100 + s.nx * 0.2, z = s.z / 100 + s.nz * 0.2; return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; })).length, n: S.length }; });
  const ok = async (t, j) => { const q = await look(); U.ok(q.shut === 0 && q.joined === (j == null ? 2 : j), t + ': ' + JSON.stringify(q)); };
  await U.farm(); await U.edit(); const a = await H.fp('Nursery 1'), b = await H.fp('Nursery 2'), cx = (b.x0 + b.x1) / 2, cz = b.z0 + (b.z1 - b.z0) * 0.3;
  await U.drag(await H.farm(cx, cz), await H.farm(cx + a.x1 - b.x0, cz), { steps: 20, ms: 1500, hold: 200, rest: 400 });
  await U.tag('Nursery 2', 'room', 2500); await U.press('Add door', 1300); const c = await H.fp('Nursery 2'), w = await H.farm(c.x0, c.z0 + (c.z1 - c.z0) * 0.6); await U.hover(w, 700); await U.at(w.x, w.y, 1800); await ok('put in'); await U.key('Escape', 900);
  if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 1200);
  await U.press('Turn the room', 1800); await U.shot('1turned'); await ok('turned half round'); console.log('  ' + JSON.stringify(await H.said()));
  await U.press('Undo', 1500); await ok('Undo'); await U.press('Redo', 1500); await ok('Redo'); await U.press('Undo', 1500);
  await H.set('[data-fl-in="rml"]', '30', 1500).catch(() => 0); await U.shot('2short'); await ok('made shorter by its number'); await U.press('Undo', 1500);
  await H.up(); await U.press('Plan', 1500); const e = await H.fp('Nursery 2'), at = await H.farm((e.x0 + e.x1) / 2, e.z0 + 12), to = await H.farm((e.x0 + e.x1) / 2, e.z0 + 18); await U.drag(at, to, { steps: 16, ms: 1200, hold: 200, rest: 400 }); await U.shot('3along'); const g = await H.fp('Nursery 2'); console.log('  moved', JSON.stringify(e), JSON.stringify(g), JSON.stringify(await H.said())); U.ok(Math.abs(g.z0 - e.z0) > 2, 'it was dragged along the wall'); await ok('dragged along the wall');
  const p = await H.farm((g.x0 + g.x1) / 2, g.z0 + 12), q = await H.farm((g.x0 + g.x1) / 2 + 14, g.z0 + 12); await U.drag(p, q, { steps: 16, ms: 1200, hold: 200, rest: 400 }); await U.shot('4away'); const t = await H.said(); console.log('  ' + JSON.stringify(t)); await ok('dragged away', 0); U.ok(/Nursery 1 and Nursery 2 no longer share a doorway/.test(t.toast), 'it is said that the doorway is gone');
});
