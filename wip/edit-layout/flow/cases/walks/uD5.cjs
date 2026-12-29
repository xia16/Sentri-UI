// uD5.cjs (D5, and the line that stayed after Undo): a trough or drinker in the crate has no turn to the next wall; a refusal goes with Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uD5', async (U) => {
  await P.open(U, 'Room 1', 'A'); await U.press('Feeder', 700); await U.shot('feeder'); U.ok(!(await U.has('[data-fl="ed:turn"]')), 'the trough in the crate: no turn button');
  await U.key('Escape', 500); await U.press('Exact sizes', 500); await U.tap('[data-fl-in="edw"]', 300); await U.key('Meta+a', 80); await U.type('0.2', 100); await U.key('Enter', 500);
  const m = () => U.peek(() => window.__flow.FL.ed.msg || ''), a = await m(); await U.key('Meta+z', 300); const b = await m(); U.ok(!!a && !b, 'what was said goes with Undo: "' + a + '" > "' + b + '"');
  await U.press('Home', 1800); await P.open(U, 'Room 2', 'A'); await U.press('Drinker', 700); await U.shot('drinker'); U.ok((await U.has('[data-fl="ed:remove"]')) && !(await U.has('[data-fl="ed:turn"]')), 'the drinker in the crate: no turn button');
});
