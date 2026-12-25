const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c13', async (U) => { await U.farm(); await U.edit(); await U.press('Add room', 900); await U.at(1010, 780, 2300); await U.type('R'); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500);
  const st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(); return r.lanes.map((l) => l.runs.map((u) => { const t = f.M().types.find((x) => x.id === u.type); return u.n + 'x ' + t.name + ' ' + t.w + 'x' + t.l; })); });
  await U.press('Store, wash area, office', 900).catch(async () => { U.say((await U.buttons()).join(' | ')); }); U.say(await st()); U.say(await U.peek(() => [...document.querySelectorAll('[data-fl-in]')].map((e) => e.getAttribute('data-fl-in') + '=' + e.value).join(' ')));
  const k = await U.peek(() => ([...document.querySelectorAll('[data-fl-in]')].map((e) => e.getAttribute('data-fl-in')).filter((x) => /^(sp|pz):/.test(x)))); U.say(k);
  await U.tap('[data-fl-in="pz:w:0"]', 250); await U.type('31.9'); await U.shot('typed'); await U.key('Enter', 900); U.say(await st()); await U.shot('after'); });
