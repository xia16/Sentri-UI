// an input method for Chinese: Enter takes the characters and Esc drops them; neither saves the name, closes the card nor sends the message
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03f', async (U) => {
  const T = require('../keys_hand.cjs')(U), P = U.page, cdp = await P.context().newCDPSession(P); await U.farm();
  // a key as the browser tells it while characters are put together
  const ime = async (key, code) => { await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: key, code: key, windowsVirtualKeyCode: 229 }); await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: key, code: key, windowsVirtualKeyCode: code }); await U.wait(400); }, half = (t) => cdp.send('Input.imeSetComposition', { text: t, selectionStart: t.length, selectionEnd: t.length });
  await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 700); await U.tap('[data-fl-in="rmname"]', 300); await U.key('Meta+a', 80); await half('保育'); await U.wait(300);
  const a = await T.see(); await ime('Enter', 13); const b = await T.see(); U.say(a, b); U.ok(/cursor:rmname/.test(b) && /undo:0/.test(b), 'Enter for the characters: the name is not saved yet and the cursor stays'); await U.shot('half');
  await half('保育室'); await ime('Escape', 27); const c = await T.see(); U.ok(/card:room/.test(c) && /cursor:rmname/.test(c), 'Esc for the characters: the card and the cursor stay: ' + c);
  await cdp.send('Input.insertText', { text: '保育室' }); await U.wait(300); await U.key('Enter', 900); const n = await U.peek(() => window.__flow.flRoom().name); U.ok(n === '保育室', 'then Enter saves the name: ' + n);
});
