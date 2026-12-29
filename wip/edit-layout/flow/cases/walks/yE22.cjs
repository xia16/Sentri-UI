// E22, E23: a double click on any Delete is one click: lane, pens, one pen, space, door, device, walkway, corner, room, section, zone, path. The second press must not land on what came up under the pointer
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE22', async (U) => {
  await U.farm(); await U.edit();
  const G = 'Gestation 1', m = U.page.mouse, W = (ms) => U.page.waitForTimeout(ms);
  const st = () => U.peek(() => { const f = window.__flow || window.__l3, u = f.ui(), M = f.M(), r = M.rooms.find((x) => x.id === u.roomId); return { room: r && u.view === 'room' ? r.name : '', zone: u.zoneId || '', sec: u.secId || '', n: f.hist.past.length, last: (f.hist.past[f.hist.past.length - 1] || {}).label, lanes: r ? f.flRows(f.flGeom()).map((l) => l.name + ':' + l.runs.map((q) => q.n + (q.space ? 's' : '')).join('+')).join(' ') : '', pk: f.FL && f.FL.pk && f.FL.pk.k, sel: !!(f.FL && f.FL.sel), rooms: M.rooms.length }; });
  // a button by the words on it, pressed twice with a hand that stays still
  const twice = async (re) => { let b = null; for (const x of await U.A.locator('button').all()) { if (re.test((await x.innerText().catch(() => '')).replace(/\s+/g, ' ')) && await x.isVisible()) { b = await U.locBox(x); break; } } if (!b) throw new Error('no button ' + re); const x = b.x + b.width / 2, y = b.y + b.height / 2; await m.move(x, y, { steps: 4 }); await W(200); await m.down(); await W(70); await m.up(); await W(120); await m.down({ clickCount: 2 }); await W(70); await m.up({ clickCount: 2 }); await U.wait(900); };
  const one = async (what, re, room) => { const a = await st(); await twice(re); const b = await st(); U.ok(b.n === a.n + 1, what + ': one step (' + b.last + ')' + (b.n === a.n + 1 ? '' : ' ' + (b.n - a.n))); if (room) U.ok(b.room === room, what + ': still in ' + room); return b; };
  const calm = async () => { for (let k = 0; k < 3; k++) { const q = await st(); if (!q.room) { await U.tag(G, 'room', 2500); return; } if (!q.pk && !q.sel) return; await U.key('Escape', 700); } };
  const undo = async () => { await U.tap('[data-fl="undo"]', 1100); await calm(); };
  await U.tag(G, 'room', 2500);
  await U.tag('B', 'lane', 1200); let b = await one('lane', /^Delete lane$/, G); U.ok(!b.sel, 'no card is open after it'); await U.shot('lane'); await undo();
  await U.tag('B', 'lane', 1200); b = await one('pens', /^Delete 50 pens$/, G); U.ok(/B:( |$)/.test(b.lanes), 'lane B is empty: ' + b.lanes); await U.shot('pens'); await undo();
  const dev = (await U.tags('device'))[3]; await U.at(dev.x, dev.y, 1300); b = await one('device', /^Delete device$/, G); U.ok(!b.pk, 'no other card is open after it'); await undo();
  await U.press('Add door', 900); let p = await U.pt(0, 1500); await U.at(p.x, p.y, 1200); b = await one('door', /^Delete door$/, G); U.ok(!b.pk, 'no other card is open after it'); await undo(); await undo();
  const g = await U.peek(() => { const g = window.__flow.flGeom(), L = g.lanes; return (L[1].x1 + L[2].x0) / 2; }); p = await U.pt(g, 900); await U.at(p.x, p.y, 1200); b = await one('walkway', /^Delete walkway$/, G); await U.shot('walkway'); await undo();
  await U.press('Add space', 1200); await U.tap('[data-fl="spot:0:left"]', 1500); await U.type('Wash'); await U.key('Enter', 900); b = await one('space', /^Delete$/, G); await U.shot('space'); await undo();
  const a = await st(); await U.tap('[data-fl="rsz:open"]', 900); b = await one('room', /^Delete room$/); U.ok(b.rooms === a.rooms - 1 && !b.room && b.zone === a.zone, 'one level up, no other room is open, nothing else is gone'); await U.shot('room');
}, {});
