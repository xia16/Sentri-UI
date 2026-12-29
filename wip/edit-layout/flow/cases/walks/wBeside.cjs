// Farm view, a room is open: a room beside it that is only partly in the picture has its name on the part that is seen, and a click on it opens that room
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wBeside', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), names = async () => { await U.page.mouse.move(960, 34); await U.wait(500); return (await U.tags('room')).map((q) => q.room); };
  // where each name stands: over its own room, and not over the open one
  const own = () => U.peek(() => { const f = window.__l3, u = f.ui(), b = f.renderer.domElement.getBoundingClientRect(), out = []; f.labels.forEach((L) => { if (L.kind !== 'room' || !L.vis) return; const v = new f.T.Vector2(L.sx / b.width * 2 - 1, 1 - L.sy / b.height * 2), p = new f.T.Vector3(); f.ray.setFromCamera(v, f.camera); f.ray.ray.intersectPlane(new f.T.Plane(new f.T.Vector3(0, 1, 0), -f.Y.YS), p); const r = f.M().rooms.find((q) => q.id === L.roomId), F = f.fp(r); if (!f.inside(F, p.x - f.off.x, p.z - f.off.z)) out.push(L.roomId); }); return out; });
  await U.farm(); await V.room('g2'); const t = (await U.tags('room')).find((q) => q.room === 'g3'); await U.at(t.x, t.y, 2400); let n = await names(); await U.shot('g3'); U.ok(n.includes('g2') && n.includes('sick'), 'in Gestation 3: ' + n); U.ok(!(await own()).length, 'each name stands on its own room ' + await own());
  const s = (await U.tags('room')).find((q) => q.room === 'g2'); await U.at(s.x, s.y, 2400); U.ok((await U.peek(() => window.__l3.ui().roomId)) === 'g2', 'a click on the name opens it');
  for (const id of ['g3', 'fr1', 'fr3', 'n1', 'sick', 'q1']) { await V.up(); await V.room(id); for (const w of ['3D', 'Plan']) { await U.press(w, 1300); n = await names(); await U.shot(id + w); const o = await own(); U.say(id, w, n); U.ok(!o.length, id + ' ' + w + ': on their own rooms ' + o); } await U.press('3D', 1200); }
  await V.up(); await V.room('g3'); await V.pen('A2', 1700); n = await names(); await U.shot('pen'); U.say('a pen open', n);
  U.ok(!U.errs.length, 'no errors');
});
