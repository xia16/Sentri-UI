// S5: a room with a set size, a space that does not fit, Remove it: nothing stays picked that is gone, and no empty card is open
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes_lib.cjs');
walk('qS5', async (U) => {
  const sel = () => U.peek(() => { const f = window.__flow, s = f.FL.sel, r = f.flRoom(), g = f.flGeom(), L = s && g.lanes[s.lane]; return { sel: s ? [s.lane, s.run == null ? null : s.run] : null, live: !s || (!!L && (s.run == null || !!L.runs[s.run])), lanes: r.lanes.map((l) => l.runs.length), out: (f.Dv().room[r.id].out || []).length }; });
  // a new room 5.6 x 24 m, its lane as long as the room, and a space put behind the last pen of that lane
  await U.farm(); await U.edit(); await K.firstLane(U, 'Group pen', 5.6); U.say(K.brief(await K.st(U)), await sel()); await U.key('Escape', 400); /* (once: a second time goes out of the room) */
  await U.press('Add space', 900); await U.shot('plus'); const at = await U.peek(() => [...document.querySelectorAll('[data-fl]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 20 && b.width < 60 && b.top > 140 && b.top < 780 && b.left > 80 && b.left < 1060; }).map((e) => e.getAttribute('data-fl'))); U.say(at);
  if (at.length) await U.tap('[data-fl="' + at[0] + '"]', 1300); await U.key('Enter', 600); U.say(K.brief(await K.st(U)), await sel());
  await U.shot('out');
  if (await U.has('[data-fl="fitpens"]')) { await U.tap('[data-fl="fitpens"]', 1300); const b = await sel(); await U.shot('removed'); U.say(await U.panel(), b); U.ok(b.live, 'what is picked is there: ' + JSON.stringify(b)); await U.key('Meta+z', 900); const c = await sel(); U.ok(c.live, 'after Undo too ' + JSON.stringify(c)); await U.key('Meta+Shift+z', 900); const d = await sel(); U.ok(d.live, 'and after Redo ' + JSON.stringify(d)); await U.shot('redo'); } else U.ok(false, 'there is no Remove it');
});
