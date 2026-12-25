const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c3', async (U) => { await U.farm(); await U.edit(); const pg = U.page;
  const val = (k) => U.peek((k) => { const i = document.querySelector('[data-fl-in="' + k + '"]'); return i ? i.value : null; }, k), hist = () => U.peek(() => [window.__flow.hist.past.length, window.__flow.hist.future.length]);
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('R', 60); await U.key('Enter', 420); await U.tap('[data-fl-in="rmw"]', 200).catch(async () => { await U.press('Set size', 500); await U.tap('[data-fl-in="rmw"]', 200); });
  await U.type('7.2'); await U.key('Tab', 500); await U.type('15'); await U.key('Enter', 600); U.say('Tab size', (await U.state()).room, await val('rmw'), await val('rml')); await U.shot('size');
  await U.press('Add the first lane', 900); await U.shot('dash'); await U.press('Add pens', 500); await U.press('Farrowing crate', 700); await U.type('6'); await U.key('Tab', 600); U.say('Tab count', (await U.state()).room.lanes, await val('rn:0'));
  for (const t of ['abc', '-5', '2,5', '0', '', '9999']) { await U.tap('[data-fl-in="rn:0"]', 200); if (t) await U.type(t); else await U.key('Backspace', 100); await U.key('Enter', 500); U.say(JSON.stringify(t), 'box', await val('rn:0'), 'lane', (await U.state()).room.lanes[0].slice(0, 60)); }
  await U.tap('[data-fl="undo"]', 700); await U.tag('A', 'lane', 700); await U.shot('fit');
  await U.press('Add pens', 500); await U.press('Store, wash area, office', 700); await U.type('Store'); await U.key('Enter', 450); await U.shot('store'); await U.tap('[data-fl^="gdel:1"], [data-fl="delrun:1"]', 500).catch(async () => { U.say((await U.buttons()).filter((b) => /elete|emove/.test(b))); });
  U.say('msg', await U.peek(() => window.__flow.FL.msg)); });
