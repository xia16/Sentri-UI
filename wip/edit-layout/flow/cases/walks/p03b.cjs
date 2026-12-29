// an open room, things being added: a right click does what Esc does, Enter presses the dark button
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03b', async (U) => {
  const T = require('../keys_hand.cjs')(U), on = T.on; await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); const rest = /room z1 n1 \| undo:0$/;
  await T.row('Room at rest', on(async () => 0), { rest: true, enter: 'same', clean: async () => { if (!/room/.test(await T.see())) await U.tag('Nursery 1', 'room', 2000); } });
  for (const n of ['Add lane', 'Add door', 'Add space']) await T.row(n, on(async () => { await U.press(n, 600); }), { esc: rest, enter: 'same', shot: n === 'Add lane' ? 'lane' : '' });
  await T.row('Add device, the list', on(async () => { await U.press('Add device', 600); }), { esc: rest, enter: 'same' });
  for (const k of ['camera', 'fan', 'temp']) await T.row('Add device, ' + k, on(async () => { await U.press('Add device', 500); await U.tap('[data-fl="devk:' + k + '"]', 500); }), { esc: /add:dev/, enter: 'same' });
  await T.row('Reshape walls', on(async () => { await U.tap('[data-fl="rsz:open"]', 600); await U.press('Reshape walls', 700); }), { esc: /card:room/, enter: 'same' });
});
