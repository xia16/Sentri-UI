// The piglets stay in the tag of a room after its pens were changed, and stay out of the number of Pigs. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tBpiglets', async (U) => {
  const { V } = require('../view_see.cjs')(U), tag = async () => { const t = (await U.tags('room')).find((q) => q.room === 'fr2'); return t ? JSON.stringify(t) : ''; }, det = () => U.peek(() => { const c = window.__l3, r = (c.IP.rooms || c.IP.room || {}).fr2 || {}; return [r.detail, r.short, r.pigs].join(' | '); });
  await U.farm(); await V.room('fr3'); await U.shot('1before'); U.say('before', await det(), await tag()); await V.up(); await V.room('fr2'); const p0 = (/Pigs (\d+)/.exec(await V.bar()) || [])[1];
  await U.edit(); await U.tag('B', 'lane', 1200); for (let i = 0; i < 4; i++) await U.press('One fewer', 700); await U.shot('2edit'); await U.press('Done', 2600); const p1 = (/Pigs (\d+)/.exec(await V.bar()) || [])[1]; U.say('pigs', p0, p1);
  await V.up(); await V.room('fr3'); await U.shot('3after'); const d = await det(); U.say('after', d, await tag()); U.ok(/\d+ sows, \d+ piglets/.test(d.split(' | ')[0]), 'the tag still has the piglets: ' + d); const m = /(\d+) sows, (\d+) piglets/.exec(d) || []; U.ok(+m[1] === +p1 && +m[2] > 450 && +m[2] < 580, 'fewer sows, fewer piglets, and Pigs counts the sows: ' + p1);
  U.ok(!U.errs.length, 'no errors');
});
