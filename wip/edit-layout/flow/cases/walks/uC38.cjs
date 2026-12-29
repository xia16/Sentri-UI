// C38: Undo and Redo of a zone, of a path and of their deletion, while the map is zoomed in on something else: the view goes to where it happened. What is in sight leaves the view alone
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC38', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), f = (p) => p.y > 90 && p.y < 860 && p.x > 80 && p.x < 1420, sees = async (P) => { for (const q of P) if (f(await H.scr(q[0], q[1]))) return true; return false; };
  const near = async () => { await U.press('Fit to the screen', 1400); await U.page.mouse.move(700, 330); for (let i = 0; i < 6; i++) { await U.page.mouse.wheel(0, -300); await U.wait(350); } await U.wait(600); }, spot = () => H.scr(60, -20);
  await U.farm(); await U.edit();
  // a zone
  await U.press('Add zone', 900); await U.drag({ x: 300, y: 690 }, { x: 650, y: 800 }, { hold: 150, ms: 900 }); await U.key('Enter', 900); await H.home(); const Z = await U.peek(() => { const c = window.__flow, z = c.M().zones[c.M().zones.length - 1], r = c.rectOf('zone', z.id); return [[r.x0, r.z0], [r.x1, r.z1], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]]; }), nz = () => U.peek(() => window.__flow.M().zones.length), n1 = await nz();
  await near(); U.ok(!(await sees(Z)), 'zoomed in the new zone is out of sight'); await U.key('Meta+z', 2200); U.ok(await nz() === n1 - 1, 'Undo of the zone'); U.ok(await sees(Z), 'and the view shows where it was'); await U.shot('zone_undone');
  await near(); await U.key('Meta+Shift+z', 2200); U.ok(await nz() === n1 && await sees(Z), 'Redo: the view shows the zone'); await U.shot('zone_redone'); await U.key('Meta+z', 1800);
  // a path
  await U.press('Fit to the screen', 1400); await U.press('Add path', 900); await H.click({ x: 300, y: 700 }, 600); await H.click({ x: 700, y: 760 }, 600); await U.press('Finish path', 1200); await H.home(); const p = (await H.paths()).pop(), n = async () => (await H.paths()).length;
  await near(); U.ok(!(await sees(p.pts)), 'zoomed in the path is out of sight'); await U.key('Meta+z', 2200); U.ok(!(await n()) && await sees(p.pts), 'Undo of the path: the view shows where it was'); await near(); await U.key('Meta+Shift+z', 2200); U.ok(await n() === 1 && await sees(p.pts), 'Redo: the view shows the path'); await U.shot('path_redone');
  // in sight: the view stays
  const a = await spot(); await U.key('Meta+z', 1500); const b = await spot(); U.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3, 'Undo of a path that is in sight leaves the view alone'); await U.key('Meta+Shift+z', 1500); const c = await spot(); U.ok(Math.hypot(a.x - c.x, a.y - c.y) < 3, 'and Redo');
});
