// x3: a room that is dragged or added and held in line with a neighbour: one thin line along the two walls that line up. It goes when it is no longer held, and when it is let go.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('fx3', async (U) => {
  const H = require('../rooms_hand.cjs')(U); await U.farm(); await U.edit();
  // the lines on the map, as they are seen: their ends on the screen
  const lines = () => U.peek(() => [...document.querySelectorAll('[data-inline] path')].filter((p) => p.getAttribute('stroke') === '#121815' && p.getBoundingClientRect().width + p.getBoundingClientRect().height > 20).map((p) => p.getAttribute('d')));
  const R4 = await H.box('Farrowing Room 4'), R3 = await H.box('Farrowing Room 3'), N1 = await H.box('Nursery 1'), t = (await U.tags('room')).find((q) => /Room 4$/.test(q.text)), mx = (R4.x0 + R4.x1) / 2, mz = (R4.z0 + R4.z1) / 2, a = await H.scr(mx, mz), at = async (dx, dz) => { const b = await H.scr(mx + dx, mz + dz); return { x: t.x + b.x - a.x, y: t.y + b.y - a.y }; };
  U.ok(!(await lines()).length, 'nothing is held: no line');
  let p = t; await U.page.mouse.move(p.x, p.y); await U.wait(200); await U.page.mouse.down(); await U.wait(350);
  const to = async (dx, dz, ms) => { p = await at(dx, dz); await U.page.mouse.move(p.x, p.y, { steps: 8 }); await U.wait(ms || 500); };
  await to(3, 0.2); let l = await lines(), f = await H.box('Farrowing Room 4'); await U.shot('row'); U.ok(l.length === 1 && Math.min(Math.abs(f.z1 - R3.z1), Math.abs(f.z1 - N1.z1)) < 0.03, 'moved along its row it is held in line with the room beside it, and one line says so: ' + l.length + ' line');
  await to(3, 5.4); l = await lines(); f = await H.box('Farrowing Room 4'); await U.shot('off'); U.ok(Math.min(Math.abs(f.z1 - R3.z1), Math.abs(f.z1 - N1.z1)) > 2 && !l.length, 'pulled 5 m forward it is not held: no line (' + l.length + ')');
  await to(3, 0.3); l = await lines(); U.ok(l.length === 1, 'back in line: the line is there again'); await U.page.mouse.up(); await U.wait(1200); l = await lines(); await U.shot('dropped'); U.ok(!l.length, 'let go: the line is gone'); await U.key('Meta+z', 1000);
  // a new room beside Quarantine 1, a little off its line: held in line, and further off not
  await U.tag('Isolation Zone', 'zone', 2000); const Q = await H.box('Quarantine 1'), w = Q.x1 - Q.x0, zq = (Q.z0 + Q.z1) / 2; await U.press('Add room', 1300); let q = await H.scr(Q.x1 + 2.4 + w / 2, zq + 0.3); await U.hover({ x: q.x - 40, y: q.y - 60 }, 200); await U.hover(q, 600); const g = await H.ghost(); l = await lines(); await U.shot('ghost'); U.ok(g && Math.abs(g.z1 - Q.z1) < 0.03 && l.length >= 1, 'a new room held in line with Quarantine 1 shows it as well: ' + l.length + ' (' + (g && g.t) + ')');
  q = await H.scr(Q.x1 + 2.4 + w / 2, zq + 4.4); await U.hover(q, 600); l = await lines(); await U.shot('ghost_off'); U.ok(!l.length, 'off the line: none'); await U.key('Escape', 600); U.ok(!(await lines()).length, 'Esc: none');
});
