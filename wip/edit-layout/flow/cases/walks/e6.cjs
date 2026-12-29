// round 32: a store in the place of a pen, the room put back as it was when Edit layout was opened, a row changed to another kind of pen in one step, and the other row asked about
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('e6', async (U) => { await U.farm(); await U.edit();
  const room = () => U.peek(() => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === 'Farrowing Room 2'), v = f.Dv().room[r.id], by = {}; v.pens.forEach((p) => { const k = p.code.charAt(0); by[k] = (by[k] || 0) + 1; }); return { n: v.pens.length, by: by, stores: (v.spaces || []).length, kinds: r.lanes.map((l) => l.runs.map((u) => (f.M().types.find((t) => t.id === u.type) || {}).name).join('+')), doors: (r.doors || []).length }; });
  const line = () => U.peek(() => (window.__flow.FL.msg || ''));
  await U.tag('Room 2', 'room', 1400); const a = await room(); U.say(a);
  await U.press('Add space', 700); await U.at(590, 420, 900); const b = await room(); U.say(b); await U.shot('store');
  U.ok(b.stores === a.stores + 1 && b.n === a.n - 1, 'one pen gave its place to the space');
  U.ok(await U.peek(() => { const e = document.activeElement; return /^sp:/.test(e.getAttribute('data-fl-in') || '') && e.value === 'Space'; }), 'it is called Space, and its name is ready to be typed over');
  await U.key('Escape', 700); await U.tap('[data-fl="rsz:open"]', 900); await U.shot('card'); await U.tap('[data-fl="rmback"]', 1200); const c = await room(); U.say([c, await line()]);
  U.ok(JSON.stringify(c) === JSON.stringify(a), 'the room is as it was'); U.ok(/is as it was/.test(await line()), 'and the line says so');
  await U.tap('[data-fl="rsz:open"]', 900); U.ok(!(await U.has('[data-fl="rmback"]')), 'nothing to put back any more'); await U.key('Escape', 700);
  await U.tag('A', 'lane', 900); await U.tap('[data-fl^="swap"]', 900); await U.shot('kinds'); await U.press('Free farrowing pen', 1200); const d = await room(); U.say([d, await line()]); await U.shot('changed');
  U.ok(/[Ff]ree/.test(d.kinds[0]) && !/[Ff]ree/.test(d.kinds[1]) && d.by.A > 10, 'row A has free farrowing pens, row B still crates');
  await U.key('Escape', 900); U.say(await line()); await U.tap('[data-fl="samego"]', 1300); const e = await room(); U.say([e, await line()]); await U.shot('both');
  U.ok(e.kinds[0] === e.kinds[1] && e.by.A === e.by.B, 'row B has the same pens after one click');
});
