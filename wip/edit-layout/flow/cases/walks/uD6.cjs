// uD6.cjs (D6): an inner wall does not go through the crate, a stall or over the gate; along the crate and up to the gate's side it goes
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD6', async (U) => {
  const walls = async () => (await P.ed(U)).parts.filter((p) => p.k === 'wall').map((p) => p.opt), msg = async () => (await P.ed(U)).msg || (await P.why(U)); // (round 45: a refused part stays in the hand, and the line says why)
  await P.open(U, 'Room 1', 'A'); await P.add(U, 'wall', 0, 0); const m = await msg(); await U.shot('crate'); U.ok(!(await walls()).length && /the wall would stand on the crate$/i.test(m), 'in the middle of a farrowing pen: ' + m + ', ' + (await walls()).length + ' walls');
  await U.key('Escape', 500); await U.press('Home', 1800); await P.open(U, 'Sick room', 'A'); const e = await P.ed(U), g = (await P.drawn(U))[e.parts.findIndex((p) => p.k === 'gate')].box, gx = (g[0] + g[2]) / 2;
  await P.add(U, 'wall', gx, e.l / 2 - 4); const m2 = await msg(); await U.shot('gate'); U.ok(!(await walls()).length && /the wall would stand on the gate$/i.test(m2), 'over the gate: ' + m2);
  await U.key('Escape', 500); await P.add(U, 'wall', 0, 0); U.ok((await walls()).length === 1, 'in the free middle it goes'); const w0 = JSON.stringify(await walls());
  await U.drag(await P.pt(U, 0, 0), await P.pt(U, gx, e.l / 2 - 4), { hold: 200 }); await U.shot('dragged'); U.ok(JSON.stringify(await walls()) === w0, 'dragged onto the gate it stays where it was: ' + JSON.stringify(await walls()) + ', ' + (await msg()));
  await P.click(U, await P.pt(U, 0, 0), 600); await P.set(U, 'edp-pz', '3.9'); await U.shot('typed'); const z = (await walls())[0]; U.ok(z.z < e.l / 2 - 10 || Math.abs(z.x - gx) > 40, 'typed onto it: ' + JSON.stringify(z) + ', ' + (await msg()));
});
