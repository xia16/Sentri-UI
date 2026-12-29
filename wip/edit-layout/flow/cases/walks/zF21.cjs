// F21: a scale over pens without pigs has no average: its tile and its card say so; with pigs it reads as before. (round 42)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF21', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), tile = () => U.peek(() => { const e = [...document.querySelectorAll('[data-zone="panel"] [data-a^="dv:"]')].find((x) => /Scale/.test(x.innerText)); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const put = async (rid) => { await V.room(rid); await U.edit(); await U.press('Add device'); await U.press('Scale', 900); await U.tap('[data-fl="devlane:0"]', 1500); await U.press('Done', 2500); await U.press('Devices', 1300); };
  await U.farm(); await put('fr1'); let t = await tile(); U.ok(/No pigs/.test(t) && !/0 kg/.test(t), 'the tile over empty pens: ' + t); await U.press('Scale', 1300); await U.shot('empty'); let p = await V.txt(); U.ok(/No pigs/.test(p) && !/average|0 kg/.test(p) && /Pens served 26/.test(p), 'the card: ' + p.slice(0, 160));
  await V.back(''); await V.up(); await put('fr2'); t = await tile(); U.ok(/\d+ kg/.test(t), 'over pens with sows: ' + t); await U.press('Scale', 1300); await U.shot('sows'); p = await V.txt(); U.ok(/kg/.test(p) && /a pig on average/.test(p) && /Pigs weighed \d/.test(p), 'the card: ' + p.slice(0, 160));
  U.ok(!U.errs.length, 'no errors');
});
