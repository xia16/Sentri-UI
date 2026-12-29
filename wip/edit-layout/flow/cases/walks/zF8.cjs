// round 42, F8: a pen made so narrow that its gate opens on the stalls says so, by dragging and by typing; and only when it is new
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF8', async (U) => {
  const msg = () => U.peek(() => { const e = window.__flow.FL.ed; return { msg: e.msg, w: e.w, l: e.l, steps: e.hist.length }; }); let s;
  await P.open(U, 'Nursery 1'); await U.tap('[data-fl="ed:leave"]', 1000); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'fpen');
  await P.pull(U, 'pen:r', -500, 0, { ms: 300 }); s = await msg(); await U.shot('pulled'); U.say(s); U.ok(s.msg === 'The gate is behind the stalls now', 'pulled: ' + s.msg);
  await U.tap('[data-fl="ed:undo"]', 700); await P.pull(U, 'pen:r', -60, 0, { ms: 300 }); s = await msg(); U.say(s); U.ok(!s.msg, 'a little narrower, the gate is clear: ' + s.msg); await U.tap('[data-fl="ed:undo"]', 700);
  await P.set(U, 'edw', 4.9); s = await msg(); await U.shot('typed'); U.say(s); U.ok(s.msg === 'The gate is behind the stalls now' && s.w === 490, 'typed 4.90: ' + s.msg); await U.wait(2600); await P.set(U, 'edw', 4.85); s = await msg(); U.ok(!s.msg, 'narrower still, it is said once: ' + s.msg); await P.set(U, 'edw', 3); s = await msg(); await U.shot('least'); U.say(s); U.ok(/stalls need/.test(s.msg), 'too narrow: ' + s.msg); await U.wait(2600);
  await P.set(U, 'edw', 7.2); s = await msg(); U.ok(!s.msg && s.w === 720, 'wide again: nothing to say ' + s.msg); await U.shot('wide');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
