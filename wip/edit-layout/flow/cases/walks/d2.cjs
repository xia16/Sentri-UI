const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// the back row's walkway; stall size; a crate cannot be made narrower than what is in it
walk('d2', async (U) => {
  const set = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 250); await U.type(v); await U.key('Enter', 600); };
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1300); await U.tag('C', 'lane', 900); await set('wk:lanes', '1.2'); await U.shot('row'); U.say((await U.state()).room, (await U.state()).msg);
  await U.key('Escape', 900); await U.key('Escape', 900); await U.key('Escape', 1500); await U.key('Escape', 1500); await U.shot('up'); await U.tag('Farrowing Room 1', 'room', 1500).catch(() => U.tag('Room 1', 'room', 1500)); await U.tag('A', 'lane', 900); await U.tap('[data-fl="grp:0"]', 500); await set('pz:w:0', '0.7'); await U.shot('crate'); U.say((await U.state()).room.lanes, (await U.state()).msg); await set('pz:w:0', '1.65'); U.say((await U.state()).room.lanes, (await U.state()).msg); await U.shot('crate2');
});
