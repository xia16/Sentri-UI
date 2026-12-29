const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('a4', async (U) => { await U.farm(); await U.edit();
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('R', 60); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500); await U.press('Gestation stall', 700); await U.type('40', 60); await U.key('Enter', 450);
  const st = () => U.peek(() => { const f = window.__flow, g = f.flGeom(), r = f.flRoom(); return [g.lanes.map((l) => l.name + ' ' + Math.round(l.x0) + '-' + Math.round(l.x1) + ' ' + l.runs.map((q) => q.n)), g.dW, g.dL, JSON.stringify(f.FL.sel), JSON.stringify(r.lanes.map((l) => l.face || l.flip || ''))]; });
  U.say(await st()); await U.shot('one'); const c0 = Object.assign({}, U.cost); for (let k = 0; k < 3; k++) { await U.press('Duplicate lane', 900); U.say(await st()); }
  await U.shot('four'); await U.tap('[data-fl="undo"]', 900); U.say('undo', await st()); await U.shot('undo'); });
