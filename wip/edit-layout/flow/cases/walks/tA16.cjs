// A suggested path is deleted, then a room is turned: the room gets a way that goes on to the others, and the deleted path stays away
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA16', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), all = () => U.peek(() => window.__flow.pathDoc().map((p) => ({ id: p.id, w: (p.w || 120) / 100, pts: p.pts.map((q) => [q[0] / 100, q[1] / 100]) })));
  // the paths that touch no other one and no road
  const alone = () => U.peek(() => { const f = window.__flow, P = f.pathDoc().map((p) => ({ id: p.id, w: f.pathWm(p), pts: f.pathPts(p) })), R = f.pathRoad(), gap = (e, h) => Math.min(...h.pts.slice(1).map((b, i) => { const a = h.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((e.x - a.x) * dx + (e.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - e.x, a.z + dz * t - e.z); })) - h.w / 2, E = (p) => [p.pts[0], p.pts[p.pts.length - 1]]; return P.filter((p) => !P.some((q) => q !== p && (E(p).some((e) => gap(e, q) < 0.3) || E(q).some((e) => gap(e, p) < 0.3))) && !E(p).some((e) => R && e.z > R.z - 1)).map((p) => p.id + ' ' + JSON.stringify(p.pts)); });
  await U.farm(); await U.edit(); await U.press('Add path', 900); await U.press('Suggest paths', 1600); const far = (await all()).filter((p) => p.pts.some((q) => q[0] > 135)); U.ok(far.length === 1, 'the long path to Quarantine 1');
  await H.click(await H.scr(141.9, -30), 1000); await U.key('Delete', 1200); await U.key('Escape', 600); const n = (await all()).length; U.ok(!(await all()).some((p) => p.pts.some((q) => q[0] > 135)), 'it is deleted'); await H.home();
  await U.tag('Nursery 2', 'room', 2400); await U.press('Room details', 800); await U.press('Turn the room', 1500); await H.home(); const l = await alone(); U.ok(!l.length, 'no path leads to nothing: ' + l.join(' | ')); U.say(n, await all());
  U.ok(!(await all()).some((p) => p.pts.some((q) => q[0] > 137 && q[1] < -20)), 'the deleted path stays away'); await U.press('Plan', 1500); await U.shot('turned');
  for (let i = 0; i < 2; i++) await U.key('ControlOrMeta+z', 900); await U.shot('undone'); U.ok((await all()).length === far.length + n, 'Undo twice: all paths are back (' + (await all()).length + ')');
});
