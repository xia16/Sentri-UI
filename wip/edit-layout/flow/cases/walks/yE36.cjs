// E36: Farm view: the letters of the lanes stay by their own lanes (at most 66 px from their place) when a warning sign stands on them, none under a sign, on a door's name or gone. Rooms turned half round, in all four directions of the view, 3D and Plan
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE36', async (U) => {
  await U.farm(); await U.edit(); const names = { g1: 'Gestation 1', g2: 'Gestation 2', g3: 'Gestation 3' }, rooms = (process.env.R || 'g2,g1,g3').split(',');
  const look = () => U.peek(() => { const f = window.__flow || window.__l3, u = f.ui(), ls = [...f.labels.values()].filter((L) => L.roomId === u.roomId), scr = (p) => { const q = p.clone().project(f.camera); return { x: (q.x * 0.5 + 0.5) * f.W, y: (-q.y * 0.5 + 0.5) * f.H }; }, box = (L) => (L.kind === 'flag' ? [L.sx - L.w / 2, L.sy - L.h - 7, L.sx + L.w / 2, L.sy - 7] : [L.sx - L.w / 2, L.sy - L.h / 2, L.sx + L.w / 2, L.sy + L.h / 2]), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], on = (k) => ls.filter((L) => L.vis && L.shown && L.kind === k).map(box), fl = on('flag'), dr = on('door');
    return ls.filter((L) => L.kind === 'lane').sort((a, b) => a.lane - b.lane).map((L) => { const h = scr(L.pos), b = box(L); if (!L.vis || !L.shown) return h.y < 90 || h.y > f.H - 10 || h.x < 10 || h.x > f.W - 10 ? { n: L.text, off: 0, bad: '', out: true } : { n: L.text, gone: true }; return { n: L.text, off: Math.round(Math.hypot(L.sx - h.x, L.sy - h.y)), bad: (fl.some((q) => hit(q, b)) ? 'under a sign' : '') + (dr.some((q) => hit(q, b)) ? 'on a door' : '') }; }); });
  for (const id of rooms) {
    await U.tag(names[id], 'room', 2300); if (process.env.TURN !== '0') { await U.tap('[data-fl="rsz:open"]', 800); await U.tap('[data-fl^="rmturn:"]', 1500); } await U.press('Done', 2600);
    for (let k = 0; k < 4; k++) {
      for (const m of ['3D', 'Plan']) { await U.press(m, 1800); const s = await look(), far = s.filter((q) => q.off > 66), bad = s.filter((q) => q.bad), gone = s.filter((q) => q.gone); await U.shot(id + '_' + k + m); U.ok(s.length > 0 && !far.length && !bad.length && !gone.length, names[id] + ' view ' + k + ' ' + m + ': ' + s.map((q) => q.n + ' ' + (q.gone ? 'gone' : q.out ? 'off the screen' : q.off + q.bad)).join(', ')); }
      await U.press('3D', 1200); await U.press('More view', 600); await U.press('Turn left', 1300); await U.key('Escape', 500);
    }
    if (id !== rooms[rooms.length - 1]) { await U.press('Edit layout', 2200); await U.key('Escape', 900); await U.key('Escape', 900); await U.press('Fit to the screen', 900); }
  }
});
