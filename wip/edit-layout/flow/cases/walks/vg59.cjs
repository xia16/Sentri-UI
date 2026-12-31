// fault 59: pens go from the front or the middle of a lane, and the pigs of the pens that stay are where they were, under the new number. Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg59', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), done = async (id) => { await U.press('Done', 1900); if ((await V.view()) !== 'room') await V.room(id); };
  await U.farm(); await V.room('g3'); const a = await V.who('g3'); await V.pen('A2'); const t0 = await V.txt(), ids = () => U.peek(() => window.__l3.gpS().people.map((p) => p.id).sort().join()), i0 = await ids(); await U.shot('g3_before'); await V.back('g3');
  await U.edit(); await U.tag('A', 'lane', 1000); await U.tap('[data-fl="grp:0"]', 900); await U.tap('[data-fl="delrun:0"]', 900); await done('g3'); const b = await V.who('g3'); U.say(a, b); U.ok(b.A1 === a.A2 && b.A2 === a.A3 && !b.A3, 'pen A1 and its sows are gone, the others are who they were');
  await V.pen('A1'); await U.shot('g3_after'); U.ok((await V.txt()).replace('Pen A1', 'Pen A2') === t0 && (await ids()) === i0, 'the same 19 sows with the same IDs: ' + (await V.txt())); await V.back('g3');
  await V.up(); await U.shot('farm'); U.ok((await U.tags('room')).some((q) => q.room === 'g3' && /31 sows/.test(q.text)), 'the farm counts 31');
  // one stall out of the middle of a lane, and its lane gets another letter; then all back
  await V.room('g1'); const g = await V.who('g1'); await V.pen('A17'); const c0 = await V.txt(); await V.back('g1'); await U.edit(); await U.tag('A', 'lane', 1000);
  const p5 = await U.peek(() => { const f = window.__flow, p = f.Dv().room.g1.pens.find((x) => x.code === 'A5'); return [p.u, p.v]; }), at = await U.pt(p5[0], p5[1]); await U.at(at.x, at.y, 900); if (!(await U.has('[data-fl="onedel"]'))) await U.at(at.x, at.y, 900); await U.shot('one'); await U.tap('[data-fl="onedel"]', 900); U.say((await U.state()).msg);
  await done('g1'); const h = await V.who('g1'); U.ok(h.A4 === g.A4 && h.A5 === g.A6 && h.A49 === g.A50 && !h.A50, 'pen A5 went with its sow, the others moved up with theirs'); await V.pen('A16'); await U.shot('g1_after'); const c1 = await V.txt(); U.ok(c1.replace('A16', 'A17') === c0, 'she kept her facts and her sign\n   ' + c0 + '\n   ' + c1); await V.back('g1');
  await U.edit(); await U.press('Undo', 1200); await done('g1'); U.ok(JSON.stringify(await V.who('g1')) === JSON.stringify(g), 'Undo brings her back');
});
