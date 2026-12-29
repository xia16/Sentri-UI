// a silo of the sample farm stands in no room and against none: it goes along the back edge of the zone, and stays behind the farm
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uZsilo', async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.press('Zoom out', 600);
  const sil = () => U.peek(() => { const f = window.__flow, o = []; f.lsRoot.traverse((m) => { if (!m.isInstancedMesh || m.material !== f.lm.silo) return; for (let i = 0; i < m.count; i++) { const e = m.instanceMatrix.array; o.push([Math.round((e[i * 16 + 12] - f.off.x) * 10) / 10, Math.round((e[i * 16 + 14] - f.off.z) * 10) / 10]); } }); return o; });
  const a = await sil(); U.say('before', a); U.ok(a.length === 2, 'two silos');
  await U.press('Add room', 1000); await H.click(await H.pt(a[0][0], a[0][1] - 13), 2800); await H.farm(); await U.wait(800); const s = await H.st(), r = H.by(s, 'Room 5'), b = await sil(); U.say('after', b, r); await U.press('3D', 1500); await U.shot('1farm');
  U.ok(b.length === 2 && b.every((p) => s.rooms.every((q) => p[0] < q.b[0] - 4 || p[0] > q.b[2] + 4 || p[1] < q.b[1] - 4 || p[1] > q.b[3] + 4)), 'no silo stands in a room or against one'); U.ok(b.every((p) => p[1] < -55), 'they stay behind the farm');
});
