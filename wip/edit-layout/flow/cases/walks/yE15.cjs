// E15: the front wall of a room is pulled out: no piece of a suggested path is left that leads to nothing, and it is one step of Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE15', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const loose = () => U.peek(() => { const f = window.__flow, S = f.E.doorSites(f.M()), all = f.pathDoc(), out = []; all.forEach((p) => { const P = f.pathPts(p); [P[0], P[P.length - 1]].forEach((e) => { if (!f.pathEndOn(p.id, e, S)) out.push(p.id + (p.auto ? ' suggested ' : ' drawn ') + e.x.toFixed(1) + ',' + e.z.toFixed(1)); }); }); return out; });
  const J = () => U.peek(() => JSON.stringify(window.__flow.pathDoc())), past = () => U.peek(() => window.__flow.hist.past.length);
  await U.farm(); await U.edit(); await U.press('Plan', 1500);
  const D = await U.peek(() => window.__flow.pathDoorSpots().filter((d) => ['g1', 'g2'].includes(d.rid) && d.main).map((d) => [d.sx, d.sz])); await H.draw([D[0], [D[0][0], 2], [D[1][0], 2], D[1]]); await U.key('Escape', 900); await H.home();
  await U.press('Add path', 900); await U.press('Suggest paths', 1500); await U.shot('1first'); const l0 = await loose(), j0 = await J(); U.say('loose ends before', l0);
  await U.tag('Gestation 2', 'room', 2400); await U.press('Room details', 900); const L = U.A.getByRole('button', { name: 'Wall. Drag to make the room bigger or smaller' }), bs = []; for (let i = 0; i < await L.count(); i++) bs.push(await U.locBox(L.nth(i)));
  const low = bs.map((b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })).reduce((a, b) => (b.y > a.y ? b : a)), n0 = await past(); await U.drag(low, { x: low.x, y: low.y + 90 }, { ms: 1500 }); const n1 = await past(); await U.shot('2room'); await H.home(); await U.wait(900); await U.shot('3farm');
  const l1 = await loose(), j1 = await J(); U.ok(l1.filter((x) => !l0.includes(x)).length === 0, 'no end leads to nothing: ' + JSON.stringify(l1)); U.ok(n1 === n0 + 1, 'one step: ' + n0 + ' to ' + n1);
  await U.press('Add path', 900); await U.press('Suggest paths', 1500); await U.shot('4again'); U.ok((await J()) === j1 || /No new paths/.test(await H.text()), 'Suggest paths has nothing to repair: ' + (await H.text())); if ((await past()) > n1) await U.key('Meta+z', 1200);
  await U.key('Meta+z', 1500); U.ok((await J()) === j0, 'Undo: all paths as before'); await U.key('Meta+Shift+z', 1500); U.ok((await J()) === j1, 'Redo: and as after');
});
