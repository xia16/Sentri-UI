const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('a1', async (U) => { await U.farm(); await U.edit();
  const set = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 200); await U.type(String(v), 60); await U.key('Enter', 600); };
  const ed = () => U.peek(() => { const e = window.__flow.FL.ed; return e && [e.w, e.l, e.wallH, e.parts.map((p) => p.kind + (p.kind === 'area' ? JSON.stringify(p.opt) : ''))]; });
  await U.tag('Gestation 1', 'room', 1200); await U.tag('A', 'lane', 900); await U.shot('lane');
  await U.tap('[data-fl^="ed:edit:"]', 1900); await U.shot('stall'); U.say('stall', await ed()); await set('edw', 70); U.say('70 ->', await ed()); await set('edw', 0.65); U.say('0.65 ->', await ed()); await set('edwh', 110); U.say('110 ->', await ed()); await set('edwh', 0.95); U.say('0.95 ->', await ed());
  await U.tap('[data-fl="ed:leave"]', 1500);
}); 
