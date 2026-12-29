// round 34, dev point 03: the way to delete a zone, a section or a room can be found (the pencil says it) and the Delete key does it, with the message and the Undo of the red row
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('f03', async (U) => { const M = way(U);
  const pencil = () => U.peek(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /details:/.test(b.getAttribute('aria-label') || '')).map((b) => b.getAttribute('aria-label') + ' | ' + (b.title || '')).join(' ; '));
  const has = () => U.peek(() => { const m = (window.__l3 || window.__flow).M(); return { z: m.zones.map((z) => z.id), s: m.sections.map((s) => s.id), r: m.rooms.map((r) => r.id) }; });
  const said = (re) => U.peek((r) => new RegExp(r).test(document.body.innerText), re), open = async () => { const n = (await pencil()).split(' ; ')[0].split(' | ')[0]; if (!n) return false; await U.press(n, 900); return true; };
  await U.farm(); await U.edit(); const h0 = await has();
  // with no card open the key does nothing to them
  await U.key('Delete', 600); U.ok(JSON.stringify(await has()) === JSON.stringify(h0), 'at the farm the key does nothing');
  await U.tag('Isolation Zone', 'zone', 1500); await U.key('Delete', 600); U.ok(JSON.stringify(await has()) === JSON.stringify(h0), 'in a zone with no card open the key does nothing');
  let t = await pencil(); U.ok(/Zone details: name, rooms, delete/.test(t), 'the pencil of the zone says what is behind it: ' + t); await U.shot('zone_bar');
  if (await open()) { await U.shot('zone_card'); await U.key('Delete', 900); let h = await has(); U.ok(h.z.length === h0.z.length - 1, 'its card open: the Delete key removes the zone (' + h.z.length + ' of ' + h0.z.length + ')'); U.ok(await said('Undo'), 'with Undo in the message'); await U.shot('zone_gone'); await U.press('Undo', 1200); h = await has(); U.ok(JSON.stringify(h) === JSON.stringify(h0), 'Undo brings back the zone and its rooms'); } else U.ok(false, 'no pencil that says so');
  await M.home(); await U.tag('Quarantine', 'sec', 1500); t = await pencil(); U.ok(/Section details: name, code, rooms, delete/.test(t), 'the pencil of a section: ' + t);
  if (await open()) { await U.key('Backspace', 900); let h = await has(); U.ok(h.s.length === h0.s.length - 1, 'its card open: Backspace removes the section'); await U.press('Undo', 1200); h = await has(); U.ok(JSON.stringify(h) === JSON.stringify(h0), 'Undo brings it back'); } else U.ok(false, 'no pencil that says so');
  await M.home(); { const p = await M.spot('room', 'n2'); await U.at(p.x, p.y, 1600); } t = await pencil(); U.ok(/Room details: name, size, copies, delete/.test(t), 'the pencil of a room: ' + t);
  await U.key('Delete', 600); U.ok((await has()).r.length === h0.r.length, 'in the room with no card open the key does nothing');
  if (await open()) {
    U.ok(await U.peek(() => !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')), 'the card of an existing room does not put the cursor in the name'); await U.shot('room_card');
    // in the name the key is for the text
    const f = await U.peek(() => { const i = [...document.querySelectorAll('input')].find((x) => x.offsetParent && x.value === 'Nursery 2'); if (!i) return null; const b = i.getBoundingClientRect(); return { x: b.right - 12, y: b.top + b.height / 2 }; });
    if (f) { const q = await M.fr(); await U.at(q.x + f.x * q.k, q.y + f.y * q.k, 400); await U.key('Backspace', 300); U.ok((await has()).r.length === h0.r.length, 'with the cursor in the name the key only takes a letter'); await U.key('Escape', 500); } else U.ok(false, 'the name field');
    if (!(await said('Delete room'))) await open();
    await U.peek(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
    await U.key('Delete', 1500); const h = await has(); U.ok(h.r.indexOf('n2') < 0 && h.r.length === h0.r.length - 1, 'with no cursor in a field it removes the room (' + h.r.length + ' of ' + h0.r.length + ')'); U.ok(await said('Undo'), 'with Undo in the message'); await U.shot('room_gone'); await U.press('Undo', 1500); U.ok((await has()).r.length === h0.r.length, 'Undo brings it back');
  } else U.ok(false, 'no pencil that says so');
});
