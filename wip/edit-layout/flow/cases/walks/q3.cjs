// a farm of one's own, built by hand, with a quarantine 35 m off: Suggest paths lays no short path that leads nowhere, and says that Quarantine has none. A path drawn to it by hand: then nothing is said
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q3', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), L = require('../../tools/farmlib.cjs').lib(U); await L.empty();
  await L.room(0, 0, 'Room 1', []); await L.room(14, 0, 'Room 2', []); await L.zone(6, -60, 'Quarantine'); await H.home(); await L.room(6, -60, 'Quarantine 1', []); await H.home(); await U.press('Fit to the screen', 1200); U.say(JSON.stringify(await L.rooms())); await U.shot('farm');
  const ways = () => U.peek(() => window.__flow.pathDoc().map((p) => ({ id: p.id, len: Math.round(p.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - p.pts[i][0], b[1] - p.pts[i][1]), 0)) / 100 })));
  const go = async (say) => { await U.press('Add path', 800); await U.press('Suggest paths', 1000); const w = await ways(), t = await U.peek(() => { const q = window.__flow.ui().toast; return q ? q.text : ''; }); await U.shot(say); U.say(say, JSON.stringify(w), t); return { w, t }; };
  const a = await go('suggest'); U.ok(a.w.length > 0 && a.w.every((p) => p.len > 2), 'every path is longer than a few steps: ' + a.w.map((p) => p.len + ' m').join(', ')); U.ok(/No path to Quarantine 1/.test(a.t), 'it says that Quarantine 1 has none: ' + a.t);
  await U.key('ControlOrMeta+z', 900); U.ok(!(await ways()).length, 'one Undo takes them back');
  const at = await U.peek(() => ['Quarantine 1', 'Room 1'].map((n) => { const f = window.__flow, id = f.M().rooms.find((r) => r.name === n).id, d = f.pathDoorSpots().find((q) => q.rid === id); return [d.sx, d.sz]; })); await H.draw(at); U.ok((await H.paths()).length === 1, 'a path drawn from Quarantine 1 to Room 1'); for (let i = 0; i < 3; i++) await U.key('Escape', 300);
  const b = await go('after_drawing'); U.ok(!/No path/.test(b.t) && b.w.every((p) => p.len > 2), 'then every room has one: ' + b.t);
});
