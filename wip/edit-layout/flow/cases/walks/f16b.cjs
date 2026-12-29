// f16b: a room clicked into the place that is offered has no set size: it grows with its lanes, and the room beside it moves over, until somebody sets its size.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f16b', async (U) => {
  const H = require('../rooms_hand.cjs')(U), box = (U, n) => H.box(n); await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 2000); const A = await box(U, 'Quarantine 1');
  await U.press('Add room', 1400); const p = await U.peek(() => { const s = window.__flow.flSug; return { x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, w: s.x1 - s.x0, l: s.z1 - s.z0 }; });
  await U.shot('offer'); await H.click(await H.scr(p.x, p.z), 1900);
  let s = (await U.state()).room; const f0 = await box(U, s.name); U.ok(!s.sized && Math.abs(f0.x1 - f0.x0 - p.w) < 0.05 && Math.abs(f0.z1 - f0.z0 - p.l) < 0.05, 'it is as large as was offered (' + [f0.x1 - f0.x0, f0.z1 - f0.z0].map((v) => v.toFixed(1)) + ' m) and has no set size');
  await U.key('Escape', 500); await U.press('Add the first lane of pens', 1300); await U.tap('[data-fl="pickt:group"]', 1400); s = (await U.state()).room; U.say('first lane', s.w, s.l, s.lanes); await U.shot('lane1');
  for (let i = 1; i <= 3; i++) { await U.tap('[data-fl="duplane"]', 1300); s = (await U.state()).room; const f = await box(U, s.name), q = await box(U, 'Quarantine 1'); U.say('lane', i + 1, 'room', s.w, s.l, [f.x0, f.x1], 'Quarantine 1', [q.x0, q.x1], s.lanes); U.ok(s.outside === 0 && !(await U.has('[data-fl="fitroom"]')), 'lane ' + (i + 1) + ' fits by itself, ' + s.w + ' cm wide'); U.ok(f.x1 <= q.x0 + 0.02 || f.x0 >= q.x1 - 0.02, 'Quarantine 1 does not stand in it'); }
  await U.shot('grown');
  // the free place at the other side of Quarantine 1: that one is in its way, and moves over
  await H.up('Add section'); await U.press('Add room', 1400); { const q = await box(U, 'Quarantine 1'), n = p.w; await H.click(await H.scr(q.x0 - n / 2, (q.z0 + q.z1) / 2), 1900); }
  let t = (await U.state()).room; await U.key('Escape', 500); const q0 = await box(U, 'Quarantine 1'), t0 = await box(U, t.name); U.ok(Math.abs(t0.x1 - q0.x0) < 0.05 && !t.sized, t.name + ' stands wall to wall on the left of it, no set size');
  await U.press('Add the first lane of pens', 1300); await U.tap('[data-fl="pickt:group"]', 1400); for (let i = 0; i < 2; i++) { await U.tap('[data-fl="duplane"]', 700); U.say('said', await H.said()); await U.wait(800); } t = (await U.state()).room; const q1 = await box(U, 'Quarantine 1'); U.say(await box(U, t.name), 'Quarantine 1', q0.x0, '->', q1.x0); U.ok(t.outside === 0 && !(await H.apart()), 'three lanes on the left: all inside, no room on another ' + (await H.apart())); await U.shot('left');
  await H.up('Add section'); await U.tag(s.name, 'room', 1800);
  // its size typed: from then on it stays
  await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl-in="rmw"]', 300); const w = (await U.state()).room.w; await U.key('Meta+a', 100); await U.type(String((w + 60) / 100)); await U.key('Enter', 1200); s = (await U.state()).room; U.ok(s.sized, 'a typed width is its set size: ' + s.w);
  await U.key('Escape', 600); await U.tag('A', 'lane', 900); await U.tap('[data-fl="duplane"]', 1300); s = (await U.state()).room; U.ok(s.outside > 0 && s.sized && (await U.has('[data-fl="fitroom"]')), 'and now a lane too many asks: ' + s.outside + ' outside'); await U.shot('asks');
});
