// round 38, B9 B17: what stands on the floor is never larger than a pen that was made smaller, the card says what is drawn, and a pen made large again has the part as it was
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('tB9', async (U) => { await H.open(U); const w0 = (await H.ed(U)).w, l0 = (await H.ed(U)).l;
  for (const k of ['thing', 'wall', 'area']) { await H.add(U, k, 0, 0); const a = (await H.ed(U)).parts.length - 1, was = (await H.ed(U)).parts[a].opt; await U.key('Escape', 500); await H.pull(U, 'pen:l', 65, 0, { mid: k + '_mid' }); let e = await H.ed(U), o = e.parts[a].opt, d = (await H.drawn(U))[a].box; U.say(k, was, e.w, o, d);
    U.ok(o.w <= e.w && o.x - o.w / 2 >= -e.w / 2 && o.x + o.w / 2 <= e.w / 2, k + ' fits in the small pen: ' + o.w + ' in ' + e.w); U.ok(Math.abs(d[2] - d[0] - o.w) <= 8, k + ': the card says ' + o.w + ', drawn ' + (d[2] - d[0])); await U.shot(k + '_small');
    await H.set(U, 'edw', w0 / 100); o = (await H.ed(U)).parts[a].opt; U.ok(o.w === was.w && Math.abs(o.x - was.x) <= 40, k + ' has its own size again: ' + o.w + ' (' + was.w + '), at ' + o.x); await U.shot(k + '_back');
    for (let i = 0; i < 3; i++) await U.key('Meta+z', 600); e = await H.ed(U); U.ok(e.w === w0 && e.l === l0 && e.parts.length === a, 'three times Undo: as at the start'); }
});
