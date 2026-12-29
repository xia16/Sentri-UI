// wStay: Edit layout, a room whose pens have marks on them: a number that stands there does not jump when the pointer comes to it (C1 of the sick room went 76 px)
process.env.AUDIT = '1'; const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wStay', async (U) => { await U.farm(); await U.edit(); const at = async (t) => (await U.tags('pen')).find((q) => q.text === t);
  for (const [zone, room] of [[null, 'Sick room']]) { await U.tag(room, 'room', 2500); if (!(await U.tags('pen')).length) await U.key('Enter', 2000);
    for (const pl of ['3D', 'Plan']) { await U.press(pl, 1800); for (const q of await U.tags('pen')) { await U.hover({ x: q.x, y: q.y }, 450); const n = await at(q.text), d = n ? Math.round(Math.hypot(n.x - q.x, n.y - q.y)) : -1; U.ok(n && d < 24, pl + ', ' + q.text + ' stays under the pointer (' + d + ' px)'); if (q.text === 'C1') await U.shot(pl); } await U.hover({ x: 700, y: 30 }, 400); }
    await U.press('3D', 1800); const c = await at('C1'); await U.at(c.x, c.y, 1500); const n = await at('C1'); U.ok(!!n, 'C1 picked by a click on its number, it has its number'); await U.shot('picked'); } });
