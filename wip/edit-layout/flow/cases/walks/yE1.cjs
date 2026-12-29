// yE1: the dot of a zone pulled over a room of no zone takes the room in, also when the zone is empty, and one Undo takes all of it back. PART: plan, 3d (the empty Zone 3), big (Production Zone 1), half (Add room put down with less than half of it on an empty zone)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { for (const part of process.env.PART ? [process.env.PART] : ['plan']) await walk('yE1_' + part, async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); if (part !== '3d') await U.press('Plan', 1500); await U.press('Zoom out', 900);
  if (part === 'half') {
    await U.press('Add zone', 900); await H.click(await H.pt(65, -76), 1800); await U.key('Enter', 600); await H.farm(); const z = (await H.st()).zones[2].b;
    await U.press('Add room', 900); await H.click(await H.pt(z[0] - 2, -76), 1800); await U.key('Enter', 500); await H.farm(); const s = await H.clear('put down'); await U.shot('down'); U.ok(H.by(s, 'Room 5').zone === 'Zone 3', 'Room 5 is in Zone 3: ' + JSON.stringify(H.by(s, 'Room 5'))); return;
  }
  await U.press('Add room', 900); await H.click(await H.pt(20, -76), 1800); await U.key('Enter', 500); await H.farm(); let n = 'Zone 3', a, b;
  if (part === 'big') {
    n = 'Production Zone 1'; await U.tag(n, 'zone', 1500); await U.press('Zone details: name, rooms, delete', 1200); const q = H.by(await H.st(), n, 'zones').b, d = await U.peek(() => { const r = document.querySelector('[data-py="2"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), p = await H.pt(20, q[1]), p2 = await H.pt(20, -70); a = d; b = { x: d.x, y: d.y + p2.y - p.y };
  } else { await U.press('Add zone', 900); await H.click(await H.pt(65, -76), 1800); await U.key('Enter', 600); const q = H.by(await H.st(), n, 'zones').b; a = await H.pt(q[0], (q[1] + q[3]) / 2); b = await H.pt(20, (q[1] + q[3]) / 2); }
  const s0 = await H.st(); await U.shot('before'); await U.drag(a, b, { hold: 200, rest: 500, ms: 1800, steps: 24, mid: 'held' }); const s1 = await H.clear('pulled'); await U.shot('after');
  U.ok(H.by(s1, 'Room 5').zone === n, 'Room 5 is in ' + n + ': ' + H.by(s1, 'Room 5').zone); U.ok(/^Room 5 is now in /.test(s1.toast), 'it is said: ' + s1.toast); U.ok(H.all(s0) !== H.all(s1), 'the ground is larger');
  await H.undo(s0, s1); await U.shot('redone');
}); })();
