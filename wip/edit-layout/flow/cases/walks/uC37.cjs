// C37: a space by the door leaves every name in Farm view: its own, that of the space beside the lanes, and the letters of all lanes, in 3D and in Plan, none over another
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC37', async (U) => {
  const look = async (m) => { await U.press(m, 1700); await U.page.mouse.move(760, 860); await U.wait(500); const t = (await U.tags('lane')).filter((x) => x.w > 4), nm = t.map((x) => x.text); await U.shot('view_' + m); const miss = ['A', 'B', 'C', 'D', 'E', 'Scales', 'Office'].filter((n) => !nm.includes(n)); U.ok(!miss.length, m + ': all names are there' + (miss.length ? ', missing ' + miss.join(', ') : '')); const over = []; t.forEach((a, i) => t.forEach((b, j) => { if (j > i && Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 1) over.push(a.text + '/' + b.text); })); U.ok(!over.length, m + ': none lies on another ' + over.join(' ')); };
  // (the + of a place shows under the pointer)
  const put = async (q) => { const b = await U.locBox(U.A.locator(q).first()), p = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await U.hover(p, 500); await U.at(p.x, p.y, 1300); }, door = () => put('[data-fl="endrow:door"]');
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.press('Add space', 1000); await put('[data-fl="spot:4:right"]'); await U.type('Scales', 80); await U.key('Enter', 900);
  await U.press('Add space', 1000); await door(); await U.type('Office', 80); await U.key('Enter', 900); await U.key('Escape', 700); await U.press('Done', 2500);
  if (!(await U.tags('lane')).some((x) => x.text === 'E')) { const s = await U.state(); if (s.view !== 'room') await U.tag('Gestation 1', 'room'); }
  for (const m of ['3D', 'Plan']) await look(m);
});
