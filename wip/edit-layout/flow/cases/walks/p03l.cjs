// Farm view, the rest: a pig in a group pen, the Pigs list with something typed in its field, a camera, and the chat: what is typed there stays, and Enter of an input method does not send it
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03l', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), T = require('../keys_hand.cjs')(U), P = U.page, at = { x: 760, y: 770 }; await U.farm(); await V.room('n1');
  const rest = async () => { for (let i = 0; i < 7 && !/^view \| (farm|room)[^|]*( \| cursor.*)?$/.test(await T.see()); i++) await U.key('Escape', 420); if (!/room/.test(await T.see())) await V.room('n1'); }, on = (f) => async () => { await rest(); await f(); };
  await T.row('A pen of weaners', on(async () => { await V.pen('A3', 1300); }), { at: at, enter: 'same', shot: 'group' });
  await T.row('The Pigs card', on(async () => { await U.press('Pigs', 1200); }), { at: at, enter: 'same', shot: 'pigs' });
  await rest(); const chat = U.A.locator('textarea, input').filter({ visible: true }); const n = await chat.count(); U.say('fields', n);
  await U.press('Devices', 800); await chat.last().click(); await U.type('How is ro', 200); await T.right(at); const s = await T.see(); U.ok(!/panel/.test(s) && /How is ro/.test(s), 'a right click on the map with the cursor in the chat: the card closes, the chat keeps its text (' + s + ')');
  const cdp = await P.context().newCDPSession(P), msgs = () => U.peek(() => document.body.innerText.split('保育').length - 1); await cdp.send('Input.imeSetComposition', { text: '保育', selectionStart: 2, selectionEnd: 2 }); await U.wait(200);
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 }); await U.wait(500); const v = await T.see(); U.ok(/How is ro保育/.test(v) && !(await msgs()), 'Enter for the characters does not send the message (' + v + ')'); await U.shot('chat');
});
