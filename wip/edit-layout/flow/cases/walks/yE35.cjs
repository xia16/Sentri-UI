// E35: Done says so after a change, also when an earlier one was undone first; with nothing changed it says nothing; Redo is still there
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE35', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const st = () => U.peek(() => { const f = window.__flow, t = f.ui().toast; return { t: t ? String(t.text || t) : '', past: f.hist.past.length, fut: f.hist.future.length }; });
  const turn = async (t) => { await U.tag(t, 'room', 2300); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl^="rmturn:"]', 1500); };
  await U.farm(); await U.edit(); await turn('Gestation 1'); await U.press('Done', 2000); U.ok(/Layout saved/.test((await st()).t), 'a change: ' + (await st()).t);
  await U.press('Edit layout', 2500); await U.tap('[data-fl="undo"]', 1800); await H.home(); await turn('Gestation 2'); await U.press('Done', 1500); await U.shot('1done'); let s = await st(); U.ok(/Layout saved/.test(s.t) && /Gestation 1/.test(s.t) && /2/.test(s.t), 'one undone and one made: ' + s.t);
  await U.press('Edit layout', 2500); await U.tap('[data-fl="undo"]', 1500); await U.press('Done', 1500); await U.shot('2undone'); s = await st(); U.ok(/Layout saved/.test(s.t), 'only an Undo: ' + s.t);
  await U.press('Edit layout', 2500); s = await st(); U.ok(s.fut === 1, 'back in: Redo is there ' + JSON.stringify(s)); await U.press('Done', 1500); s = await st(); U.ok(!/Layout saved/.test(s.t), 'nothing changed: ' + JSON.stringify(s));
  await U.press('Edit layout', 2500); await U.tap('[data-fl="redo"]', 1500); s = await st(); U.ok(s.past === 1 && !s.fut, 'Redo works ' + JSON.stringify(s)); await U.tap('[data-fl="undo"]', 1500); await U.press('Done', 1500); s = await st(); U.ok(!/Layout saved/.test(s.t), 'done and undone in one visit: ' + JSON.stringify(s));
});
