// F20: what an open camera sees is laid over the pen floors, also where those stand high: the Sick room, Gestation 3, Quarantine 1; the pole stays on the ground. (round 42)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF20', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  const see = () => U.peek(() => { const f = window.__l3, rm = f.rooms.find((r) => r.id === f.ui().roomId), T = f.T, v = new T.Vector3(), on = rm.pgp.cam.children.filter((c) => c.visible), fy = f.vwFy || 0; let flat = 1e9, pole = 1e9; rm.g.updateMatrixWorld(true);
    on.forEach((cw) => cw.children.forEach((m) => { const p = m.geometry && m.geometry.attributes.position; if (!p) return; const y = v.setFromMatrixPosition(m.matrixWorld).y; if (m.type === 'Line' || p.count === 3) flat = Math.min(flat, y); else { m.geometry.computeBoundingBox(); pole = Math.min(pole, y + m.geometry.boundingBox.min.y * m.scale.y); } }));
    return { n: on.length, over: Math.round((flat - f.Y.YF - fy) * 100) / 100, floor: Math.round(fy * 100) / 100, pole: Math.round((pole - f.Y.YF) * 100) / 100 }; });
  await U.farm();
  for (const rid of ['sick', 'g3', 'q1', 'n2']) {
    await V.room(rid); await U.press('Devices', 1200); await U.tap('[data-zone="panel"] [data-a^="dv:' + rid + '-cam"]', 1600); let s = await see(); await U.shot(rid + '_3d');
    U.ok(s.n === 1 && s.over > 0.02 && s.over < 0.2, rid + ', in 3D: ' + JSON.stringify(s)); await U.press('Plan', 1300); s = await see(); await U.shot(rid + '_plan'); U.ok(s.n === 1 && s.over > 0.02 && s.over < 0.2, rid + ', in Plan: ' + JSON.stringify(s)); await U.press('3D', 1200); await V.back(''); await V.up();
  }
  // opened at once, while the floor is still rising
  await V.room('sick'); await U.press('Devices', 300); await U.tap('[data-zone="panel"] [data-a^="dv:sick-cam"]', 1500); const s = await see(); U.ok(s.over > 0.02 && s.over < 0.2, 'opened at once: ' + JSON.stringify(s));
  U.ok(!U.errs.length, 'no errors');
});
