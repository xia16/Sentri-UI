// Farm view: a right click does what Esc does, for everything that is picked or open, and leaves the room where it is
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03g', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), T = require('../keys_hand.cjs')(U); await U.farm(); await V.room('fr2');
  const rest = async () => { for (let i = 0; i < 7 && !/^view \| (farm|room)[^|]*$/.test(await T.see()); i++) await U.key('Escape', 420); if (!/room/.test(await T.see())) await V.room('fr2'); }, on = (f) => async () => { await rest(); await f(); }, at = { x: 760, y: 770 };
  await T.row('Room at rest', on(async () => 0), { rest: true, at: at, enter: 'same' });
  await T.row('A sow', on(async () => { await V.pen('A9', 1100); }), { at: at, enter: 'same', shot: 'sow' });
  await T.row('Her batch', on(async () => { await V.pen('A9', 1100); await U.press('Batch 32', 800); }), { at: at, enter: 'same' });
  await T.row('A task of the batch', on(async () => { await V.pen('A9', 1100); await U.press('Batch 32', 700); await U.tap('[data-a="task:post"]', 800); }), { at: at, shot: 'task' });
  await T.row('A lane', on(async () => { await U.tag('A', 'lane', 900); }), { at: at, enter: 'same' });
  await T.row('Devices', on(async () => { await U.press('Devices', 800); }), { at: at, enter: 'same' });
  await T.row('A device', on(async () => { await U.press('Devices', 700); await U.press('Climate controller', 800); }), { at: at, shot: 'device' });
  await T.row('Select', on(async () => { await U.press('Select', 800); }), { at: at, enter: 'same' });
  await T.row('Select, a lane ticked', on(async () => { await U.press('Select', 700); await U.tag('A', 'lane', 800); }), { at: at, shot: 'select' });
  await T.row('The View menu', on(async () => { await U.press('More view', 600); }), { at: at, enter: 'same' });
});
