// E19: Add lane in line after a lane that holds a space: the choice says the number the next pen really gets
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE19', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500);
  await U.press('Add space', 1200); await U.tap('[data-fl="stat:4"]', 1500); await U.type('Store'); await U.key('Enter', 900); await U.key('Escape', 900);
  await U.press('Add lane', 1500); await U.tap('[data-fl="spot:4:in"]', 1200); await U.shot('1choice'); const t = await U.peek(() => document.querySelector('[data-fl="cont"]').innerText.replace(/\s+/g, ' ')), said = (/then E(\d+)/.exec(t) || [])[1];
  await U.tap('[data-fl="cont"]', 1500); await U.tap('[data-fl^="pickt:"]', 2000); const at = await U.peek(() => { const f = window.__flow, L = f.flRows(f.flGeom())[4], k = L.runs.length - 1; return { first: L.runs.slice(0, k).reduce((a, q) => a + (q.space ? 0 : q.n), 0) + 1, spaces: L.runs.filter((q) => q.space).length, codes: f.Dv().room[f.flRoom().id].pens.filter((p) => p.lane === 4 && p.run === k).map((p) => p.code)[0] }; });
  await U.shot('2pens'); U.ok(at.spaces === 1, 'lane E holds a space'); U.ok('E' + said === at.codes, 'said "' + t + '", the first new pen is ' + at.codes);
  // (a lane that is a space only)
  await U.key('Escape', 700); await U.key('Escape', 700); await U.press('Add space', 1200); await U.tap('[data-fl="spot:0:left"]', 1500); await U.type('Wash'); await U.key('Enter', 900); await U.key('Escape', 900);
  await U.press('Add lane', 1500); await U.tap('[data-fl="spot:0:in"]', 1200); await U.shot('3choice'); const c = await U.peek(() => ['cont', 'newin'].map((k) => document.querySelector('[data-fl="' + k + '"]').innerText.replace(/\s+/g, ' ')).join(' | ')); U.ok(/Continue Wash Walkway, then the pens/.test(c) && /New lane F/.test(c), c);
  await U.tap('[data-fl="newin"]', 1500); await U.tap('[data-fl^="pickt:"]', 2000); const q = await U.peek(() => { const f = window.__flow, r = f.flRoom(); return f.flRows(f.flGeom()).map((l, i) => (f.rowSpace(r, i) || l.name) + ((r.lanes[i] || {}).inline ? ' after ' + r.lanes[i].inline.of : '')).join(', '); }); await U.shot('4new'); U.ok(/^Wash, A, B, C, D, E, F after G$/.test(q), q);
});
