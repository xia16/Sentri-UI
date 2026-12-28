// fault 53: Batch 32 has 50 sows with piglets: its farrowing is over, and what is said about it is about these litters. Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg53', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  await U.farm(); await V.room('fr2'); await V.pen('A7'); await U.press('Batch 32', 1000); let t = await V.txt(); await U.shot('batch'); U.ok(/50 sows, 580 piglets/.test(t) && !/Farrowing day/.test(t), 'no farrowing is running: ' + t);
  await U.tap('[data-a="task:post"]', 1000); t = await V.txt(); await U.shot('post'); U.ok(/44 of 50 checked/.test(t) && /day 9 of 10/.test(t), 'the check is, on day 9'); await U.press('Back', 800);
  await U.press('All dates', 900); await U.tap('[data-a="donetask"]', 1000); t = await V.txt(); await U.shot('done'); U.ok(/Batch 32/.test(t) && /Finished farrowing 50/.test(t) && /Alive now 580/.test(t), 'its farrowing: 50 litters, 580 alive: ' + t);
  const avg = (/Born alive \/ litter ([\d.]+)/.exec(t) || [])[1]; await U.press('Compare', 1500); t = await V.txt(); await U.shot('compare'); U.ok(t.includes('Batch 32') && t.includes(avg + ' born alive'), 'compared with the batches before it: ' + t);
  await V.pen('A7'); await U.shot('her'); t = await U.peek(() => (document.querySelector('[data-zone="her"]') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); U.ok(/^203976/.test(t) && /Alive now 12/.test(t), 'her own litter beside it: ' + t);
});
