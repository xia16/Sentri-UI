// F29: rooms in no section keep letter and number in Farm view at every zoom: F2 is not called 2, Barn12 is not called 12
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF29', async (U) => {
  const nm = process.env.NAME || 'F1';
  await U.farm(); await U.edit(); await U.press('Show chat', 900); await U.press('Plan', 1500);
  await U.press('Add zone', 900); await U.drag({ x: 760, y: 180 }, { x: 1090, y: 380 }, { ms: 1500 }); await U.type('Farrow unit'); await U.key('Enter', 900);
  await U.press('Add the first room', 2200); await U.type(nm); await U.key('Enter', 900);
  await U.press('Add the first lane of pens', 1200); await U.press('Farrowing crate', 900); await U.type('6'); await U.key('Enter', 900); await U.press('Duplicate lane', 1200);
  await U.tap('[data-fl="selback"]', 900); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Duplicate room', 1500);
  await U.tap('[data-fl-in="dupn"]', 300); await U.key('ControlOrMeta+a', 100); await U.type('5', 900); await U.tap('[data-fl="dup:go"]', 3000);
  await U.press('Done', 3500);
  const all = async (n) => { const q = await U.peek(() => { const f = window.__l3; return f.M().rooms.filter((r) => !r.section).map((r) => { const L = f.labels.get('room:' + r.id); return [r.name, L && L.vis ? L.el.innerText.split('\n')[0].trim() : '']; }); }); const bad = q.filter((x) => !x[1] || /^\d+[a-z]?$/.test(x[1])); U.ok(q.length >= 6 && !bad.length, n + ': ' + q.map((x) => x[1] || x[0] + ' missing').join(', ')); await U.shot(n); };
  await all('done'); for (let i = 1; i <= 3; i++) { await U.press('Zoom out', 1500); await all('out' + i); }
  await U.press('3D', 2000); await all('out3 in 3D');
});
