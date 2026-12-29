// an open room, things that are picked and cards with a dark button
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03c', async (U) => {
  const T = require('../keys_hand.cjs')(U), K = require('../hold_hand.cjs')(U), on = T.on; await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); const rest = /room z1 n1 \| undo:0$/;
  await T.row('A pen clicked by mistake', on(async () => { const p = await U.pt(200, 300); await U.at(p.x, p.y, 700); }), { esc: rest, enter: 'same', shot: 'pen' });
  await T.row('A lane, by its letter', on(async () => { await U.tag('B', 'lane', 700); }), { esc: rest, enter: 'same' });
  await T.row('Add pens', on(async () => { await U.tag('B', 'lane', 700); await U.press('Add pens', 600); }), { esc: /lane:1/, enter: 'same' });
  await T.row('Walkway across', on(async () => { await U.tag('B', 'lane', 700); await U.press('Add a walkway across', 700); }), { esc: /lane:1 \|/, enter: /undo:1/, shot: 'across', clean: T.undo });
  await T.row('A door', on(async () => { const t = (await U.tags('door'))[0]; await U.at(t.x, t.y, 700); }), { esc: rest, enter: 'same' });
  await T.row('A device', on(async () => { const t = await K.dev('camera'); await U.at(t.x, t.y, 700); }), { esc: rest, enter: 'same' });
  await T.row('Room details', on(async () => { await U.tap('[data-fl="rsz:open"]', 700); }), { esc: rest, enter: 'same' });
  await T.row('Duplicate room, 4 of them', on(async () => { await U.tap('[data-fl="rsz:open"]', 600); await U.press('Duplicate room', 700); for (let i = 0; i < 3; i++) await U.tap('[data-fl="dup:more"]', 250); }), { esc: /card:room \|/, enter: /undo:1/, shot: 'dup', clean: async () => { await T.undo(); if (!/room z1 n1/.test(await T.see())) await U.tag('Nursery 1', 'room', 2000); } });
});
