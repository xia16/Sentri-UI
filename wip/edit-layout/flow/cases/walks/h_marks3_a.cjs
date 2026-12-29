// the round marks of the devices stay where they were while things are picked in the room: only one that a dot, a tick or a + covers gives way, a short way, and it goes back to its own place afterwards
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_marks3_a', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Room 1', 'room', 2600); await U.hover({ x: 1000, y: 700 }, 500);
  const at = () => U.peek(() => { const f = window.__flow, u = f.ui(), o = {}; f.labels.forEach((L) => { if (L.kind === 'device' && L.roomId === u.roomId) o[L.devId.replace(/^fr1-/, '')] = L.vis ? [Math.round(L.sx), Math.round(L.sy)] : null; }); return o; });
  const pos = async (id) => { const q = await U.peek((id) => { const f = window.__flow, L = [...f.labels.values()].find((x) => x.devId === 'fr1-' + id), b = L.el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, id); return { x: q[0], y: q[1] }; };
  // how many marks stand elsewhere, how far the farthest went, which are gone
  const diff = (a, b, but) => { const r = { moved: [], far: 0, gone: [] }; Object.keys(a).forEach((k) => { if (k === but || !(k in b)) return; if (!b[k]) { if (a[k]) r.gone.push(k); return; } if (!a[k]) return; const d = Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]); if (d > 3) r.moved.push(k + ' ' + Math.round(d)); r.far = Math.max(r.far, Math.round(d)); }); return r; };
  const a0 = await at(); U.ok(Object.keys(a0).length === 11 && Object.values(a0).every(Boolean), 'all 11 marks are there');
  for (const id of ['cam', 'temp', 'feed-a', 'cam2', 'water-b', 'fan']) {
    const p = await pos(id); await U.at(p.x, p.y, 1100); const d = diff(a0, await at()); await U.shot('on_' + id); U.ok(d.moved.length <= 5 && d.far <= 70 && !d.gone.length, 'the card of ' + id + ' is open: ' + JSON.stringify(d));
    await U.key('Escape', 900); const e = diff(a0, await at()); U.ok(!e.moved.length && !e.gone.length, 'closed again, all are where they were: ' + JSON.stringify(e));
  }
  const lane = (await U.tags('lane')).find((t) => /^A/.test(t.text)); await U.at(lane.x, lane.y, 1100); { const d = diff(a0, await at()); await U.shot('lane'); U.ok(d.gone.length === 11, 'lane A is open, the marks of the devices are away (round 35): ' + JSON.stringify(d)); } await U.key('Escape', 900);
  const door = (await U.tags('door'))[0]; await U.at(door.x, door.y, 1100); { const d = diff(a0, await at()); U.ok(d.gone.length === 11, 'the door is open, they are away too: ' + JSON.stringify(d)); } await U.key('Escape', 900);
  { const e = diff(a0, await at()); U.ok(!e.moved.length && !e.gone.length, 'and back: ' + JSON.stringify(e)); }
  // one is deleted: the others stay
  { const p = await pos('feed-a'); await U.at(p.x, p.y, 1100); await U.press('Delete device', 1100); await U.hover({ x: 1000, y: 700 }, 500); const d = diff(a0, await at(), 'feed-a'); await U.shot('deleted'); U.ok(!d.moved.length && !d.gone.length, 'the feeder of lane A is deleted, the others stay: ' + JSON.stringify(d)); await U.key('ControlOrMeta+z', 1100); const e = diff(a0, await at()); U.ok(!e.moved.length && !e.gone.length, 'undone, all are where they were: ' + JSON.stringify(e)); }
  // another room and back
  for (let i = 0; i < 4 && (await U.peek(() => window.__flow.ui().view)) === 'room'; i++) await U.key('Escape', 1500); await U.tag('Room 2', 'room', 2600); for (let i = 0; i < 4 && (await U.peek(() => window.__flow.ui().view)) === 'room'; i++) await U.key('Escape', 1500); await U.tag('Room 1', 'room', 2800); await U.hover({ x: 1000, y: 700 }, 500);
  { const e = diff(a0, await at()); await U.shot('back'); U.ok(!e.moved.length && !e.gone.length, 'back in the room, all are where they were: ' + JSON.stringify(e)); }
});
