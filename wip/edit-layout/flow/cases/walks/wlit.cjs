// The ground of a section or a zone is lit while the mouse is on it, and goes back when the mouse leaves for the grass, the top bar or the rail (round 44)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wlit', async (U) => {
  const lit = () => U.peek(() => { const f = window.__flow, o = []; ['zone', 'sec'].forEach((k) => Object.keys(f.pm[k]).forEach((id) => { const m = f.pm[k][id]; if ('#' + m.material.color.getHexString() !== String(m.userData.base).toLowerCase()) o.push(k + ' ' + id); })); return o.join(', '); });
  const on = () => U.peek(() => { const h = window.__flow.hoverChip; return h ? h.k : ''; });
  const go = async (a, b, n) => { const seen = []; let l = ''; for (let i = 0; i <= n; i++) { await U.page.mouse.move(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n); await U.page.waitForTimeout(25); const h = await on(); if (seen[seen.length - 1] !== h) seen.push(h); if (h === 'sec') l = l || (await lit()); } await U.wait(1200); return { seen: seen.join(' > '), l: l }; };
  await U.farm(); await U.edit(); await U.hover({ x: 700, y: 700 }, 900); U.ok((await lit()) === '', 'nothing lit at the start');
  for (const [n, a, b, k] of [['slow', { x: 700, y: 572 }, { x: 640, y: 780 }, 50], ['quick', { x: 700, y: 572 }, { x: 640, y: 780 }, 6], ['up', { x: 761, y: 309 }, { x: 740, y: 200 }, 10], ['rail', { x: 215, y: 415 }, { x: 36, y: 480 }, 12]]) { const r = await go(a, b, k), l = await lit(); await U.shot(n); U.ok(l === '' && (await on()) === '', n + ': over ' + r.seen + ', lit after: ' + (l || 'nothing')); if (n === 'slow') U.ok(/sec/.test(r.l), 'lit while the mouse is on it: ' + r.l); }
  await U.press('Zoom in', 900); await U.press('Zoom in', 900); let p = null; for (let x = 200; x < 1350 && !p; x += 25) { await U.hover({ x: x, y: 150 }, 200); if ((await on()) === 'sec') p = { x: x, y: 150 }; }
  if (p) { const r = await go(p, { x: p.x, y: 100 }, 20), l = await lit(); await U.shot('bar'); U.ok(l === '', 'onto the top bar: over ' + r.seen + ', lit after: ' + (l || 'nothing')); }
});
