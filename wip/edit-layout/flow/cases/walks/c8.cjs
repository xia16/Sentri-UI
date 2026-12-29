const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c8', async (U) => { await U.farm(); await U.edit();
  const st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(); return r.lanes.map((l) => l.runs.map((u) => { const t = f.M().types.find((x) => x.id === u.type); return u.n + 'x ' + t.w + 'x' + t.l + ' per ' + JSON.stringify(t.perPen) + ' stalls ' + (t.parts || []).filter((p) => p.kind === 'stalls').map((p) => p.at + p.n).join(); })); });
  const put = async (sel, v) => { await U.page.keyboard.press('Escape').catch(() => 0); };
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('Big'); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500); await U.press('Group pen with stalls', 700); await U.type('3'); await U.key('Enter', 700);
  await U.tap('[data-fl-in="pz:l:0"]', 300); await U.type('9.8'); await U.key('Enter', 700); U.say('row fills the pen: 9.8 long', await st());
  await U.tap('[data-fl-in="pz:w:0"]', 300); await U.type('8'); await U.key('Enter', 700); U.say('8 wide', await st()); await U.shot('card'); });
