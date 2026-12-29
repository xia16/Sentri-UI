// uD7.cjs (D7): a slanted gate stays inside the pen, whether its place is typed after its slant or before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD7', async (U) => {
  await P.open(U, 'Sick room', 'A'); await P.add(U, 'gate', 0, 0); const box = async () => { const e = await P.ed(U), i = e.parts.findIndex((p) => p.k === 'gate' && p.at === 'middle'); return { b: (await P.drawn(U))[i].box, l: e.l, w: e.w, msg: e.msg }; };
  await P.set(U, 'edp-slant', '89'); await P.set(U, 'edp-pz', '4'); let q = await box(); U.ok(q.b[3] <= q.l / 2 + 2, 'slant, then its place at the front: the gate ends at ' + q.b[3] + ', the pen at ' + q.l / 2 + ' (' + q.msg + ')');
  await P.set(U, 'edp-pz', '0'); q = await box(); await U.shot('slant_first'); U.ok(q.b[1] >= -q.l / 2 - 2 && q.b[1] < 15 - q.l / 2, 'at the back: from ' + q.b[1] + ', the pen from ' + -q.l / 2 + ' (' + q.msg + ')');
  await P.set(U, 'edp-slant', '0'); await P.set(U, 'edp-pz', '0'); q = await box(); U.ok(q.b[1] >= -q.l / 2 - 4, 'straight: from ' + q.b[1]); await P.set(U, 'edp-slant', '89'); q = await box(); await U.shot('place_first'); U.ok(q.b[1] >= -q.l / 2 - 2, 'its place, then slant: from ' + q.b[1]);
  await U.key('Meta+z', 600); const u = await box(); U.ok(u.b[3] - u.b[1] < 30, 'one Undo sets it straight again: ' + u.b);
});
