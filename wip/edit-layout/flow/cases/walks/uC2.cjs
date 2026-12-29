// C2: a double click with Add zone, Add section and Add room puts one thing down, which is open with its name ready to be typed; the second press neither makes a room in it nor closes it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC2', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), field = () => U.peek(() => { const e = document.activeElement; return e ? e.getAttribute('data-pa-in') || e.getAttribute('data-fl-in') || e.tagName : ''; });
  await U.farm(); await U.edit(); const n0 = (await H.names()).length;
  for (const mode of ['3D', 'Plan']) { await U.press(mode, 1500); for (const gap of mode === 'Plan' ? [200, 350] : [60, 200]) {
    await U.press('Add zone', 900); await H.twice(await H.farm(40, -85), gap); const at = await H.at(); await U.shot('zone_' + mode + gap); U.ok(/^Zone \d+$/.test(at) && (await H.names()).length === n0 && (await H.past()) === 1, mode + ', ' + gap + ' ms: ' + at + ', ' + ((await H.names()).length - n0) + ' rooms, steps ' + (await H.past())); U.ok((await field()) === 'plc:name', 'its name can be typed: ' + (await field()));
    if (gap === 200) { await U.press('Add the first room', 2500); U.ok((await H.names()).length === n0 + 1, 'the button works after it: ' + (await H.at())); await U.key('Meta+z', 1500); }
    await U.key('Meta+z', 1500); for (let i = 0; i < 3 && (await H.at()) !== 'farm'; i++) await U.key('Escape', 1200); }
    await U.tag('Production Zone 1', 'zone', 1800); await U.press('Add section', 900); await H.twice(await H.farm(30, -48), 150); const at = await H.at(); await U.shot('sec_' + mode); U.ok(/^Production Zone 1 \/ Section \d+$/.test(at) && (await H.names()).length === n0 && (await H.past()) === 1, mode + ', section: ' + at + ', steps ' + (await H.past())); U.ok((await field()) === 'plc:name', 'its name can be typed: ' + (await field()));
    await U.key('Meta+z', 1500); for (let i = 0; i < 4 && (await H.at()) !== 'farm'; i++) await U.key('Escape', 1200);
    await U.press('Add room', 900); await H.twice(await H.farm(40, -85), 150); const r = await H.at(); await U.shot('room_' + mode); U.ok(/Room \d+$/.test(r) && (await H.names()).length === n0 + 1 && (await H.past()) === 1, mode + ', room: ' + r + ', steps ' + (await H.past())); await U.key('Meta+z', 1500); for (let i = 0; i < 4 && (await H.at()) !== 'farm'; i++) await U.key('Escape', 1200); }
});
