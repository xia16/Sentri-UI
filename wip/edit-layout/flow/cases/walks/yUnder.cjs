// a room that comes to lie on a whole drawn path, with no way round for it: the path does not stay under the room without a word. It goes, that is said, and Undo brings it back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yUnder', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const J = async () => JSON.stringify((await H.paths()).map((p) => p.pts)), past = () => U.peek(() => window.__flow.hist.past.length);
  await U.farm(); await U.edit(); await U.press('Plan', 1500); const b = await H.box('Gestation 1'), z = b.z1 - 12;
  const x = b.x1 + 1.1; await H.draw([[x, z], [x, z + 4]]); await U.key('Escape', 900); await H.home();
  const j0 = await J(); await U.shot('1drawn'); U.say(j0);
  await U.tag('Gestation 1', 'room', 2200); await U.press('Room details', 900); const L = U.A.getByRole('button', { name: 'Wall. Drag to make the room bigger or smaller' }), bs = []; for (let i = 0; i < await L.count(); i++) bs.push(await U.locBox(L.nth(i)));
  const w = bs.map((q) => ({ x: q.x + q.width / 2, y: q.y + q.height / 2 })).reduce((a, q) => (q.x > a.x ? q : a)), p0 = await past(); const s = (await H.scr(1.6, 0)).x - (await H.scr(0, 0)).x; await U.drag(w, { x: w.x + s, y: w.y }, { ms: 1400 }); await U.shot('2wider'); const t = await H.text(), j1 = await J();
  const under = []; for (const p of await H.paths()) if ((await H.inside(p)) > 1) under.push(p.id); U.ok(!under.length, 'no path lies under a room ' + j1); U.ok(j1 !== '[]' || /The path under .* is gone/.test(t), 'that it is gone is said: ' + t); U.ok((await past()) === p0 + 1, 'one step');
  if (await U.has('[data-fl="msgundo"]')) await U.tap('[data-fl="msgundo"]', 1200); else await U.key('Meta+z', 1300); U.ok((await J()) === j0, 'Undo: the path is back ' + (await J())); await U.shot('3undone'); await U.key('Meta+Shift+z', 1300); U.ok((await J()) === j1, 'Redo'); await H.home(); await U.shot('4farm');
});
