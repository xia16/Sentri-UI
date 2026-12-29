// an open room, the rest of what can be picked: one pen, a walkway, a space, the question under a lane that does not fit, the copies of a room
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03j', async (U) => {
  const T = require('../keys_hand.cjs')(U), on = T.on, rest = /room z1 n1 \| undo:0$/, at = { x: 1150, y: 780 }; await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); const home = async () => { await T.undo(); if (!/room z1 n1/.test(await T.see())) await U.tag('Nursery 1', 'room', 2000); };
  await T.row('One pen of a lane', on(async () => { const p = await U.pt(200, 300); await U.at(p.x, p.y, 1300); const q = await U.pt(200, 300); await U.at(q.x, q.y, 800); }), { at: at, esc: rest, enter: 'same' });
  await T.row('A walkway', on(async () => { const w = await U.peek(() => { const s = window.__flow.flSize(); return [s.W / 2, s.L * 0.06]; }), p = await U.pt(w[0], w[1]); await U.at(p.x, p.y, 900); }), { at: at, enter: 'same', shot: 'walk' });
  await T.row('Copies of a room, the number typed', on(async () => { await U.tap('[data-fl="rsz:open"]', 600); await U.press('Duplicate room', 700); await U.type('2', 300); }), { at: at, esc: /card:room \|/, enter: /undo:1/, clean: home });
  await T.row('A menu of the view', on(async () => { await U.tap('[aria-label^="More"]', 600); }), { at: at, enter: 'same' });
});
