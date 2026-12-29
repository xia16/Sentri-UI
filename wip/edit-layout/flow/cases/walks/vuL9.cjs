// L9: a batch that is open stays open when one goes up with the arrow: its card, its colours on the map and the chat agree. Closed there, one stays there. A boar is no sow.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuL9', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), bv = () => U.peek(() => (window.__l3.ui().bv || {}).id || '');
  await U.farm(); await V.room('fr2'); await V.pen('A7'); await U.press('Batch 32', 1300); await U.press('Up one level', 1700); let s = await see('up'); await U.shot('1_up');
  U.ok(/^Batch 32/.test(s.card) && (await bv()) === '32' && /^Batch 32/.test(s.chip) && /^Farrowing/.test(s.bar), 'at the section the card, the map and the chat are all about Batch 32'); await U.press('Up one level', 1700); s = await see('up again'); await U.shot('2_zone'); U.ok(/^Batch 32/.test(s.card) && (await bv()) === '32', 'at the zone too');
  await U.press('Close', 1500); s = await see('X'); await U.shot('3_closed'); U.ok(!s.card && !(await bv()) && s.view !== 'room' && /^Production Zone 1/.test(s.bar) && /Production Zone 1/.test(s.chip), 'its X shuts it, and one is where one was: ' + s.bar.slice(0, 40) + ' | ' + s.chip);
  // from where it was opened the X and the arrow of the card do what they did
  await V.room('fr2'); await V.pen('A7'); await U.press('Batch 32', 1300); await U.press('Close', 1500); s = await see('X in the room'); U.ok(!s.card && !s.batch && s.view === 'room', 'opened and shut in the room'); await V.pen('A7'); await U.press('Batch 32', 1300); await U.press('Up one level', 1500); await U.key('Escape', 1700); s = await see('Esc'); await U.shot('4_esc'); U.ok(/A7/.test(s.card) && s.view === 'room', 'Esc goes back to the sow it was opened from'); await V.back('fr2'); await V.up();
  // Edit layout shuts it as well: afterwards there is no card of a batch the map says nothing about
  await V.room('fr2'); await V.pen('A7'); await U.press('Batch 32', 1300); await U.press('Up one level', 1500); await U.press('Edit layout', 2500); await U.press('Done', 2500); s = await see('after Edit layout'); await U.shot('5_edited'); U.ok(!s.card && !s.batch && s.view !== 'room' && /^Farrowing/.test(s.bar) && s.chip === 'Farrowing', 'Edit layout and Done: the batch is shut, one is at the section still');
  await V.room('g1'); await U.press('Select', 1500); const p = await V.penPt('E2'); await U.hover(p, 900); const tip = await U.peek(() => { const e = window.__l3.tipEl; return e && e.style.display !== 'none' ? e.innerText.replace(/\s+/g, ' ') : ''; }); await U.shot('6_boar'); U.ok(/E2 · B50\d/.test(tip) && /Boar/.test(tip) && !/Sow|P\d/.test(tip.replace(/B50\d/, '')), 'the box says Boar: ' + tip);
});
