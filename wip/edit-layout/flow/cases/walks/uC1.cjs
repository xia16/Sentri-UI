// C1: a zone (or section) without rooms that is dragged onto a room lands beside it, as one with rooms does. PART: zone, sec
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const PART = process.env.PART || 'zone';
walk('uC1_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500); let name, room, k = PART === 'zone' ? 'zones' : 'secs';
  for (let i = 0; i < 2; i++) await U.press('Zoom out', 600);
  if (PART === 'zone') { await U.press('Add room', 1000); await H.click(await H.pt(20, 34), 2800); await H.farm(); await U.press('Zoom out', 600); room = 'Room 5'; await U.press('Add zone', 1000); await H.click(await H.pt(80, 34), 1800); await U.key('Enter', 900); }
  else { await U.tag('Production Zone 1', 'zone', 1800); room = 'Nursery 2'; await U.press('Add section', 1000); await H.click(await H.pt(126, -53), 1800); await U.key('Enter', 900); }
  for (let i = 0; i < 4 && (await H.st()).at.slice(0, PART === 'zone' ? 2 : 3).filter(Boolean).length > (PART === 'zone' ? 1 : 2); i++) await U.key('Escape', 1100);
  const s0 = await H.st(); name = s0[k][s0[k].length - 1].n; U.say(name, H.by(s0, name, k), room, H.by(s0, room)); const b = H.by(s0, name, k).b, r = H.by(s0, room).b; const t = (await U.tags(PART === 'zone' ? 'zone' : 'sec')).find((x) => x.text.trim() === name); U.say(t);
  const c = (q) => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], a0 = await H.pt(...c(b)), a1 = await H.pt(...c(r)); await U.drag(t, { x: t.x + a1.x - a0.x, y: t.y + a1.y - a0.y }, { ms: 1500, shot: '1held' }); await U.wait(1200); await U.shot('2dropped');
  const s1 = await H.clear(PART), n = H.by(s1, name, k).b, q = H.by(s1, room).b, hit = (a, d) => a[0] < d[2] - 0.05 && a[2] > d[0] + 0.05 && a[1] < d[3] - 0.05 && a[3] > d[1] + 0.05; U.ok(!hit(n, q), 'it does not lie on ' + room + ': ' + n + ' / ' + q); U.ok(JSON.stringify(n) !== JSON.stringify(b), 'it moved'); U.ok(/ landed [\d.]+ m from where you dropped it, to stay clear of /.test(s1.toast), 'it is said: ' + s1.toast); await H.undo(s0, s1);
});
