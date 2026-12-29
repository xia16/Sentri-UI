const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// a dot that is only clicked changes nothing; pulled, it is one step that Undo takes back exactly
walk('c16', async (U) => {
  const st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(); return { rec: f.hjson() === f.hist.cur, past: f.hist.past.length, room: JSON.stringify(r), W: Math.round(g.W), L: Math.round(g.L) }; });
  const dot = async (s) => { const p = await U.peek((s) => { const e = document.querySelector('[data-pull="' + s + '"]'); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, s); if (!p) return null; const fb = await (await U.A.frameElement()).boundingBox(), W = await U.peek(() => innerWidth), k = fb.width / W; return { x: fb.x + p.x * k, y: fb.y + p.y * k }; };
  await U.farm(); await U.edit(); await U.tag('Room 2', 'room', 1300); await U.peek(() => window.__flow.flPick({ k: 'room' })); await U.wait(700); const a = await st();
  let d = await dot('wall:z0'); U.ok(d, 'a ring on the wall'); await U.at(d.x, d.y, 700); let b = await st(); U.ok(b.rec && b.past === a.past && b.room === a.room, 'a click on it changes nothing');
  d = await dot('wall:z0'); await U.drag(d, { x: d.x + 20, y: d.y - 50 }); await U.wait(900); b = await st(); U.ok(b.rec && b.past === a.past + 1 && b.L !== a.L, 'a pull is one step: ' + a.L + ' to ' + b.L); await U.tap('[data-fl="undo"]', 900); b = await st(); U.ok(b.room === a.room, 'Undo takes it back exactly');
  await U.peek(() => { const f = window.__flow; f.flClearAll(); f.flSelect({ lane: 0, run: 0 }); }); await U.wait(800); d = await dot('deep'); if (d) { await U.at(d.x, d.y, 700); b = await st(); U.ok(b.rec && b.room === a.room, 'a click on the ring at the side changes nothing'); }
});
