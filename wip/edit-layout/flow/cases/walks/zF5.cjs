// round 42, F5: every Turn, + , - and Delete of a card does something one can see, or is not there (or is grey). The lamp that hangs free has no Turn
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF5', async (U) => {
  const st = () => U.peek(() => { const e = window.__flow.FL.ed, p = e.sel != null ? e.parts[e.sel] : null; return { k: p && p.kind, steps: e.hist.length, n: e.parts.length, turn: !!document.querySelector('[data-fl="ed:turn"]'), per: e.per, dn: p && p.opt && (p.opt.n || 1), msg: e.msg }; });
  const drawn = () => U.peek(() => { const f = window.__flow, o = []; f.flE.pen.traverse((m) => { if (m.isMesh) { const b = new f.T.Box3().setFromObject(m); o.push([b.min.x, b.min.z, b.max.x, b.max.z, b.max.y].map((v) => Math.round(v * 300)).join()); } }); return o.sort().join('|'); }), off = (s) => U.peek((q) => { const e = document.querySelector(q); return !e ? null : e.getAttribute('aria-disabled') === 'true'; }, s);
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'custom');
  // each part put in the middle of the floor and at the left wall: Turn, when it is there, shows something
  for (const [k, x, z] of [['lamp', 0, 0], ['lamp', -140, -190], ['mat', 0, 0], ['feeder', 0, 0], ['feeder', -146, 0], ['drinker', 0, 0], ['drinker', -146, 40], ['gate', 0, 20], ['gate', 146, 0], ['area', 20, 0], ['wall', 20, 20], ['thing', 20, 20], ['stalls', 0, 0], ['box', -140, 190]]) {
    if (!(await U.has('[data-edpart="' + k + '"]'))) await U.tap('[data-fl="ed:addpart"]', 600); if (!(await U.has('[data-edpart="' + k + '"]'))) { U.say('no part ' + k); await U.tap('[data-fl="ed:addpart"]', 600); continue; }
    await P.add(U, k, x, z); let s = await st(); if (!s.k) { U.say(k, 'not in', s); if (await U.has('[data-edpart]')) await U.key('Escape', 500); continue; } const nm = k + (x || z ? ' at ' + x + ',' + z : ' in the middle');
    if (k === 'lamp' && !x) { U.ok(!s.turn, nm + ': no Turn'); await U.shot('lamp'); }
    if (s.turn) for (let i = 0; i < 2; i++) { const a = await drawn(), n = s.steps; await U.tap('[data-fl="ed:turn"]', 900); s = await st(); const b = await drawn(); U.ok(a !== b || !!s.msg, nm + ', turn ' + (i + 1) + ': ' + (a !== b ? 'it shows' : 'nothing to see') + ' ' + s.msg); U.ok(a !== b || s.steps === n, nm + ': no empty step'); }
    await U.shot(k + (x ? 1 : 0)); while ((await st()).steps) await U.tap('[data-fl="ed:undo"]', 500); if (await U.has('[data-fl="ed:keep"]')) await U.tap('[data-fl="ed:keep"]', 500);
  }
  // the ends of the numbers: a grey button, and no step
  await P.set(U, 'edper', 1); let s = await st(); const h = s.steps; U.ok(await off('[data-fl="ed:per:-1"]') === true && await off('[data-fl="ed:per:1"]') === false, 'one pig: - is grey, + is not'); await U.shot('per1'); await U.tap('[data-fl="ed:per:-1"]', 500); s = await st(); U.ok(s.per === 1 && s.steps === h, 'pressed all the same: no step ' + JSON.stringify(s)); await U.tap('[data-fl="ed:per:1"]', 500); U.ok(await off('[data-fl="ed:per:-1"]') === false && (await st()).per === 2, 'two pigs: - is there again');
  await P.add(U, 'drinker', -146, 0); U.ok(await off('[data-fl="ed:dn:-1"]') === true, 'one drinker: - is grey'); await U.shot('dn1'); await U.tap('[data-fl="ed:kind:nipple"]', 800); await P.set(U, 'eddn', 12); s = await st(); U.ok(s.dn === 12 && await off('[data-fl="ed:dn:1"]') === true, 'twelve: + is grey, ' + s.dn); await U.shot('dn12');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
