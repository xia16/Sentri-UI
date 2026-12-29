// C9: a room copied across a corridor: the path goes along the corridor between the rooms and not on over the grass behind them
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC9', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.tag('Nursery 1', 'room'); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Duplicate room', 1500); await U.press('Across a corridor', 1500); await U.tap('[data-fl="dup:go"]', 2500); await H.home();
  await U.press('Add path', 900); await U.press('Suggest paths', 1500); await U.shot('added'); const a = await H.box('Nursery 1'), b = await H.box('Nursery 2'), up = await U.peek(([x, z0, z1]) => { const f = window.__flow, out = []; f.pathDoc().forEach((p) => { const P = f.pathPts(p); P.slice(1).forEach((q, i) => { const o = P[i]; if (Math.abs(q.x - o.x) < 0.3 && Math.abs(q.x - x) < 3 && Math.min(q.z, o.z) < z1 - 5 && Math.max(q.z, o.z) > z0) out.push(p.id + ' ' + (p.w || 120) / 100 + ' m wide from ' + o.z.toFixed(1) + ' to ' + q.z.toFixed(1)); }); }); return out; }, [(a.x1 + b.x0) / 2, a.z0, a.z1]);
  U.ok(!up.length, 'no path runs on between Nursery 1 and 2 to their back wall ' + up.join(' | ')); U.say(await H.text());
}, { vw: 1280, vh: 720 });
