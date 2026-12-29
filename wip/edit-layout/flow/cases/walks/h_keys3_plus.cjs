// + and − go on from a number that is typed and not saved yet, for pens and for pigs per pen; Esc puts the lane's letter back in its field
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_keys3_plus', async (U) => {
  const K = require('../hold_hand.cjs')(U); await U.farm(); await U.edit(); const id = await U.peek(() => window.__flow.M().rooms.find((r) => r.name === 'Sick room').id);
  const see = () => U.peek((id) => { const f = window.__flow, r = f.M().rooms.find((x) => x.id === id), g = f.E.roomGeom(r, f.tmap()), t = (q) => f.M().types.find((x) => x.id === q.type), l = {}; g.lanes.concat(g.ends).forEach((q) => { const y = t(q.runs[0]); l[q.name] = [q.runs[0].n, y && y.perPen ? y.perPen[y.uses[0]] : 0]; }); return { name: r.name, lanes: l, past: f.hist.past.length, vm: f.ui().vm, field: (document.querySelector('[data-fl-in="name"]') || {}).value }; }, id);
  const name = () => U.peek((id) => window.__flow.M().rooms.find((r) => r.id === id).name, id), room = async () => U.tag(await name(), 'room', 1500);
  const home = async () => { if ((await see()).vm !== 'edit') await U.press('Edit layout', 1700); for (let i = 0; i < 6 && (await see()).past; i++) await U.key('Meta+z', 450); await K.home(); };
  const put = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 200); await U.key('Meta+a', 40); await U.type(v, 120); };
  await K.fingers();
  // + and − go on from the number on the screen, by finger; with a number that is there already the field says it
  for (const [t, b, n] of [['5', 'nplus', 6], ['5', 'nminus', 4], ['3', 'nminus', 2]]) { await room(); await U.tag('B', 'lane', 800); await put('rn:0', t); await U.tap('[data-fl^="' + b + ':"]', 900); const s = await see(), v = await U.peek(() => document.querySelector('[data-fl-in="rn:0"]').value); U.ok(s.lanes.B[0] === n && v === String(n), t + ' typed, then ' + (b === 'nplus' ? '+' : '−') + ': ' + s.lanes.B[0] + ' pens, the field says ' + v); if (n === 6) await U.shot('plus'); await home(); }
  for (const [t, b, n] of [['7', '+', 8], ['7', '-', 6], ['3', '-', 2]]) { await room(); await U.tag('B', 'lane', 800); await put('pp:0', t); await U.tap('[data-fl="ppn:0:' + b + '"]', 900); const s = await see(), v = await U.peek(() => document.querySelector('[data-fl-in="pp:0"]').value); U.ok(s.lanes.B[1] === n && v === String(n), t + ' pigs typed, then ' + b + ': ' + s.lanes.B[1] + ' in each pen, the field says ' + v); if (n === 8) await U.shot('pigs'); await U.tag('A', 'lane', 800); U.ok((await see()).lanes.B[1] === n, 'and it stays so when another lane is picked'); await home(); }
  // Esc in the lane's letter
  await room(); await U.tag('B', 'lane', 800); await put('name', 'Q'); await U.key('Escape', 700); let s = await see(); await U.shot('esc'); U.ok(s.field === 'B' && !!s.lanes.B && !s.past, 'Esc: the field says B again: ' + JSON.stringify(s)); U.ok(/Lane B/.test(await U.panel()), 'and the card of lane B is still open');
});
