// The last room of a section is dragged into the section beside it: the empty ground steps aside, one Undo puts all back (round 44)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wbare', async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit();
  const under = (s) => s.secs.concat(s.zones).filter((q) => q.b && !q.rooms.length).reduce((o, q) => o.concat(s.rooms.filter((r) => r.b[0] < q.b[2] - 0.05 && r.b[2] > q.b[0] + 0.05 && r.b[1] < q.b[3] - 0.05 && r.b[3] > q.b[1] + 0.05).map((r) => q.n + ' under ' + r.n)), []);
  await U.tag('Isolation Zone', 'zone', 2200); await U.press('Add section', 1200); await U.at(1150, 500, 2500); await U.key('Escape', 1200); await H.farm(); await U.press('Plan', 2000);
  for (const m of [10, 14]) {
    const s0 = await H.st(), t = (await U.tags('room')).find((x) => x.text === 'Quarantine 1'), a = await H.pt(0, 0), b = await H.pt(m, 0);
    await U.drag({ x: t.x, y: t.y }, { x: t.x + b.x - a.x, y: t.y }, { ms: 2500, steps: 24, hold: 200 }); const s1 = await H.st(); await U.shot('d' + m);
    U.ok(H.by(s1, 'Quarantine 1').sec === 'Section 5' && !under(s1).length, m + ' m: in Section 5, and no empty ground under it: ' + under(s1) + ' | ' + (s1.toast || s1.msg)); U.ok(!s1.zover.length, 'no zone over another'); await H.undo(s0, s1); await U.press('Undo', 1500); await U.press('Fit to the screen', 1500);
  }
  // the only room is deleted, and one is set beside a room of another section
  await U.press('3D', 1800); await U.tag('Quarantine 1', 'room', 2500); await U.tap('[aria-label*="details" i]', 1200); await U.press('Delete room', 2500); const s2 = await H.st(); await H.farm(); await U.shot('gone'); U.ok(!H.by(s2, 'Quarantine 1').n && !under(s2).length, 'deleted: no empty ground under a room ' + under(s2));
});
