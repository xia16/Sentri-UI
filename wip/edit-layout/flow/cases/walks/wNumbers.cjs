// round 43: every number field takes a number as people type it (wide digits, a comma, a unit), and one that can not be gives its reason in the unit of the field, the old number back and no step
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), P = require(process.env.FLOW + '/tools/pened.cjs');
walk('wNumbers', async (U) => {
  const at = (k) => '[data-fl-in="' + k + '"]', see = (k) => U.peek((k) => { const f = window.__flow, e = document.querySelector('[data-fl-in="' + k + '"]'), t = f.ui().toast; return { v: e ? e.value : null, msg: (f.FL.ed ? f.FL.ed.msg : f.FL.msg) || (t && t.text) || '', n: f.FL.ed ? f.FL.ed.hist.length : f.hist.past.length }; }, k);
  const put = async (k, t) => { if (!(await U.has(at(k)))) await U.exact(at(k)); await U.tap(at(k), 250); await U.key('ControlOrMeta+a', 60); await U.type(t, 120); await U.key('Enter', 700); return see(k); };
  const no = async (k, l) => { if (!(await U.has(at(k)))) await U.exact(at(k)); for (const [t, re] of l) { const a = await see(k), b = await put(k, t); U.ok(b.v === a.v && b.n === a.n && re.test(b.msg), k + ' "' + t + '": ' + a.v + ' -> ' + b.v + ', ' + (b.n - a.n) + ' steps, ' + b.msg); } }, yes = async (k, t, v) => { const b = await put(k, t); U.ok(b.v === v, k + ' "' + t + '" is ' + b.v + ' ' + b.msg); return b; };
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); await U.exact(at('rmw'));
  await no('rmw', [['9999', /^At most 300 m$/], ['0.1', /^At least 0.6 m$/], ['abc', /^Type a number$/]]); await U.shot('room'); await yes('rmw', '９.５', '9.5'); await yes('rmw', '920 cm', '9.2'); await yes('rmw', ' 9,4 m ', '9.4');
  await U.key('Escape', 600); await U.tag('A', 'lane', 1000);
  await no('rn:0', [['9999', /^At most 300 pens$/], ['2.5', /^Type a whole number$/], ['0', /^At least 1 pen$/], ['-3', /^At least 1 pen$/]]); await U.shot('lane'); await yes('rn:0', '１２', '12');
  await no('pp:0', [['3001', /^At most 3000 pigs$/]]); await yes('pp:0', '９', '9'); await no('pz:w:0', [['9999', /^At most 60 m$/], ['0.01', /^At least 0.4 m$/]]); await yes('pz:w:0', '1.6m', '1.6'); await no('wk:front', [['31', /^At most 30 m$/]]).catch(() => 0);
  await U.press('Add a walkway across', 1000); await U.exact(at('xwn')); const x0 = await see('xwn'); await U.tap(at('xwn'), 200); await U.key('ControlOrMeta+a', 60); await U.type('999', 200); await U.shot('across'); await U.key('Enter', 900); const x1 = await see('xwn'); U.ok(x1.v === x0.v && x1.n === x0.n && x1.msg === 'At most 11', 'a walkway after pen 999: ' + JSON.stringify(x1)); await U.key('Escape', 500); await U.key('Escape', 500);
  if (!(await U.has('[data-fl="rsz:open"]'))) await U.key('Escape', 700); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Duplicate room', 900); await no('dupn', [['41', /^At most 40 rooms$/], ['2.5', /^Type a whole number$/]]); await U.shot('duplicate');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
