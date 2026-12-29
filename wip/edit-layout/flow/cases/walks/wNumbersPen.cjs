// round 43: the numbers of the pen editor: the reason in the unit of the field, the old number back, no step; another kind of drinker keeps its number; the last kind of 'Lives here' says why it stays
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), P = require(process.env.FLOW + '/tools/pened.cjs');
walk('wNumbersPen', async (U) => {
  const see = (k) => U.peek((k) => { const e = window.__flow.FL.ed, i = document.querySelector('[data-fl-in="' + k + '"]'); return { v: i ? i.value : null, msg: e.msg, n: e.hist.length, p: e.sel == null ? null : e.parts[e.sel], uses: e.uses.join() }; }, k), msgOf = async () => (await see('')).msg;
  const no = async (k, l) => { if ((await see(k)).v == null) await U.tap('[data-fl="ed:exact"]', 700); for (const [t, re] of l) { const a = await see(k); await P.set(U, k, t); const b = await see(k); U.ok(b.v === a.v && b.n === a.n && re.test(b.msg), k + ' "' + t + '": ' + a.v + ' -> ' + b.v + ', ' + (b.n - a.n) + ' steps, ' + b.msg); } }, yes = async (k, t, v) => { await P.set(U, k, t); const b = await see(k); U.ok(b.v === v, k + ' "' + t + '" is ' + b.v + ' ' + b.msg); };
  await P.open(U, 'Nursery 1', 'A'); await U.tap('[data-fl="ed:exact"]', 700);
  await no('edw', [['9999', /^At most 60 m$/], ['0.1', /^A pen is at least 0.5 m$/], ['abc', /^Type a number$/]]); await no('edwh', [['2', /^At most 1.5 m$/], ['0.1', /^At least 0.4 m$/]]); await U.shot('pen'); await yes('edw', '２.４', '2.4'); await yes('edwh', '90 cm', '0.9'); await no('edper', [['3001', /^At most 3000 pigs$/]]);
  // Lives here
  const u0 = await see(''); const on = await U.peek(() => { const e = window.__flow.FL.ed; return e.uses[0]; }); await U.tap('[data-fl="ed:use:' + on + '"]', 500); let s = await see(''); await U.shot('lives'); U.ok(s.uses === u0.uses && s.n === u0.n && /^Pick another kind first$/.test(s.msg), 'the last kind that lives here, pressed: ' + s.msg);
  // drinkers
  await U.tap('[data-fl^="ed:part:"]:has-text("rinker")', 900); const cur = (await see('')).p; await U.tap('[data-fl="ed:dn:1"]', 700); await U.tap('[data-fl="ed:dn:1"]', 700); const n = ((await see('')).p.opt || {}).n, other = cur.opt && cur.opt.type === 'bowl' ? 'nipple' : 'bowl'; await U.shot('three');
  await U.tap('[data-fl="ed:kind:' + other + '"]', 900); s = await see('eddn'); await U.shot('kind'); U.ok(n > 2 && s.p.opt.type === other && s.p.opt.n === n, n + ' drinkers, another kind: ' + JSON.stringify(s.p.opt)); await no('eddn', [['99', /^At most 12$/]]); await no('edp-h', [['999', /^There is room for \d+ cm here$/], ['1', /^At least 15 cm$/]]);
  await U.tap('[data-fl="ed:undo"]', 700); s = await see(''); U.ok(s.p && s.p.opt.type !== other && s.p.opt.n === n, 'one Undo: the kind before, still ' + n); U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
