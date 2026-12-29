// f16: a lane more than the room holds. The rooms next to it move over for it, whichever way: the button that makes the room wider, and a room that was put into the offered place and grows by itself.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f16', async (U) => {
  const H = require('../rooms_hand.cjs')(U), box = (U, n) => H.box(n), scr = (U, x, z) => H.scr(x, z), said = H.said, apart = H.apart; await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 2000);
  const A = await box(U, 'Quarantine 1');
  // a room drawn against the left wall of Quarantine 1: it has the size it was drawn
  await U.press('Add room', 1200); await U.drag(await scr(U, A.x0 - 0.2, A.z0 + 1), await scr(U, A.x0 - 9, A.z1 - 0.5), { ms: 1900 }); await U.key('Escape', 500);
  await U.press('Add the first lane of pens', 1300); await U.tap('[data-fl="pickt:group"]', 1400); await U.tap('[data-fl="duplane"]', 1300);
  let s = (await U.state()).room; U.ok(s.sized && s.outside > 0, 'the drawn room keeps its size, its second lane does not fit: ' + s.w + ' m, ' + s.outside + ' outside'); await U.shot('full');
  const r0 = await box(U, s.name); await U.tap('[data-fl="fitroom"]', 500); const m = await said(); await U.shot('wide');
  s = (await U.state()).room; const r1 = await box(U, s.name), A1 = await box(U, 'Quarantine 1');
  U.ok(s.outside === 0, 'after the button every pen is inside: ' + s.outside + ' outside, ' + s.w + ' cm wide'); U.ok(!(await apart()), 'no room stands on another: ' + (await apart()));
  U.say('said', m, 'room', [r0.x0, r0.x1], '->', [r1.x0, r1.x1], 'Quarantine 1', [A.x0, A.x1], '->', [A1.x0, A1.x1]);
  U.ok(A1.x0 - A.x0 < 0.05 || /Quarantine 1 moved over/.test(m), 'when Quarantine 1 moves it says so: ' + m);
  await U.tap('[data-fl="undo"]', 1200); const r2 = await box(U, s.name), A2 = await box(U, 'Quarantine 1'); U.ok(Math.abs(r2.x0 - r0.x0) + Math.abs(r2.x1 - r0.x1) + Math.abs(A2.x0 - A.x0) < 0.05 && (await U.state()).room.outside > 0, 'one Undo puts the walls and the neighbour back'); await U.tap('[data-fl="fitroom"]', 900);
  // a room in a row, its width typed: the ones beside it move over, and it says which
  await H.up('Add zone'); await U.wait(1200);
  await U.tag('Room 2', 'room', 1800); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl-in="rmw"]', 300); await U.key('Meta+a', 100); await U.type('9.6'); await U.key('Enter', 1200);
  await U.key('Escape', 700); await U.tag('B', 'lane', 900); for (let i = 0; i < 3 && !(await U.has('[data-fl="fitroom"]')); i++) await U.tap('[data-fl="duplane"]', 1300);
  const n0 = (await U.state()).room; U.ok(n0.outside > 0, n0.name + ' ' + n0.w + ' cm wide, ' + n0.outside + ' pens outside'); await U.shot('row_full');
  const F3 = await box(U, 'Farrowing Room 3'), F1 = await box(U, 'Farrowing Room 1'); await U.tap('[data-fl="fitroom"]', 500); const m2 = await said(); await U.shot('row_wide'); s = (await U.state()).room;
  U.say('said', m2, 'Room 1', F1.x0, (await box(U, 'Farrowing Room 1')).x0, 'Room 3', F3.x0, (await box(U, 'Farrowing Room 3')).x0);
  U.ok(s.outside === 0 && !(await apart()), 'in the row: all pens inside (' + s.outside + ' outside), no room on another ' + (await apart())); U.ok(/moved over to make room/.test(m2), 'it says who moved: ' + m2);
  await U.tap('[data-fl="undo"]', 1200); U.ok(Math.abs((await box(U, 'Farrowing Room 3')).x0 - F3.x0) < 0.02 && Math.abs((await box(U, 'Farrowing Room 1')).x0 - F1.x0) < 0.02, 'one Undo puts the row back');
});
