// uD8.cjs (D8): more stalls in a T-pen's row: the pen gets longer and the lying area stays free; with fewer it goes back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD8', async (U) => {
  const lap = async () => { const e = await P.ed(U), d = await P.drawn(U), a = d[e.parts.findIndex((p) => p.k === 'area')].box; return { w: e.w, l: e.l, msg: e.msg, on: Math.max(0, ...e.parts.map((p, i) => (p.k === 'stalls' ? Math.min(Math.min(d[i].box[2], a[2]) - Math.max(d[i].box[0], a[0]), Math.min(d[i].box[3], a[3]) - Math.max(d[i].box[1], a[1])) : 0))) }; };
  const st = async (k) => { const b = (await U.buttons()).filter((x) => /stall.*ed:part/i.test(x)); await U.tap('[data-fl="ed:part:' + b[k < 0 ? b.length - 1 : k].match(/ed:part:(\d+)/)[1] + '"]', 900); };
  await U.farm(); await U.edit(); await U.tag('Gestation 3', 'room', 2200); await U.tag('A', 'lane', 1200); await U.tap('[data-fl="grp:1"]', 800); await U.tap('[data-fl="ed:edit:1"]', 2000); const q0 = await lap(); await st(0);
  for (let i = 1; i <= 4; i++) await U.tap('[data-fl="ed:bplus"]', 900); let q = await lap(); await U.shot('tpen'); U.ok(q.on <= 3 && q.l > q0.l + 200, 'four more in the T-pen: ' + q0.l + ' > ' + q.l + ' long, on the area ' + q.on + ' cm, ' + q.msg);
  for (let i = 1; i <= 4; i++) await U.tap('[data-fl="ed:bminus"]', 700); q = await lap(); U.ok(q.l === q0.l, 'four fewer: ' + q.l + ' long again');
  await U.press('Home', 1800); await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await U.tap('[data-fl="np:pick:lpen"]', 1800); const p0 = await lap(); await st(-1);
  for (let i = 1; i <= 4; i++) await U.tap('[data-fl="ed:bplus"]', 800); q = await lap(); await U.shot('lpen'); U.ok(q.on <= 3 && q.l > p0.l, 'four more in the L-pen: ' + p0.l + ' > ' + q.l + ', on the area ' + q.on + ' cm');
});
