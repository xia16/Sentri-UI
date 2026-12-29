// F14: Farm view, the name of the door is there whichever way the room is turned, and the same whatever was seen before
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
walk('zF14', async (U) => {
  await U.farm();
  const door = async (n) => { const t = (await U.tags('door'))[0], o = await U.peek(() => { const f = window.__l3, u = f.ui(), v = [...f.labels.values()].filter((L) => L.vis && L.roomId === u.roomId), d = v.find((L) => L.kind === 'door'); if (!d) return 'none'; const p = d.el.getBoundingClientRect(); return v.filter((L) => L.kind === 'lane' || L.kind === 'flag').filter((L) => { const q = L.el.getBoundingClientRect(); return p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top; }).map((L) => L.text).join(); }); U.ok(!!t && !o, n + ': the name of the door is ' + (t ? 'there, ' + t.x + ',' + t.y : 'missing') + (o ? ' ' + o : '')); return t; };
  for (const [rm, id] of [['Nursery 1', 'n1'], ['Farrowing Room 2', 'fr2']]) {
    await room(U, id); await door(rm);
    for (let k = 1; k < 4; k++) { await U.edit(); await U.tap('[data-fl="rsz:open"]', 1000); await U.tap('[data-fl^="rmturn:"]', 1300); await U.press('Done', 3000); await door(rm + ' turned ' + k); if (k === 1) { await U.shot(rm.replace(/ /g, '')); await U.press('Plan', 1800); await door('Plan'); await U.press('3D', 1800); await door('3D again'); } }
    await U.press('Up one level', 1500); await U.press('Up one level', 1500);
  }
});
