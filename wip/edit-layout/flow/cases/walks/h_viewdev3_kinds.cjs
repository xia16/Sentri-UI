// Devices on the whole farm: which rooms have a temperature sensor? The kinds, how many and where; a kind marks its rooms and lists them; a row opens the room. (It looks at Farm view, so it sets DBG itself)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_viewdev3_kinds', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), rows = () => U.peek(() => [...document.querySelectorAll('[data-a^="kdroom:"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())), farm = async () => { for (let i = 0; i < 4 && (await U.has('[aria-label="Up one level"]')); i++) await U.press('Up one level', 1400); };
  const marked = () => U.peek(() => { const f = window.__l3; return { names: [...f.labels.values()].filter((L) => L.kind === 'room' && L.on).map((L) => L.roomId).sort(), rings: f.rooms.filter((rm) => rm.ring.visible).map((rm) => rm.id).sort() }; });
  const has = (kind) => U.peek((kind) => { const f = window.__l3; return f.M().rooms.filter((r) => f.Dv().room[r.id].devices.some((d) => d.kind === kind)).map((r) => r.id).sort(); }, kind);
  await U.farm(); await U.press('Devices', 1500); await U.shot('farm'); let t = await V.txt(); U.say(t);
  U.ok(!/Open a room/.test(t) && /Temp In all rooms/.test(t) && /Feed line/.test(t), 'the farm lists its devices by kind'); U.ok(/1 stopped/.test(t) && /1 high/.test(t), 'and says that one feed line has stopped and one sensor is high');
  await U.tap('[data-a="kd:feeder"]', 900); await U.shot('feed'); U.ok((await rows()).some((x) => /^Gestation 2 Stopped/.test(x)), 'the stopped feed line is in Gestation 2: ' + (await rows()).join(', '));
  await U.key('Escape', 700); U.ok(/^Devices/.test(await V.txt()), 'Esc is one step: the kinds'); U.ok((await marked()).rings.length === 0, 'and no room is marked'); await U.press('Devices', 700);
  // the sensor of one room goes, in Edit layout
  await V.room('sick'); await U.edit(); { const b = await U.peek(() => { const f = window.__l3, L = [...f.labels.values()].find((x) => x.devId === 'sick-temp'), r = L.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), p = await V.scr(b); await U.at(p.x, p.y, 900); } await U.press('Delete device', 900); await U.press('Done', 2200); await farm();
  if (!/^Devices/.test(await V.txt())) await U.press('Devices', 900); t = await V.txt(); U.ok(/Temp In 10 rooms/.test(t), 'after Done one sensor less: ' + t.slice(0, 80)); await U.tap('[data-a="kd:temp"]', 900); await U.shot('temp'); let l = await rows(), m = await marked(), want = await has('temp'); U.say(await V.txt());
  U.ok(l.length === 10 && !l.some((x) => /Sick/.test(x)), 'the rooms with a temperature sensor, one row each, the sick room is not among them'); U.ok(m.names.join() === want.join() && m.rings.join() === want.join(), 'and the same rooms are marked on the map: ' + m.rings.join(', '));
  await U.tap('[data-a="kdroom:n1"]', 2600); await U.shot('room'); t = await V.txt(); U.ok((await V.view()) === 'room' && /^Devices Nursery 1/.test(t), 'a row opens the room with its devices: ' + t.slice(0, 40));
  U.ok(await U.peek(() => [...window.__l3.labels.values()].some((L) => L.kind === 'device' && L.vis && L.devId === 'n1-temp')), 'and the sensor is marked there');
  await U.press('Up one level', 2000); t = await V.txt(); await U.shot('section'); m = await marked(); U.ok(/^Temp Nursery · both rooms/.test(t) && m.rings.join() === 'n1,n2', 'one level up it is the list again, of the section: ' + t);
  await U.press('Plan', 1300); await U.shot('plan'); U.ok((await marked()).rings.length === 2, 'marked in Plan too'); await U.press('3D', 1300);
  await U.edit(); m = await marked(); U.ok(m.rings.length === 0 && m.names.length === 0, 'in Edit layout no room is marked'); await U.press('Done', 1800); await farm(); if (await V.txt()) await U.press('Close', 800); m = await marked(); U.ok(m.rings.length === 0 && m.names.length === 0, 'closed: no room is marked');
});
