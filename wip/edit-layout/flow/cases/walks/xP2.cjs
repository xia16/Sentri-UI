// xP2.cjs (P2): a creep box in a pen that is typed very narrow, or is typed very short itself, stays inside the walls
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('xP2', async (U) => {
  const over = async () => { const e = await P.ed(U), b = (await P.drawn(U))[e.parts.findIndex((p) => p.k === 'box')].box; return Math.max(-e.w / 2 - b[0], b[2] - e.w / 2, -e.l / 2 - b[1], b[3] - e.l / 2); };
  await P.open(U, 'Sick room', 'A'); let e = await P.ed(U); await P.add(U, 'box', e.w / 2 - 30, e.l / 2 - 30); await U.shot('box'); U.ok((await over()) <= 0, 'the box in the front right corner: ' + (await over()) + ' cm over the wall');
  await P.set(U, 'edp-bw', '150'); e = await P.ed(U); const d = (await P.drawn(U))[e.parts.findIndex((p) => p.k === 'box')].box; await U.shot('wide'); U.ok(d[2] - d[0] > 140 && (await over()) <= 0, 'made 1.5 m wide: ' + (d[2] - d[0]) + ' cm, in a pen of ' + e.w); await U.key('Meta+z', 600);
  for (let k = 0; k < 9; k++) { const i = (await P.ed(U)).parts.findIndex((p) => p.k !== 'box'); if (i < 0) break; if (!(await U.has('[data-fl="ed:part:' + i + '"]'))) await U.key('Escape', 500); await U.tap('[data-fl="ed:part:' + i + '"]', 600); await U.tap('[data-fl="ed:remove"]', 700); } U.ok((await P.ed(U)).parts.length === 1, 'only the box is left');
  await P.set(U, 'edw', '2.5'); await U.tap('[data-fl="ed:mirror"]', 800); U.ok((await P.ed(U)).parts[0].at === 'fl', 'swapped: the box in the left corner'); await U.shot('left');
  for (const n of ['0.6', '0.8', '1']) { await P.set(U, 'edw', n); U.ok((await over()) <= 0, 'typed ' + n + ' m, the pen is ' + (await P.ed(U)).w + ' cm wide: the box on the left ' + (await over()) + ' cm over the wall'); await U.tap('[data-fl="ed:mirror"]', 800); e = await P.ed(U); await U.shot('w' + n); U.ok(e.parts[0].at === 'fr' && (await over()) <= 0, 'on the right, ' + e.w + ' cm: ' + (await over()) + ' cm over the wall'); await U.tap('[data-fl="ed:mirror"]', 800); }
});
