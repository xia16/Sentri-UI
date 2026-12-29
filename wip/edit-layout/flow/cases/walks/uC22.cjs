// C22: a pen type let go on the new empty lane across the back goes into that lane, wherever on it; the marks for the ends of the other lanes do not lie on it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K9 || '../../tools/lanes39_lib.cjs');
walk('uC22', async (U) => { await U.farm(); await U.edit();
 for (const [room, plan, fx] of [['Nursery 1', false, 0.5], ['Gestation 1', true, 0.33], ['Gestation 1', false, 0.7]]) {
  await U.tag(room, 'room', 2200); await U.press(plan ? 'Plan' : '3D', 900).catch(() => 0); const s0 = await K.see(U), n0 = s0.lanes.map(K.str).join(' / '), t = room.slice(0, 1) + (plan ? 'P' : '3') + fx;
  await U.press('Add lane', 1100); await U.tap('[data-fl="endrow:far"]', 1600); const r = (await K.rows(U)).find((q) => q.at === 'far'), p = await U.pt(r.u0 + (r.u1 - r.u0) * fx, (r.v0 + r.v1) / 2);
  await K.carry(U, '[data-fl^="pickt:"]', p, t + '_held'); const s = await K.see(U); await U.shot(t + '_after');
  U.ok(s.lanes.map(K.str).join(' / ') === n0, t + ': no other lane got pens: ' + s.lanes.map((l) => l.name + ' ' + K.str(l)).join(', ')); U.ok(s.ends.length === 1 && s.ends[0].runs.length === 1 && s.ends[0].runs[0].n > 0, t + ': the lane across has them: ' + JSON.stringify(s.ends));
  // the row has pens now: let go on it again, they come into the row as well
  const e = (await K.rows(U)).find((q) => q.at === 'far'), was = s.ends[0].runs.reduce((a, q) => a + q.n, 0); if (await U.has('[data-fl="addpens"]') || await U.find('Add pens')) { await U.press('Add pens', 900); const q = await U.pt(e.u0 + (e.u1 - e.u0) * fx, (e.v0 + e.v1) / 2); if (await U.has('[data-pre]')) { await K.carry(U, '[data-pre]', q, t + '_held2'); const s2 = await K.see(U); await U.shot(t + '_after2'); U.ok(s2.lanes.map(K.str).join(' / ') === n0 && s2.ends[0].runs.reduce((a, q) => a + q.n, 0) > was, t + ': let go on the lane across with pens in it: ' + s2.lanes.map(K.str).join(' / ') + ' | ' + JSON.stringify(s2.ends)); } }
  for (let i = 0; i < 6 && (await K.see(U)).past; i++) await U.key('Meta+z', 700); for (let i = 0; i < 6 && (await K.see(U)).view === 'room'; i++) await U.key('Escape', 800);
 }
});
