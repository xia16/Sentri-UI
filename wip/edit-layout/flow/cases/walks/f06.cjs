// f06: a new section or zone takes in every room it touches that is in none yet, whole, and says so before the click; it does not lie over another one.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f06', async (U) => {
  const H = require('../rooms_hand.cjs')(U); await U.farm(); await U.edit();
  const see = (n) => U.peek((n) => { const f = window.__flow, M = f.M(), r = M.rooms.find((q) => q.name === n), s = M.sections[M.sections.length - 1], z = M.zones[M.zones.length - 1]; return { sec: r && r.section, zone: r && f.zoneOfRoom(r), f: r && f.fp(r), secs: M.sections.length, zones: M.zones.length, s: s && [s.id, f.rectOf('sec', s.id)], z: z && [z.id, f.rectOf('zone', z.id)] }; }, n);
  const whole = (f, b, m) => b && f.x0 - b.x0 > m - 0.05 && b.x1 - f.x1 > m - 0.05 && f.z0 - b.z0 > m - 0.05 && b.z1 - f.z1 > m - 0.05;
  const tag = async () => { const t = (await U.tags('ghost'))[0]; return t ? t.text : ''; }, over = (kind) => U.peek((kind) => { const f = window.__flow, M = f.M(), L = (kind === 'sec' ? M.sections : M.zones).map((s) => [s.name, f.rectOf(kind, s.id)]), n = L[L.length - 1]; return L.slice(0, -1).filter((q) => q[1].x0 < n[1].x1 - 0.05 && q[1].x1 > n[1].x0 + 0.05 && q[1].z0 < n[1].z1 - 0.05 && q[1].z1 > n[1].z0 + 0.05).map((q) => q[0]).join(', '); }, kind);
  await U.tag('Isolation Zone', 'zone', 2000); const A = await H.box('Quarantine 1');
  await U.press('Add room', 1200); await H.click(await H.scr(A.x1 + 14, (A.z0 + A.z1) / 2), 1900); await U.shot('room'); const nm = (await U.state()).room; U.say(nm && nm.name); await H.up('Add section'); const s0 = await see('Room 5'), f = s0.f;
  // a click three metres beside the new room
  await U.press('Add section', 900); let p = await H.scr(f.x1 + 3, (f.z0 + f.z1) / 2); await U.hover(p, 600); let t = await tag(); await U.shot('click_before'); U.ok(/1 room/.test(t), 'before the click it says that a room comes in: ' + t);
  await H.click(p, 1900); let s = await see('Room 5'); await U.shot('click'); U.ok(s.sec === s.s[0] && s.secs === s0.secs + 1, 'the room is in the new section'); U.ok(whole(s.f, s.s[1], 2), 'its border runs round the whole room, 2 m off'); U.ok(await U.peek(() => /New section\s+1 room/.test(document.body.innerText)), 'its card counts it');
  await H.up('Add section'); await U.key('Meta+z', 1200); if (!(await U.buttons()).includes('Add section')) await H.up('Add section'); s = await see('Room 5'); U.ok(!s.sec && s.secs === s0.secs, 'one Undo takes the section away and leaves the room');
  // a box over less than half of it
  await U.press('Add section', 900); await U.drag(await H.scr(f.x0 + (f.x1 - f.x0) * 0.65, f.z0 + 4), await H.scr(f.x1 + 12, f.z1 + 2), { mid: 'box_before', ms: 1900 }); s = await see('Room 5'); await U.shot('box'); U.ok(s.sec === s.s[0] && whole(s.f, s.s[1], 2), 'a box over a third of the room takes it in, whole');
  await H.up('Add section'); await U.key('Meta+z', 1200); if (!(await U.buttons()).includes('Add section')) await H.up('Add section');
  // over the section that is there: beside it, or it says why not
  await U.press('Add section', 900); p = await H.scr((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2); await U.hover(p, 600); t = await tag(); await U.shot('taken'); U.ok(/Quarantine is in the way/.test(t), 'on the ground of another section it says so: ' + t); await H.click(p, 900); U.ok((await see('Room 5')).secs === s0.secs, 'and a click there puts nothing down');
  p = await H.scr(A.x0 - 5, (A.z0 + A.z1) / 2); await U.hover(p, 600); await U.shot('beside'); await H.click(p, 1900); s = await see('Room 5'); U.ok(s.secs === s0.secs + 1 && !(await over('sec')), 'a click close beside it puts the new one next to it, not over it ' + (await over('sec')));
  await H.up('Add section'); await U.key('Meta+z', 1200);
  // the same for a zone, on the whole farm
  await H.up('Add zone'); await U.press('Plan', 1500); await U.press('Add room', 1200); const N = await U.peek(() => { const f = window.__flow, M = f.M(); return M.zones.map((z) => [z.name, f.rectOf('zone', z.id)]); }); U.say(N);
  const g = N[0][1], Q = [30, -84]; await U.drag(await H.scr(Q[0], Q[1]), await H.scr(Q[0] + 9, Q[1] + 14), { ms: 1900 }); await H.up('Add zone'); const r = await U.peek(() => { const l = window.__flow.M().rooms; return l[l.length - 1].name; }), z0 = await see(r); await U.shot('zone_room'); U.ok(!z0.zone, r + ' stands in no zone');
await U.press('Add zone', 900); p = await H.scr(z0.f.x0 - 3, z0.f.z0 + 2); await U.hover(p, 600); t = await tag(); await U.shot('zone_before'); U.ok(/1 room/.test(t), 'a zone: ' + t); await H.click(p, 1900); s = await see(r); await U.shot('zone'); U.ok(s.zone === s.z[0] && whole(s.f, s.z[1], 3), 'the new zone holds the room whole, 3 m off its walls');
  await H.up('Add zone'); await U.key('Meta+z', 1200); await H.up('Add zone');
  await U.press('Add zone', 900); await U.drag(await H.scr(z0.f.x0 - 14, z0.f.z0 + 5), await H.scr(z0.f.x0 + 4, z0.f.z1 + 5), { mid: 'zbox_before', ms: 1900 }); s = await see(r); await U.shot('zbox'); U.ok(s.zone === s.z[0] && whole(s.f, s.z[1], 3), 'a box over a part of the room: the zone holds it whole');
  await H.up('Add zone'); await U.key('Meta+z', 1200); await H.up('Add zone');
  // laid across a zone that is there
  await U.press('Add zone', 900); p = await H.scr((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2); await U.hover({ x: p.x - 90, y: p.y }, 200); await U.hover(p, 600); t = await tag(); await U.shot('zone_taken'); U.ok(new RegExp(N[0][0] + ' is in the way').test(t), 'on another zone it says so: ' + t); await H.click(p, 900); U.ok((await see(r)).zones === z0.zones, 'and nothing is put down');
  await U.drag(await H.scr(g.x1 - 30, g.z0 - 24), await H.scr(g.x1 - 4, g.z0 + 12), { mid: 'zone_cut', ms: 1900 }); s = await see(r); await U.shot('zone_cut_after'); U.ok(s.zones === z0.zones + 1 && !(await over('zone')), 'a box drawn into it stops at its edge ' + (await over('zone')));
});
