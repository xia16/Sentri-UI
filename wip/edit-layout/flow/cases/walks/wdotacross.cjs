// round 44: the dots of a lane across the room stay under the hand that pulls them (it stands in the middle of the room and grows to both sides), and Fill the gap ends in front of such a lane
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wdotacross', async (U) => {
  const mid = async (s) => { const l = U.A.locator(s); if (!(await l.count())) return null; const b = await l.first().boundingBox(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, c: await l.first().evaluate((e) => getComputedStyle(e).cursor) }; };
  // held 0.2 s, then px along the way of the dot: where the hand and the dot are while it is held
  const pull = async (s, px, shot) => {
    const a = await mid(s); if (!a) { U.ok(false, 'no dot ' + s); return; } const k = { 'ew-resize': [1, 0], 'ns-resize': [0, 1], 'nwse-resize': [0.71, 0.71], 'nesw-resize': [0.71, -0.71] }[a.c] || [1, 0], m = U.page.mouse;
    await m.move(a.x, a.y); await m.down(); await U.wait(200); await m.move(a.x + k[0] * px, a.y + k[1] * px, { steps: 12 }); await U.wait(300); const b = await mid(s); await U.shot(shot); await m.up(); await U.wait(900); const d = b ? Math.round(Math.hypot(b.x - a.x, b.y - a.y)) : -1;
    U.ok(d > px * 0.55 && d <= px + 14, shot + ': the hand went ' + px + ', the dot ' + d);
  };
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room');
  // lanes A and B end in front of lane C: there is no floor to fill, and lane C is not pushed on
  await U.tag('A', 'lane'); await U.shot('a'); U.ok(!(await U.has('[data-fl^="fillwide"]')), 'no wider pens are offered for a lane that ends at lane C');
  for (const top of [false, true]) { if (top) await U.press('Plan', 1500); const t = top ? 'plan' : '3d'; await U.tag('C', 'lane', 1200); if (!(await mid('[data-pull="wide"]'))) await U.tap('[data-fl^="grp:"]', 1200); await pull('[data-pull="wide"]', 110, t + '_wide'); await U.key('Meta+z', 900); }
  // a walkway across between its pens
  await U.key('Escape'); await U.press('Add lane', 1500); await U.tap('[data-fl="endrow:door"]', 1500); await U.press('Sick pen', 1500); await U.press('Add a walkway across', 1000); await U.press('Add the walkway', 1500); await pull('[data-gap]', 60, 'plan_walkway'); await U.key('Meta+z', 900); await U.shot('undone');
});
