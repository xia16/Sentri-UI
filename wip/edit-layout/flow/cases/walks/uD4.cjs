// uD4.cjs (D4): the line after Change writes a pen type of one's own as it was named, and one of the list as before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD4', async (U) => {
  const msg = () => U.peek(() => window.__flow.FL.msg);
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room'); await U.tag('A', 'lane', 1200); await U.press('Change', 1200);
  await U.tap('[data-fl="np:open"]', 1500); await U.press('Flat-deck nursery', 1500); await U.tap('[data-fl-in="edname"]', 300); await U.type('Smith pen 2', 200); await U.press('Save', 2400);
  await U.tap('[data-fl="pickt:smith-pen-2"]', 1200); const a = await msg(); await U.shot('own'); U.ok(/^\d+ × Smith pen 2 in the place of 2 sick pens$/.test(a), 'its own name: ' + a);
  await U.tap('[data-fl="swap:0"]', 1200); await U.press('Covered-end pen', 1500); const b = await msg(); U.ok(/^\d+ covered-end pens? in the place of \d+ × Smith pen 2$/.test(b), 'and one of the list the other way round: ' + b);
});
