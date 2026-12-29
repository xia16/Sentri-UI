// uPenBreak.cjs (round 39): the repairs of the pen editor with Undo and Redo, a part in the hand let go with Esc, a double click, the same thing twice, and Save with the pens in the room afterwards
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uPenBreak', async (U) => {
  const st = async () => { const e = await P.ed(U); return JSON.stringify([e.w, e.l, e.parts]); }, part = async (k) => { const e = await P.ed(U); await U.tap('[data-fl="ed:part:' + e.parts.findIndex((p) => p.k === k) + '"]', 900); };
  await U.farm(); await U.edit(); await U.tag('Gestation 3', 'room', 2200); await U.tag('A', 'lane', 1200); await U.tap('[data-fl="grp:1"]', 800); await U.tap('[data-fl="ed:edit:1"]', 2000); const s0 = await st(); await part('stalls');
  for (let i = 0; i < 3; i++) await U.tap('[data-fl="ed:bplus"]', 700); const s1 = await st(); for (let i = 0; i < 3; i++) await U.key('Meta+z', 500); U.ok((await st()) === s0, 'three times Undo: as at the start'); for (let i = 0; i < 3; i++) await U.key('Meta+Shift+z', 500); U.ok((await st()) === s1, 'three times Redo: the longer pen'); await U.shot('redo');
  const e = await P.ed(U), on = await P.pt(U, -e.w / 2 + 60, 0); for (let i = 0; i < 2; i++) { await P.add(U, 'wall', -e.w / 2 + 60, 0); const why = await P.why(U); /* (round 45: it stays in the hand, and the line says why) */ U.ok(/the wall would stand on the stalls$/i.test(why) && (await st()) === s1, 'a wall on the stalls, time ' + (i + 1) + ': ' + why); await U.key('Escape', 400); }
  await U.tap('[data-fl="ed:addpart"]', 600); await U.tap('[data-edpart="wall"]', 500); await U.page.mouse.move(on.x, on.y, { steps: 4 }); await U.key('Escape', 500); U.ok((await st()) === s1, 'Esc with the wall in the hand: nothing is put'); await U.key('Escape', 400);
  await P.add(U, 'wall', 0, 0); const s2 = await st(); U.ok(s2 !== s1, 'in the alley it goes'); await U.key('Meta+z', 600); U.ok((await st()) === s1, 'and Undo takes it out');
  await U.press('Done', 3000); await U.shot('room'); const t = await U.peek(() => { const f = window.__flow, L = f.flLane(f.flGeom(), 0); return L.runs.map((r) => [r.n, r.w]); }); U.ok(t.length > 0, 'the pens stand in the lane: ' + JSON.stringify(t));
});
