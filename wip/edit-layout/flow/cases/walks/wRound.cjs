// round 45: a pen, or a part of it, turned all the way round is as it was; a copy that is taken out at once gives the pen its size back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('wRound', async (U) => {
  const seen = async () => { const e = await H.ed(U); return JSON.stringify([e.w, e.l, e.parts.map((p) => [p, p.opt || {}]).map(([p, o]) => [p.k, p.at, p.pos == null ? 50 : p.pos, p.turn || 0, o.x || 0, o.z || 0, o.side || 'front']).map(String).sort()]); }, q = '[data-fl="ed:quarter"]';
  await H.open(U, 'Gestation 1', 'A'); await U.press('Done', 1500).catch(() => {}); if (!(await U.has('[data-fl="pick:open"]'))) await U.tag('A', 'lane', 1000); await U.press('Add pens', 900); await U.press('Custom pen type', 1500); await H.start(U, 'tpen'); await U.wait(900);
  const s0 = await seen(); await U.shot('before'); for (let i = 0; i < 4; i++) { await U.tap(q, 900); await U.shot('turn' + (i + 1)); } let s = await seen(); U.ok(s === s0, 'four quarter turns: ' + (s === s0 ? 'the same pen' : s0 + ' -> ' + s));
  await U.press('Undo', 500); await U.press('Undo', 500); await U.press('Redo', 500); await U.press('Redo', 700); s = await seen(); U.ok(s === s0, 'Undo twice and Redo twice');
  const i = (await H.ed(U)).parts.findIndex((p) => p.k === 'area'); await U.tap('[data-fl="ed:part:' + i + '"]', 900); for (let j = 0; j < 4; j++) await U.tap('[data-fl="ed:turn"]', 800); s = await seen(); U.ok(s === s0, 'the lying area turned four times: ' + (s === s0 ? 'the same pen' : s)); await U.shot('area');
  await U.tap('[data-fl="ed:copy"]', 1200); const s1 = await seen(); await U.shot('copied'); U.ok(s1 !== s0, 'a copy: ' + s1.slice(0, 20)); await U.key('Delete', 1200); s = await seen(); await U.shot('deleted'); U.ok(s === s0, 'and deleted: ' + (s === s0 ? 'the same pen' : s));
});
