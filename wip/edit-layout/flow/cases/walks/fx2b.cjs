// x2, side doors in the gap between Room 1 and Room 2: a click on a green dot takes that door, the second one ends the path.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('fx2b', async (U) => {
  const H = require('../rooms_hand.cjs')(U); await U.farm(); await U.edit(); const spots = () => U.peek(() => { const f = window.__flow; return f.pathDoorSpots().filter((q) => Math.abs(q.sx - q.x) > 0.3).map((d) => ({ n: f.M().rooms.find((r) => r.id === d.rid).name, x: d.x, z: d.z, sx: d.sx, sz: d.sz })); }), mine = async () => { const l = (await H.paths()).filter((p) => !p.auto); return l[l.length - 1]; };
  // (two doors that a person would put in with Add door: done here in the layout, the way there is not what is looked at)
  await U.peek(() => { const f = window.__flow, r = (n) => f.M().rooms.find((q) => q.name === n); f.op({ op: 'add_door', room: r('Farrowing Room 1').id, wall: 'right', offset: 1500 }); f.op({ op: 'add_door', room: r('Farrowing Room 2').id, wall: 'left', offset: 1920 }); f.sync('all'); });
  await U.wait(900); const l = await spots(); U.say(l); const a = l.find((q) => /Room 1$/.test(q.n)), b = l.find((q) => /Room 2$/.test(q.n)); if (!a || !b) { U.ok(false, 'two side doors'); return; }
  await U.press('Add path', 900); await H.click(await H.scr(a.sx, a.sz), 600); await U.hover(await H.scr(b.sx, b.sz), 600); await U.shot('before'); await H.click(await H.scr(b.sx, b.sz), 1100); const p = await mine(), at = (q, d) => Math.hypot(q[0] - d.x, q[1] - d.z) < 0.25; await U.shot('done');
  U.ok(!(await U.peek(() => !!window.__flow.pathDraw)), 'the second dot ends the path'); U.say(p); U.ok(p && at(p.pts[0], a) && at(p.pts[p.pts.length - 1], b), 'it runs from door to door'); U.ok(p && !(await H.inside(p.pts.slice(1, -1), p.w / 100)), 'and stays off the walls between them');
});
