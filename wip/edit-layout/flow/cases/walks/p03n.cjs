// a message with a dark button, and Enter where nothing may happen: an empty room with its one button, two quick presses, a key that is held
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03n', async (U) => {
  const H = require('../rooms_hand.cjs')(U), T = require('../keys_hand.cjs')(U), P = U.page; await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 2000); const A = await H.box('Quarantine 1');
  await U.press('Add room', 1200); await U.drag(await H.scr(A.x0 - 0.2, A.z0 + 1), await H.scr(A.x0 - 9, A.z1 - 0.5), { ms: 1900 }); await U.key('Escape', 500); /* (once: a second time goes out of the room) */
  let s = await T.see(); if (!/room/.test(s)) U.ok(false, 'the new room is not open: ' + s); await U.key('Enter', 600); U.ok((await T.see()) === s, 'an empty room: Enter does not begin a lane (' + (await T.see()) + ')');
  await U.press('Add the first lane of pens', 1300); await U.tap('[data-fl="pickt:group"]', 1400); await U.tap('[data-fl="duplane"]', 1300); const a = (await U.state()).room; U.say(await T.dark()); await U.shot('fit');
  await U.key('Enter', 1300); const b = (await U.state()).room; await U.shot('fit_enter'); U.ok(a.outside > 0 && b.outside === 0, 'Enter does what the dark button of the message says: ' + a.outside + ' pens outside, then ' + b.outside);
  // held, and twice at once: one walkway, one step
  await T.rest(); await U.tag('A', 'lane', 900); await U.press('Add a walkway across', 800); const n0 = +/undo:(\d+)/.exec(await T.see())[1]; await P.keyboard.down('Enter'); for (let i = 0; i < 6; i++) { await P.keyboard.down('Enter'); await P.waitForTimeout(40); } await P.keyboard.up('Enter'); await P.keyboard.press('Enter'); await U.wait(900); s = await T.see(); U.ok(+/undo:(\d+)/.exec(s)[1] === n0 + 1, 'Enter held and pressed again adds one walkway (' + s + ')');
});
