// the pen editor: a right click does what Esc does, but does not close the pen; Enter presses the dark button of the card or the question
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03d', async (U) => {
  const T = require('../keys_hand.cjs')(U), P = U.page; await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200);
  const pen = async () => { for (let i = 0; i < 5 && !/pen:edit n\d+ /.test((await T.see()) + ' '); i++) { if (/pen:/.test(await T.see())) { await U.key('Escape', 500); if (/ask/.test(await T.see())) await U.tap('[data-fl="ed:one"]', 700); continue; } await T.rest(); await U.tag('B', 'lane', 700); await U.tap('[data-fl^="ed:edit:"]', 1500); } };
  const on = (f) => async () => { await pen(); await f(); }, mid = { x: 560, y: 800 };
  await T.row('Pen at rest', on(async () => 0), { rest: true, at: mid, enter: 'same', esc: /lane:1/ });
  await T.row('Add part, the list', on(async () => { await U.tap('[data-fl="ed:addpart"]', 500); }), { at: mid, esc: /pen:edit n\d+ \|/, enter: 'same' });
  await T.row('A part in the hand', on(async () => { await U.tap('[data-fl="ed:addpart"]', 400); await U.tap('[data-edpart]', 400); await P.mouse.move(600, 470, { steps: 4 }); }), { at: { x: 610, y: 470 }, esc: /pen:edit( card| tray)? n\d+ \|/, enter: 'same', shot: 'hand' });
  await T.row('A part picked', on(async () => { await U.tap('[data-fl="ed:part:0"]', 600); }), { at: mid, esc: /pen:edit n\d+ \|/ });
  await T.row('The floor card', on(async () => { await U.tap('[data-fl="ed:floorcard"]', 600); }), { at: mid, esc: /pen:edit n\d+ \|/ });
});
