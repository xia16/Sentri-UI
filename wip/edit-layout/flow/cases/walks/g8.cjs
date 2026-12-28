// 8: a zone that grows with a room of it moves the zone next to it over, and says so
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g8', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), over = (a, b) => !(a.x1 <= b.x0 + 0.01 || b.x1 <= a.x0 + 0.01 || a.z1 <= b.z0 + 0.01 || b.z1 <= a.z0 + 0.01), see = async (n) => { const a = await H.rect('zone', 'Production Zone 1'), b = await H.rect('zone', 'Zone 3'), r = await H.box('Room 5'); U.say(n, a, b, r); return { ok: !over(a, b), whole: b.x0 <= r.x0 && b.x1 >= r.x1, r: r }; };
  await U.farm(); await U.edit(); await U.press('Plan', 1300); const n2 = await H.box('Nursery 2');
  await U.press('Add room', 900); const p = await H.scr(n2.x1 + 12 + 4.75, -20); await U.hover({ x: p.x - 20, y: p.y }, 200); await U.hover(p, 500); await H.click(p, 2000); await H.home(); const r0 = await H.box('Room 5'); U.say(r0);
  await U.press('Add zone', 900); const q = await H.scr((r0.x0 + r0.x1) / 2, -20); await U.hover({ x: q.x - 20, y: q.y }, 200); await U.hover(q, 500); await H.click(q, 1600); await H.home(); let s = await see('before'); U.ok(s.ok, 'the two zones lie apart at first');
  await U.tag('Nursery 2', 'room', 1800); const t = (await U.tags('lane')).find((x) => x.text === 'B'); await H.click(t, 1200); let said = '';
  for (let k = 0; k < 3; k++) { await U.press('Duplicate lane', 1600); const m = (await U.state()).msg; U.say(m); if (/moved over/.test(m)) said = m; s = await see('lane ' + (k + 1)); U.ok(s.ok, 'one more lane, ' + (k + 1) + ': the grounds do not lie over each other'); } await U.shot('room');
  U.ok(/Zone 3 moved over to make room/.test(said), 'it says so: ' + said); await H.home(); await U.wait(500); await U.shot('farm'); U.ok(s.whole && s.r.x0 > r0.x0 + 1, 'Zone 3 went with its room: ' + s.r.x0);
  for (let k = 0; k < 3; k++) await U.key('ControlOrMeta+z', 1300); s = await see('undone'); U.ok(s.ok && Math.abs(s.r.x0 - r0.x0) < 0.05, 'Undo: it stands where it stood');
  // the wall of the room pulled by hand: Zone 3 goes along and comes back with it, before it is let go
  await H.home(); await U.tag('Nursery 2', 'room', 1600); await U.peek(() => window.__flow.flPick({ k: 'room' })); await U.wait(800);
  const w = await U.peek(() => { const e = document.querySelector('[data-pull="wall:x1"]'); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }); if (!U.ok(w, 'a ring on the right wall')) return;
  const fb = await (await U.A.frameElement()).boundingBox(), fk = fb.width / (await U.peek(() => innerWidth)), p0 = { x: fb.x + w.x * fk, y: fb.y + w.y * fk }, m1 = await H.scr(n2.x1 + 1, -20), m0 = await H.scr(n2.x1, -20), px = m1.x - m0.x, to = async (m) => { await U.page.mouse.move(p0.x + px * m, p0.y, { steps: 8 }); await U.wait(500); };
  await U.page.mouse.move(p0.x, p0.y); await U.page.mouse.down(); await to(8); s = await see('wall 8 m out'); await U.shot('wall_held'); U.ok(s.ok && s.whole && s.r.x0 > r0.x0 + 4, 'the wall pulled out: Zone 3 moves over with it: ' + s.r.x0); await to(1); s = await see('back to 1 m'); U.ok(s.ok && Math.abs(s.r.x0 - r0.x0) < 0.05, 'and comes back with it: ' + s.r.x0);
  await to(6); await U.page.mouse.up(); U.drags++; await U.wait(1200); s = await see('let go at 6 m'); U.say((await U.state()).msg); await U.shot('wall_up'); U.ok(s.ok && s.whole && s.r.x0 > r0.x0 + 2, 'let go: the grounds do not lie over each other'); await U.key('ControlOrMeta+z', 1300); s = await see('undone'); U.ok(s.ok && Math.abs(s.r.x0 - r0.x0) < 0.05, 'one Undo puts all of it back');
  await H.home(); await U.press('3D', 1300); await U.shot('undone');
});
