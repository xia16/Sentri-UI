// round 32: a new room at the end of a row: one click gives it the pens of the room beside it and the next name, one Undo takes both back; the note after Done names it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('e7', async (U) => { await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 1500); await U.tap('[data-fl="rsz:open"]', 800); await U.press('Delete room', 1500); await U.press('Add room', 1000);
  const spot = await U.peek(() => { const f = window.__flow, s = f.flSug, q = s && f.pathScr((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2); return q ? { x: q.x, y: q.y } : null; }); U.ok(!!spot, 'a place at the end of a row is shown'); await U.shot('spot');
  await U.at(spot.x, spot.y, 1600); await U.shot('empty');
  const now = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), s = f.twBeside(r), n = (q) => (q ? f.Dv().room[q.id].pens.length : 0); return { name: r.name, pens: n(r), by: s ? s.name : '', byPens: n(s), rooms: f.M().rooms.length }; });
  const a = await now(); U.say(a); U.ok(a.pens === 0 && a.by && a.byPens > 0 && await U.has('[data-fl="twbeside"]'), 'the empty room offers to be the same as the one beside it');
  await U.tap('[data-fl="twbeside"]', 1400); const b = await now(); U.say(b); await U.shot('same');
  U.ok(b.pens === a.byPens, 'as many pens as the room beside it'); U.ok(b.name !== a.name && b.name.replace(/\d+$/, '') === a.by.replace(/\d+$/, ''), 'and the next name of the row'); U.ok(!(await U.has('[data-fl="twbeside"]')), 'the offer is gone');
  await U.tap('[data-fl="undo"]', 1000); const c = await now(); U.say(c); U.ok(c.pens === 0 && c.name === a.name, 'one Undo takes the pens and the name back');
  await U.tap('[data-fl="redo"]', 1000); await U.press('Done', 1500); const t = await U.peek(() => document.body.innerText); U.ok(new RegExp('Layout saved · ' + b.name + ' added').test(t), 'the note says which room was added'); await U.shot('done');
});
