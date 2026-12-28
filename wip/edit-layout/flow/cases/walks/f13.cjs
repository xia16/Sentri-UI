// point 13: the picked group of a lane has a ring for how deep its pens are, a ring at the end of a pen for how wide, and a + past the end for how many; with one pen all three, never on each other
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require('../../tools/lanes_lib.cjs');
walk('f13', async (U) => { const far = K.apart, has = (g, k) => g.find((q) => q.k === k), run = (s, l, k) => (l < s.lanes.length ? s.lanes[l] : s.rows[l - s.lanes.length]).runs[k || 0];
  await U.farm(); await U.edit();
  // one pen of each kind: all three handles, clear of each other
  await K.firstLane(U, 'Group pen'); for (let i = 0; i < 9; i++) if ((await K.st(U)).lanes[0].runs[0][0] > 1) await U.tap('[data-fl="nminus:0"]', 500); await U.wait(900);
  let g = await K.grips(U), s0 = await K.st(U); U.say(K.brief(s0), g.map((q) => q.k + ' ' + Math.round(q.x) + ',' + Math.round(q.y)).join(' ')); await U.shot('one'); U.ok(['wide', 'deep', 'pens'].every((k) => has(g, k)) && far(g) >= 44, 'one group pen: three handles, ' + (g.length ? far(g) : 0) + ' px apart'); U.ok(/^Drag a ring to change the size, the \+ for more pens$/.test(await K.line(U)), 'the direction says so: ' + await K.line(U));
  let t = await K.pull(U, 'wide', 'along', 0, 1), s = await K.st(U); U.say(t, K.brief(s)); U.ok(Math.abs(run(s, 0)[1] - run(s0, 0)[1] - 100) <= 20 && run(s, 0)[0] === 1 && run(s, 0)[2] === run(s0, 0)[2] && t === run(s, 0)[1] / 100 + ' m', 'the ring at the end makes the pen wider, the tag says ' + t); let was = s;
  t = await K.pull(U, 'deep', 'across', 0, 0.8, 1); s = await K.st(U); U.say(t, K.brief(s)); U.ok(Math.abs(run(s, 0)[2] - run(was, 0)[2]) >= 50 && run(s, 0)[1] === run(was, 0)[1] && t === run(s, 0)[2] / 100 + ' m', 'the ring at the side changes how deep it is, the tag says ' + t); was = s;
  t = await K.pull(U, 'pens', 'along', 0, 2 * run(was, 0)[1] / 100); s = await K.st(U); U.say(t, K.brief(s)); U.ok(run(s, 0)[0] === 3 && t === '3 pens' && run(s, 0)[1] === run(was, 0)[1], 'the + pulled out two pens further makes 3 pens, the tag says ' + t); await U.shot('three');
  t = await K.pull(U, 'pens', 'along', 0, run(s, 0)[1] / 100, -1); s = await K.st(U); U.ok(run(s, 0)[0] === 2, 'pushed back one pen it makes 2: ' + run(s, 0)[0]);
  { const q = has(await K.grips(U), 'pens'); if (q) await U.at(q.x, q.y, 900); s = await K.st(U); U.ok(run(s, 0)[0] === 3, 'a click on the + adds one: ' + run(s, 0)[0]); }
  for (let i = 0; i < 5; i++) await U.key('Meta+z', 500); s = await K.st(U); U.say(K.brief(s)); U.ok(JSON.stringify(s.lanes) === JSON.stringify(s0.lanes) && s.W === s0.W && s.L === s0.L, 'five undos bring back the pen it began with');
  // a room with a set size: the row ends at its wall
  await U.key('Escape', 600); await U.exact('[data-fl-in="rmw"]').catch(() => 0); if (!(await U.has('[data-fl-in="rmw"]'))) await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl-in="rmw"]', 200); await U.key('Meta+a', 100); await U.type('9.4'); await U.key('Enter', 900); await U.key('Escape', 600); await U.tag('A', 'lane', 1100); s0 = await K.st(U); U.ok(s0.sized, 'its size is typed');
  t = await K.pull(U, 'wide', 'along', 0, 40); s = await K.st(U); U.say(t, K.brief(s)); U.ok(!s.out && s.L === s0.L && run(s, 0)[1] > run(s0, 0)[1] + 200, 'in a room with a set size the pen ends at its wall: ' + run(s, 0)[1]); await U.key('Meta+z', 700);
});
