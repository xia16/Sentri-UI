// C34: 'Edit pen' of one pen, left without a change by the arrow, Done or Esc: that one pen is still picked. The same after the whole group was edited: the group is
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K9 || '../../tools/lanes39_lib.cjs');
walk('uC34', async (U) => { await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room');
 const one = () => U.peek(() => window.__flow.flOne());
 for (const how of ['ed:leave', 'ed:save', 'esc']) {
  U.ok(await K.one(U, 'B7'), 'B7 is picked'); const b = await U.locBox(U.A.getByRole('button', { name: 'Edit only pen B7' }).first()); await U.at(b.x + b.width / 2, b.y + b.height / 2, 2300);
  if (how === 'esc') await U.key('Escape', 1600); else await U.tap('[data-fl="' + how + '"]', 1800); await U.shot(how.replace(':', '_')); const t = await U.panel(); U.ok(await one() === 6 && /Only pen B7/.test(t) && /Delete pen/.test(t), how + ': B7 is still the one: ' + (await one()) + ' ' + t.slice(0, 90));
 }
 await U.key('Escape', 700); const g = async () => (await K.see(U)).sel; await K.held(U, await K.pen(U, 'A5'), 150, 1000); await U.press('Edit pen', 2300).catch(() => 0); const s = await g(); if (await U.has('[data-fl="ed:leave"]')) { await U.tap('[data-fl="ed:leave"]', 1700); U.ok(await one() == null && (await g()).lane === 0, 'a group: the group is still picked ' + JSON.stringify(await g())); } else U.say('no editor', s);
});
