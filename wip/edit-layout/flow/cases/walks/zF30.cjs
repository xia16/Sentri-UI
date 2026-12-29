// F30, F31: a lane across the back with one or two big pens keeps its numbers in Farm view beside the stalls in front of it, and a click on such a number opens the pen
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF30', async (U) => {
  await U.farm(); await U.edit(); await U.press('Add room'); await U.at(1010, 760, 2400); await U.type('Group'); await U.key('Enter', 800);
  await U.press('Add the first lane', 1000); await U.press('Add pens', 900); await U.press('Free-access stall'); await U.type('15'); await U.key('Enter', 800);
  await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1000); await U.press('Same as lane A', 900);
  await U.press('Add space', 1200); await U.tap('[data-fl="spot:0:right"]', 1200); await U.type('Lying area'); await U.key('Enter', 800);
  await U.press('Add space', 1200); await U.tap('[data-fl="stat:1"]', 1200); await U.type('Straw'); await U.key('Enter', 900);
  await U.press('Add lane', 1200); await U.tap('[data-fl="endrow:far"]', 1200); await U.press('Add pens', 900); await U.tap('[data-fl="np:open"]', 1500); await U.tap('[data-fl="np:pick:esf"]', 2000);
  await U.tap('[data-fl-in="edper"]', 300); await U.key('ControlOrMeta+a', 100); await U.type('60'); await U.key('Enter', 900);
  if (!process.env.ONEPEN) await U.tap('[data-fl="ed:pair"]', 1200);
  await U.tap('[data-fl-in="edname"]', 300); await U.key('ControlOrMeta+a', 100); await U.type('ESF 60'); await U.tap('[data-fl="ed:save"]', 2500);
  await U.tap('[data-fl="pickt:esf-60"]', 2000); await U.press('Done', 3500);
  const D = process.env.ONEPEN ? ['D1'] : ['D1', 'D2'], there = async (n) => { await U.shot(n); const t = (await U.tags('pen')).map((q) => q.text); U.ok(D.every((d) => t.includes(d)), n + ': ' + D.join(' and ') + ' are there (' + t.join(' ') + ')'); };
  const click = async (n) => { const T = (await U.tags('pen')).find((q) => q.text === n); if (!T) { U.ok(false, 'no number ' + n + ' to click'); return; } await U.page.mouse.move(T.x, T.y); await U.wait(400); U.clicks++; await U.page.mouse.down(); await U.wait(150); await U.page.mouse.up(); await U.wait(1600); const p = await U.peek(() => (window.__l3.ui().psel || []).join() || ((window.__l3.gpS() || {}).code || '')); U.ok(p === n, 'a click on ' + n + ' opens ' + (p || 'nothing')); await U.key('Escape', 1500); };
  await there('3D'); for (const n of D.concat('B7')) await click(n);
  await U.press('Zoom out', 1200); await there('3D zoomed out'); await U.press('Zoom in', 1200);
  await U.press('Plan', 2200); await there('Plan'); for (const n of D) await click(n); await U.press('Zoom out', 1200); await there('Plan zoomed out');
  await U.press('3D', 2200); await there('3D again');
});
