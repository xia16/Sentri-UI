// Where every pen of a lane shows its number, the pen under the mark of a device shows it too, beside the mark on its own pen: a gap in the row reads as a pen that is missing. (round 45, 4b29)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), E = process.env;
walk('wcrates' + (E.KK || ''), async (U) => {
  await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.press('Add zone', 900); await U.drag({ x: 760, y: 180 }, { x: 1090, y: 380 }, { ms: 1500 }); await U.type('Farrow unit'); await U.key('Enter', 900);
  await U.press('Add the first room', 2200); await U.type('F1'); await U.key('Enter', 900); await U.press('Add the first lane of pens', 1200); await U.press('Farrowing crate', 900); await U.type('6'); await U.key('Enter', 900); await U.press('Duplicate lane', 1200); await U.tap('[data-fl="selback"]', 900);
  const all = async (n) => { const t = [...new Set((await U.tags('pen')).map((q) => q.text).filter((x) => /^[AB]\d$/.test(x)))].sort(); U.ok(t.length === 12, n + ', every crate has its number: ' + t.join(' ')); await U.shot(n.replace(/ /g, '')); };
  const k = E.KK || 'water';
  for (const u of [0, 1]) { if (!(await U.has('[data-fl="devk:' + k + '"]'))) await U.tap('[data-fl="adddev"]', 900); await U.tap('[data-fl="devk:' + k + '"]', 1000); const c = await U.peek((i) => { const f = window.__flow, d = f.Dv().room[f.flRoom().id].pens.filter((p) => p.code[0] === 'AB'[i])[2]; return [d.u, d.v]; }, u), t = await U.pt(c[0], c[1]); await U.at(t.x, t.y, 900); }
  await U.tap('[data-fl="selback"]', 900); await U.hover({ x: 300, y: 300 }, 600); await all('Plan'); await U.press('3D', 2000); await U.hover({ x: 300, y: 300 }, 600); await all('3D'); await U.press('Zoom in', 1500); await all('3D nearer');
  U.ok(!U.errs.length, 'no errors');
}, { vw: +E.VW || 1280, vh: +E.VH || 720 });
