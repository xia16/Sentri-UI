// the farm and a zone in Edit layout: a right click does what Esc does, in every state; Enter presses the dark button. The table stays so that it is checked
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03a', async (U) => {
  const T = require('../keys_hand.cjs')(U), on = T.on; await U.farm(); await U.edit();
  const free = [[330, 640], [420, 640], [420, 700], [520, 700]].map((q) => ({ x: q[0], y: q[1] })), path = (n) => on(async () => { await U.press('Add path', 500); for (const p of free.slice(0, n)) await U.at(p.x, p.y, 350); });
  await T.row('Farm at rest', on(async () => 0), { rest: true, enter: 'same' });
  for (const n of ['Add zone', 'Add room']) await T.row(n, on(async () => { await U.press(n, 500); await U.hover(free[0], 200); }), { esc: /farm \| undo/, enter: 'same' });
  await T.row('Add path, no point', path(0), { esc: /farm \| undo/, enter: 'same' });
  await T.row('Add path, 1 point', path(1), { esc: /path:0/, enter: 'same' });
  await T.row('Add path, 3 points', path(3), { esc: /path:2/, enter: /farm.*pathcard/, shot: 'path3', clean: T.undo });
  await T.row('Farm details, name typed', on(async () => { await U.tap('[aria-label*="details:" i]', 800); await U.tap('[data-pa-in="plc:name"]', 300); await U.key('Meta+a', 60); await U.type('Xy', 100); }), {});
  await T.row('A zone, at rest', on(async () => { await U.tag('Isolation Zone', 'zone', 1500); }), { rest: true, enter: 'same' });
});
