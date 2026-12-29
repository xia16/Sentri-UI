// yE2: a zone that was put down with Add zone and has a room in it is dragged: its ground and its room come down together, where the label says. PART: free (to free grass past Isolation Zone), room (onto a room of no zone), sec (with a section without rooms in it as well)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { for (const part of process.env.PART ? [process.env.PART] : ['free']) await walk('yE2_' + part, async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); if (part !== '3d') await U.press('Plan', 1500); await U.press('Zoom out', 900);
  const on = part === 'room' || part === '3d'; if (on) { await U.press('Add room', 900); await H.click(await H.pt(20, -76), 1800); await U.key('Enter', 500); await H.farm(); }
  await U.press('Add zone', 900); await H.click(await H.pt(85, -76), 1800); await U.key('Enter', 600);
  if (part === 'sec') { await U.press('Add section', 900); const z = H.by(await H.st(), 'Zone 3', 'zones').b; await H.click(await H.pt(z[0] + 32, (z[1] + z[3]) / 2), 1800); await U.key('Enter', 500); await U.press('Back', 1500).catch(() => 0); await H.farm(); await U.tag('Zone 3', 'zone', 1500); await U.press('Add room', 900); await H.click(await H.pt(z[0] + 8, (z[1] + z[3]) / 2), 1800); } else await U.press('Add the first room', 2000);
  await U.key('Enter', 500); await H.farm(); await U.press('Zoom out', 900);
  const s0 = await H.st(), z = H.by(s0, 'Zone 3', 'zones'), rn = z.rooms[0], r0 = H.by(s0, rn).b, t = (await U.tags('zone')).find((q) => /Zone 3/.test(q.text)), a = await H.pt((z.b[0] + z.b[2]) / 2, (z.b[1] + z.b[3]) / 2), b = await H.pt(on ? 30 : 170, -76); U.ok(z.rooms.length === 1, 'Zone 3 has a room: ' + z.rooms); await U.shot('before');
  await U.page.mouse.move(t.x, t.y); await U.page.mouse.down(); await U.wait(250); for (let i = 1; i <= 24; i++) { await U.page.mouse.move(t.x + (b.x - a.x) * i / 24, t.y + (b.y - a.y) * i / 24); await U.wait(20); } await U.wait(600); await U.shot('held');
  const tx = (await U.tags()).filter((q) => q.kind === 'ghost').map((q) => q.text).join(); U.say('held:', tx); await U.page.mouse.up(); await U.wait(2000); const s1 = await H.clear('let go'); await U.shot('after');
  const z1 = H.by(s1, 'Zone 3', 'zones').b, r1 = H.by(s1, rn).b, d = (p, q) => [0, 1, 2, 3].map((i) => Math.round((q[i] - p[i]) * 10) / 10); U.say(d(z.b, z1), d(r0, r1));
  U.ok(z1[0] !== z.b[0], 'the zone has moved'); U.ok([0, 1, 2, 3].every((i) => Math.abs(d(z.b, z1)[i] - d(r0, r1)[i % 2]) < 0.15), 'its ground and its room by the same way');
  if (!on) U.ok(!/way|clear/.test(tx + s1.toast), 'nothing was in the way: ' + s1.toast); else { U.ok(/Room 5 is in the way/.test(tx), 'held: ' + tx); U.ok(/landed .* to stay clear of Room 5$/.test(s1.toast) && H.by(s1, 'Room 5').zone === '', 'one message, Room 5 stays free: ' + s1.toast); }
  if (part === 'sec') { const e0 = s0.secs.find((x) => x.zone === 'Zone 3'), e1 = s1.secs.find((x) => x.zone === 'Zone 3'); U.ok(Math.abs(e1.b[0] - e0.b[0] - (r1[0] - r0[0])) < 0.15, 'the section without rooms came along'); }
  await H.undo(s0, s1);
}); })();
