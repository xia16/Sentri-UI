// wNumber: Edit layout of rooms with devices on their lanes: a number that makes way for a mark stands on its own pen or in the walkway beside it, never on the next pen
process.env.AUDIT = '1'; const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wNumber', async (U) => { const H = require(process.env.FLOW + '/cases/eyes_hand.cjs')(U), R = ['num-off', 'num-click']; await H.load(1);
  for (const id of ['r0', 'r1']) { await H.open(id); await H.none(id + ': every number on its own pen', R); await U.shot(id); await U.press('Plan', 1500); await H.none(id + ' in Plan', R); await U.press('3D', 1500);
    const l = (await U.tags('lane'))[1]; if (l) { await U.at(l.x, l.y, 1500); await H.none(id + ', a lane picked', R); await U.shot(id + '_lane'); await U.key('Escape', 900); } }
  await H.load(2); await H.open('r14'); await H.none('r14: every number on its own pen', R); await U.shot('r14');
  await H.load(6); await H.open('r68'); await H.none('r68, a narrow pen beside a very large one', R); await U.shot('r68'); });
