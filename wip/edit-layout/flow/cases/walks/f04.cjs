// round 34, dev point 04: a click opens what lies under it, one level down; a click outside goes up. Also a slow click, one with a small slip, and a second one that comes too early
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('f04', async (U) => { const M = way(U), P = U.page;
  await U.farm();
  const ground = async (vm) => {
    let p = await M.spot('sec', 'farrowing') || await M.spot('sec', 'far'); const sid = await U.peek(() => { const f = window.__l3 || window.__flow; return f.M().sections.map((s) => [s.id, s.name, s.zone]); }); const sec = sid.find((s) => /Farrow/.test(s[1])), other = sid.find((s) => s[2] !== sec[2] && s[2]);
    p = await M.spot('sec', sec[0]); let o = await M.over(p); U.ok(o.cursor === 'pointer' && o.lit === 'sec ' + sec[0], vm + ': the ground of Farrowing lights up, with a hand ' + JSON.stringify(o)); await U.shot(vm + '_hover');
    await M.press(p); await U.wait(1300); U.ok(await M.at() === 'sec ' + sec[0], vm + ': and a click opens the section (' + await M.at() + ')'); await U.shot(vm + '_section');
    p = await M.spot('sec', sec[0]); if (p) { o = await M.over(p); U.ok(o.cursor !== 'pointer' && !o.lit, vm + ': inside it its own ground is not a thing to click ' + JSON.stringify(o)); await M.press(p); await U.wait(1300); U.ok(await M.at() === 'zone ' + sec[2], vm + ': a click on it goes up one level (' + await M.at() + ')'); }
    if (await M.at() !== 'zone ' + sec[2]) { await M.home(); await U.tag(await U.peek((id) => (window.__l3 || window.__flow).zoneById(id).name, sec[2]), 'zone', 1500); }
    p = await M.spot('sec', sec[0]); o = await M.over(p); U.ok(o.cursor === 'pointer', vm + ': in the zone the ground of its section has a hand'); await M.press(p); await U.wait(1300); U.ok(await M.at() === 'sec ' + sec[0], vm + ': and opens it, it does not throw one out to the farm (' + await M.at() + ')');
    await M.home(); await U.tag(await U.peek((id) => (window.__l3 || window.__flow).zoneById(id).name, sec[2]), 'zone', 1500);
    p = await M.spot('zone', sec[2]); if (p) { o = await M.over(p); await M.press(p); await U.wait(1300); U.ok(o.cursor !== 'pointer' && await M.at() === 'farm', vm + ': the ground of the zone itself goes up, and has no hand (' + o.cursor + ', ' + await M.at() + ')'); }
    await M.home(); p = await M.spot('none'); if (p) { o = await M.over(p); await M.press(p); await U.wait(700); U.ok(o.cursor !== 'pointer' && await M.at() === 'farm', vm + ': the grass does nothing, and has no hand'); }
  };
  await ground('view');
  // a slip of the hand in View
  let p = await M.spot('room', 'fr2'); await M.press(p, 120, 6); await U.wait(1300); U.ok(await M.at() === 'room fr2', 'view: a click with a slip of 6 px opens the room (' + await M.at() + ')'); await M.home();
  await U.edit(); await ground('edit');
  for (const [ms, slip] of [[300, 0], [900, 0], [120, 6], [400, 6]]) { p = await M.spot('room', 'fr2'); const o = await M.over(p), a = await M.room('fr2'); await M.press(p, ms, slip); await U.wait(1300); U.ok(await M.at() === 'room fr2' && String(a) === String(await M.room('fr2')) && o.cursor === 'pointer', 'edit: pressed ' + ms + ' ms with a slip of ' + slip + ' px: the room opens and did not move (' + await M.at() + ')'); await M.home(); }
  // a real drag still moves it
  p = await M.spot('room', 'n2'); const a = await M.room('n2'); await U.drag(p, { x: p.x + 70, y: p.y + 60 }); const b = await M.room('n2'); U.ok(String(a) !== String(b), 'edit: pulled 90 px, the room moves ' + a + ' > ' + b); await U.key('Meta+z', 700); await M.home();
  // the impatient second click: on the same spot, and beside the room while the map flies
  for (const ms of [120, 300, 500, 750]) { p = await M.spot('room', 'n1'); await M.press(p); await P.waitForTimeout(ms); await M.press(p); await U.wait(1400); const lane = await U.peek(() => !!(window.__flow.FL && window.__flow.FL.sel)); U.ok(await M.at() === 'room n1' && !lane, 'edit: clicked again after ' + ms + ' ms, still in the room, with no card (' + await M.at() + ')'); await M.home(); }
  p = await M.spot('room', 'n1'); await M.press(p); await P.waitForTimeout(350); await M.press({ x: 140, y: 760 }); await U.wait(1400); U.ok(await M.at() === 'room n1', 'edit: a second click on the grass while the map flies does not leave the room (' + await M.at() + ')');
  await M.press({ x: 140, y: 760 }); await U.wait(1400); U.ok(await M.at() !== 'room n1', 'edit: once it is there a click outside goes up (' + await M.at() + ')');
  await U.shot('end');
});
