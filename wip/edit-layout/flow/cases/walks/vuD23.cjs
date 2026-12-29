// D23 Farm view, search: a letter that no lane, room, pen or camera has finds nothing; what is there is found as before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD23', async (U) => {
  await U.farm(); const hold = async (n) => { const b = await U.find(n); await U.at(b.x + b.width / 2, b.y + b.height / 2, 900); };
  const said = async (q) => { await U.key('Meta+a', 60); await U.key('Backspace', 100); await U.type(q, 500); return U.peek(() => { const e = document.querySelector('[data-findlist]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : 'no card'; }); };
  await hold('Search'); for (const q of ['lane z', 'lane p', 'gestation 1 lane z', 'room z', 'pen z', 'camera z', 'row z']) { const t = await said(q); U.ok(/^Nothing found$/.test(t), q + ': ' + t.slice(0, 90)); if (q === 'lane z') await U.shot('lane_z'); }
  for (const [q, re] of [['lane b', /^Lane B /], ['gestation 1 lane b', /^Lane B Gestation 1/], ['room g', /^Gestation/], ['pen b14', /^Pen B14/], ['lane gest', /^Lane A Gestation/], ['camera', /^Camera/], ['zone', /Zone/], ['z', /Zone/]]) { const t = await said(q); U.ok(re.test(t), q + ': ' + t.slice(0, 60)); }
  await said('gestation 1 lane b'); await U.key('Enter', 2200); await U.shot('open'); U.ok(await U.peek(() => (window.__l3 || window.__flow).ui().roomId) === 'g1', 'Enter opens it');
});
