// Custom pen type: the list to start from, the new pen, its name. A right click never throws a new pen away
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03p', async (U) => {
  const T = require('../keys_hand.cjs')(U), at = { x: 560, y: 800 }; await U.farm(); await U.edit(); await U.tag('Sick', 'room', 1800); const s0 = await T.see();
  const list = async () => { await T.rest(); await U.press('Add lane', 1000); await U.tap('[data-fl^="spot:"], [data-fl^="endrow:"]', 1100); await U.tap('[data-fl="np:open"]', 1300); };
  U.say(s0); const r = await T.row('The list to start from', list, { at: at, enter: 'same', shot: 'list', clean: async () => { for (let i = 0; i < 6 && /pen:|newtype/.test(await T.see()); i++) await U.key('Escape', 700); await T.undo(); } }); U.say(r.esc);
  await list(); await U.peek(() => 0); await U.at(1240, 300, 1600); U.say('after a type was chosen', await T.see(), await T.dark()); await U.shot('new'); const n0 = await T.see(); await T.right(at, 6); U.ok((await T.see()) === n0, 'the new pen: a right click changes nothing (' + (await T.see()) + ')'); await U.key('Enter', 700); U.say('enter', await T.see()); await U.key('Escape', 900); U.say('esc', await T.see()); await U.shot('esc');
});
