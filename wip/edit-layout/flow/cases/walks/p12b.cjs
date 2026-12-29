// 12, the messages: with Undo, plain, with a question, long ones, with the chat open, in the pen editor and in Farm view
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p12b', async (U) => {
  const B = require(process.env.FLOW + '/tools/lowline.cjs')(U), V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), step = B.step, free = B.free, said = () => U.peek(() => { const f = window.__flow; return (f.FL && f.FL.msg) || ((f.ui().toast || {}).text) || (f.FL && f.FL.ed && f.FL.ed.msg) || ''; });
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2400); await U.hover({ x: 640, y: 780 }, 300);
  await step('a lane deleted', async () => { await U.tag('B', 'lane', 900); await U.press('Delete lane', 1000); }, 'lane'); U.ok(/removed/.test(await said()), 'it is the message: ' + (await said())); await U.press('Undo', 900);
  await free(); await step('the main door cannot go', async () => { const t = (await U.tags('door'))[0]; await U.at(t.x, t.y, 900); await U.key('Delete', 700); }, 'plain'); U.say('said:', await said()); await free();
  // the pen editor says why something does not go
  await step('the pen editor says no', async () => { await U.tag('A', 'lane', 900); await U.press('Edit pen', 1600); await U.tap('[data-fl="ed:exact"]', 500); await U.tap('[data-fl-in="edw"]', 200); await U.key('ControlOrMeta+a', 60); await U.type('0.1', 60); await U.key('Enter', 500); }, 'editor'); U.say('said:', await said());
  for (let i = 0; i < 4 && await U.peek(() => !!window.__flow.FL.ed); i++) await U.key('Escape', 700); await free();
  // a room with a long name, deleted while the chat is open
  await U.press('Chat', 1300); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl-in="rmname"]', 200); await U.key('ControlOrMeta+a', 60); await U.type('Nursery for the weaners of batch 32 and 33', 60); await U.key('Enter', 900);
  await step('a long message, the chat open', () => U.press('Delete room', 1700), 'long'); U.ok(/weaners/.test(await said()), 'it is the message: ' + (await said()));
  await step('and the chat closed again', () => U.press('Hide chat', 1300), 'long2'); await U.press('Undo', 1500);
  // a room in the hand
  { const t = (await U.tags('room')).find((q) => /Quarantine 1/.test(q.text)); if (t) { await U.page.mouse.move(t.x, t.y); await U.page.mouse.down(); await U.wait(200); for (let i = 1; i <= 10; i++) { await U.page.mouse.move(t.x + 6 * i, t.y + 4 * i); await U.wait(30); } await B.same('a room in the hand', 'hand').catch((e) => U.say(String(e))); await U.page.mouse.move(t.x, t.y); await U.page.mouse.up(); await U.wait(900); /* (put back where it was: no step, so nothing to undo; the new name stays, and Done has something to say) */ } }
  // Farm view
  await step('Done', () => U.press('Done', 1500), 'done'); U.say('said:', await said()); await U.wait(6500);
  await V.room('g1'); await U.press('Select', 1200); for (const c of ['A3', 'A4']) await V.pen(c, 700); await step('Farm view: what was done with the picked pigs', () => U.press('Move', 600), 'move'); U.ok(/preview/.test(await said()), 'it is the message: ' + (await said()));
  await step('and with a card open at the right', () => U.press('Devices', 900), 'movecard');
});
