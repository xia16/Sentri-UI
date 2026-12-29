// D14 and D15: the box of a health tag promises nothing it does not do; Select ends when Done is pressed in another place, what was picked for a device is picked again in the same one (round 43), and the chat says where one is.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD15', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), st = () => U.peek(() => { const f = window.__l3, O = f.ovS(), u = f.ui(); return { plan: !!u.plan, on: !!(O.selecting || O.picking || O.showing), psel: (u.psel || []).length, vm: u.vm }; });
  await U.farm(); await V.room('sick'); await V.pen('A1'); const t = await V.tips(); U.say(t); U.ok(t.length && !t.some((x) => /Click to/.test(x)), 'the box of the tag ends with its facts'); await U.shot('0_tag'); await V.back('sick'); await V.up();
  await V.room('fr2'); await U.press('Select', 1300); await V.pen('B3', 900); let s = await st(); U.ok(s.on && s.psel === 1, 'one pen is picked');
  await U.press('Edit layout', 2600); s = await st(); await U.shot('1_edit'); U.ok(s.vm === 'edit' && !s.plan && !s.on, 'Edit layout opens in 3D as Farm view was'); await U.press('Back', 1500); await U.press('Done', 2600); s = await st(); const b = await see('done'); await U.shot('2_done'); U.ok(!s.on && !/Pick pens/.test(await V.bar()), 'Select is off after Done');
  const name = b.bar.replace(/ (Batches|Pigs|Devices).*$/, ''); U.ok(!!b.chip && b.bar.indexOf(b.chip) === 0, 'the bar and the chat say the same place: ' + name + ' | ' + b.chip);
  await V.room('fr2'); await U.press('Devices', 1000); const id = await U.peek(() => { const e = [...document.querySelectorAll('[data-zone="panel"] [data-a^="dv:"]')].find((q) => /lamp/i.test(q.innerText)); return e && e.getAttribute('data-a'); }); await U.tap('[data-a="' + id + '"]', 900); await U.press('Pick pens', 1300); await V.pen('B3', 900); s = await st(); U.ok(s.on, 'pens are picked for the lamps');
  await U.press('Edit layout', 2600); await U.press('Done', 2600); s = await st(); await U.shot('3_lamps'); U.ok(s.on && s.psel + (await U.peek(() => (window.__l3.ovS().picked || []).length)) >= 1, 'the pens picked for the lamps are picked again: nothing was changed in between'); await U.key('Escape', 900); s = await st(); U.ok(!s.on && !s.plan, 'and Esc ends it, in 3D as before');
});
