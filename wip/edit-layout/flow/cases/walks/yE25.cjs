// E25: pens deleted behind a walkway across leave the walkway where it is (Delete button and Delete key, one lane and all lanes), and the room gets the same size before and after an Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE25', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500);
  const st = () => U.peek(() => { const f = window.__flow, s = f.flSize(); return { l: f.flGeom().lanes.map((l) => l.runs.map((q, k) => (k && q.gap >= 40 ? '| ' : '') + q.n).join(' ')), L: s.L, W: s.W }; });
  const open = async (k) => { if (!(await U.has('[data-fl="delrun:' + k + '"]'))) { if (!(await U.has('[data-fl="grp:' + k + '"]'))) await U.tag('B', 'lane', 1200); if (!(await U.has('[data-fl="delrun:' + k + '"]'))) await U.tap('[data-fl="grp:' + k + '"]', 900); } };
  for (const all of [false, true]) {
    await U.tag('B', 'lane', 1200); await U.press('Add a walkway across', 1000); await U.press(all ? 'All lanes' : 'This lane', 700); await U.press('Add the walkway', 1400); if (!(await U.panel()).includes('Add pens')) await U.tag('B', 'lane', 1200);
    await U.press('Add pens', 1000); await U.press('Boar pen', 1400); const a = await st(); U.say(a); U.ok(a.l[1] === '25 | 25 1', 'lane B: 25 stalls, a walkway, 25 stalls, a boar pen');
    await open(1); if (all) await U.key('Delete', 1500); else await U.tap('[data-fl="delrun:1"]', 1500); const b = await st(); await U.shot(all ? 'all' : 'one'); U.ok(b.l[1] === '25 | 1' && b.l[2] === a.l[2], (all ? 'all lanes, Delete key' : 'this lane, button') + ': the walkway is still there: ' + b.l.join(', '));
    await U.press('Undo', 1300); const c = await st(); U.ok(JSON.stringify(c) === JSON.stringify(a), 'Undo: as it was'); await open(1); await U.tap('[data-fl="delrun:1"]', 1500); const d = await st(); U.ok(JSON.stringify(d) === JSON.stringify(b), 'deleted again: the same room, ' + b.L + ' and ' + d.L + ' cm long');
    await U.press('Undo', 1300); await open(0); await U.tap('[data-fl="delrun:0"]', 1500); const e = await st(); U.ok(e.l[1] === '25 1', 'the first pens go: none is left before them, so no walkway: ' + e.l[1]); await U.tap('[data-fl="undo"]', 1300);
    // the boar pen, then the walkway, are taken back
    for (let k = 0; k < 4 && /\|/.test((await st()).l[1]); k++) await U.tap('[data-fl="undo"]', 1100); const z = await st(); U.ok(z.l[1] === '50', 'as it began: ' + z.l[1] + ', ' + z.L + ' cm'); for (let k = 0; k < 2 && (await U.panel()); k++) await U.key('Escape', 700); if (!(await U.peek(() => window.__flow.ui().roomId))) await U.tag('Gestation 1', 'room', 2500);
  }
});
