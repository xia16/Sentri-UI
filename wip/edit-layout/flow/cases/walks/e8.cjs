// round 32: an empty room on the farm: it is dragged to another place, and it is pointed at while another room is to be made like one. Both stopped the page
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('e8', async (U) => { await U.farm(); await U.edit(); await U.press('Add room', 1000);
  const mid = (n) => U.peek((n) => { const f = window.__flow, s = n ? f.fp(f.M().rooms.find((q) => q.name === n)) : f.flSug, q = f.pathScr((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2); return { x: q.x, y: q.y }; }, n || ''), at = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === n); return [r.at.x, r.at.z]; }, n);
  const s = await mid(); await U.at(s.x, s.y, 1600); const name = await U.peek(() => window.__flow.flRoom().name); await U.key('Escape', 700); await U.key('Escape', 1500); await U.key('Escape', 1500);
  const a = await at(name), p = await mid(name); await U.drag({ x: p.x, y: p.y + 14 }, { x: p.x + 12, y: p.y - 26 }); await U.wait(900); const b = await at(name); U.say([name, a, b]); U.ok(a.join() !== b.join(), 'the empty room was moved on the farm'); await U.shot('moved');
  U.ok(await U.peek((n) => { const f = window.__flow; return f.ui().view === 'farm' && f.flBare(f.M().rooms.find((q) => q.name === n)) && !f.flBare(f.M().rooms.find((q) => q.name === 'Nursery 1')); }, name), 'the farm knows an empty room from one with pens');
  await U.tag('Nursery 1', 'room', 1500); await U.tap('[data-fl="rsz:open"]', 800); await U.press('Make this like another room', 1500); const e = await mid(name); await U.page.mouse.move(e.x - 5, e.y, { steps: 4 }); await U.page.mouse.move(e.x, e.y, { steps: 4 }); await U.wait(500); await U.shot('pointed');
  U.ok(!(await U.peek(() => window.__flow.twPick && window.__flow.twPick.over)), 'an empty room cannot be what another is made like'); await U.key('Escape', 700); U.ok(!U.errs.length, 'and the page did not stop');
});
