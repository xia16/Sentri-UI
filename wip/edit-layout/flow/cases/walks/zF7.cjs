// round 42, F7: the end of a free feeder that is not pulled stays where it is, at every side, and what stands on another of its kind is called "another"
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF7', async (U) => {
  const me = () => U.peek(() => { const f = window.__flow, e = f.FL.ed, i = e.sel, b = i == null ? null : f.flEdSpan(e, e.parts[i]); return b && { x0: Math.round(b.x0), x1: Math.round(b.x1), z0: Math.round(b.z0), z1: Math.round(b.z1), msg: e.msg, w: e.w, l: e.l }; }), near = (a, b) => Math.abs(a - b) <= 2;
  const four = async (n) => { let s = await me(), t; await P.pull(U, 'len:l', -400, 0); t = await me(); await U.shot(n + '_left'); U.say(n, s, t); U.ok(near(t.x1, s.x1) && t.x0 < s.x0, n + ', left dot: the right end stays: ' + s.x1 + ' > ' + t.x1); s = t; await P.pull(U, 'len:r', 400, 0); t = await me(); await U.shot(n + '_right'); U.say(t); U.ok(near(t.x0, s.x0) && t.x1 >= s.x1, n + ', right dot: the left end stays: ' + s.x0 + ' > ' + t.x0); U.ok(!/^The (.*) would stand on the \1$/.test(t.msg), n + ': ' + t.msg);
    await U.tap('[data-fl="ed:turn"]', 900); s = await me(); if (!s || s.z1 - s.z0 < s.x1 - s.x0) { U.say('not turned', s); return; } await P.pull(U, 'len:f', 0, 700); t = await me(); await U.shot(n + '_front'); U.say(s, t); U.ok(near(t.z0, s.z0), n + ', front dot: the back end stays: ' + s.z0 + ' > ' + t.z0); s = t; await P.pull(U, 'len:b', 0, -700); t = await me(); await U.shot(n + '_back'); U.ok(near(t.z1, s.z1), n + ', back dot: the front end stays: ' + s.z1 + ' > ' + t.z1); };
  await P.open(U, 'Nursery 1'); await P.add(U, 'feeder', 0, 0); await four('nursery');
  await U.tap('[data-fl="ed:leave"]', 900); if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900);
  await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'floorfed'); await P.add(U, 'feeder', 40, 60); await four('floorfed');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
