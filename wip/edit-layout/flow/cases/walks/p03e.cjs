// cards with a field: what is half typed is dropped by a right click as by Esc, and saved by Enter; Enter and Esc of an input method (Chinese) belong to the characters
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03e', async (U) => {
  const T = require('../keys_hand.cjs')(U), on = T.on; await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200);
  const put = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 250); await U.key('Meta+a', 60); await U.type(v, 120); }, det = async () => { await U.tap('[data-fl="rsz:open"]', 600); }, lane = async () => { await U.tag('B', 'lane', 700); };
  const nm = () => U.peek(() => { const f = window.__flow, r = f.flRoom(); return r ? r.name : ''; });
  await T.row('Room name typed', on(async () => { await det(); await put('rmname', 'Oops'); }), { esc: /card:room \| undo:0$/, enter: /undo:1/, clean: T.undo }); U.ok((await nm()) === 'Nursery 1', 'the room has its name: ' + (await nm()));
  await T.row('Room width typed', on(async () => { await det(); await put('rmw', '11'); }), { esc: /card:room \| undo:0$/, enter: /undo:1/, clean: T.undo });
  await T.row('Lane name typed', on(async () => { await lane(); await put('name', 'Q'); }), { esc: /lane:1.* undo:0$/, enter: /undo:1/, clean: T.undo });
  await T.row('Pens in the lane typed', on(async () => { await lane(); await put('rn:0', '5'); }), { esc: /lane:1.* undo:0$/, enter: /undo:1/, clean: T.undo });
  await T.row('Walkway across, number typed', on(async () => { await lane(); await U.press('Add a walkway across', 600); await put('xwn', '2'); }), { esc: /lane:1[^|]* \| undo:0$/, enter: /undo:1/, clean: T.undo });
});
