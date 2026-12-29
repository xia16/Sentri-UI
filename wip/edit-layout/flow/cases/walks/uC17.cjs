// C17: a path is deleted and the suggested ones that ended on it go with it, or as far back as they lead to a door; the message says how many, and Undo brings all of them back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC17', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), doc = () => U.peek(() => JSON.stringify(window.__flow.pathDoc())), loose = () => U.peek(() => { const f = window.__flow, S = f.E.doorSites(f.M()), D = f.pathDoc(), W = f.pathRoad(), out = []; D.filter((p) => p.auto).forEach((p) => { const P = f.pathPts(p); [P[0], P[P.length - 1]].forEach((e) => { if (!S.some((s) => Math.hypot(s.x / 100 - e.x, s.z / 100 - e.z) < 1.6) && !D.some((o) => o.id !== p.id && f.pathOver(o, e)) && !(W && Math.abs(W.z - e.z) < 3 && e.x > W.x0 && e.x < W.x1)) out.push(p.id + ' ' + e.x.toFixed(1) + ',' + e.z.toFixed(1)); }); }); return out; });
  await U.farm(); await U.edit(); await U.press('Plan', 1500); await H.draw([[14.8, -0.1], [14.8, 2], [33.7, 2], [33.7, -0.1]]); await U.key('Escape', 700);
  await U.press('Add path', 900); await U.press('Suggest paths', 1500); await U.shot('suggested'); const was = await doc(), l0 = await loose(); U.ok(!l0.length, 'suggested: no end leads to nothing ' + l0);
  await H.click(await H.scr(20, 0.65), 900); await U.shot('picked'); await U.key('Delete', 1200); U.say(await H.text()); await U.shot('deleted');
  const l1 = await loose(); U.ok((await doc()) !== was, 'a path was deleted'); U.ok(!l1.length, 'after the deletion no suggested path leads to nothing ' + l1.join(' | '));
  await U.key('Meta+z', 1200); U.ok(await doc() === was, 'Undo brings all of them back'); await U.key('Meta+Shift+z', 1200); U.ok(!(await loose()).length, 'Redo'); await U.key('Escape', 700); await H.home();
  await U.press('Add path', 900); await U.press('Suggest paths', 1500); U.say(await H.text()); await U.shot('again'); U.ok(!(await loose()).length, 'suggested again: no end leads to nothing');
}, { vw: 1280, vh: 720 });
