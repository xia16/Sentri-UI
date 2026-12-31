// Farm view, zoomed out from inside a room: where the other rooms are only numbers, the names of their sections are on the map, on nothing else (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB23', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), num = (t) => /^\d+[a-z]?(!\s*\d+)?$/i.test(t.text.replace(/\s/g, '').replace(/!\d+$/, ''));
  const sec = () => U.peek(() => Object.fromEntries(window.__l3.M().rooms.map((r) => [r.id, (window.__l3.secById(r.section) || {}).name || '']))), over = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 1;
  const look = async (what) => { const t = await U.tags(), S = await sec(), rooms = t.filter((q) => q.kind === 'room'), names = t.filter((q) => q.kind === 'sec'), need = [...new Set(rooms.filter(num).map((q) => S[q.room]).filter(Boolean))]; U.say(what, 'rooms', rooms.map((q) => q.text).join(' | '), 'sections', names.map((q) => q.text).join(' | '));
    U.ok(need.every((n) => names.some((q) => q.text === n)), what + ': the sections of rooms that are only a number have their name (' + need.join(', ') + ')'); U.ok(!names.some((a) => t.some((b) => b !== a && over(a, b))), what + ': no section name lies on another tag'); return { need: need.length, names: names.length }; };
  await U.farm(); await V.room('fr2'); let s = await look('the room as it opens'); await U.shot('0'); U.ok(s.names === 0, 'the room as it opens: no section names, the rooms say their whole name'); await V.asFarm(); // (the rooms side by side, close together: there their names are short)
  const w = (await U.page.viewportSize()).width; let most = 0; await U.page.mouse.move(w - 440, 700); for (let i = 1; i <= 6; i++) { await U.page.mouse.wheel(0, 300); await U.wait(900); s = await look(i + ' out'); most = Math.max(most, s.need); await U.shot('out' + i); } U.ok(most >= 2, 'far out there are rooms with only a number in ' + most + ' sections');
  await U.press('Devices', 1300); const dv = (await U.tags()).filter((q) => q.kind === 'room' || q.kind === 'sec'); await U.shot('devices'); U.ok(dv.some((q) => q.kind === 'room') || !dv.length, 'with Devices open the rooms carry no names, and no section name is left alone: ' + dv.map((q) => q.text).join(' | ')); await U.key('Escape', 900);
  for (let i = 0; i < 6; i++) { await U.page.mouse.wheel(0, -300); await U.wait(500); } await U.press('Fit to the screen', 1500); s = await look('fitted again'); U.ok(s.names === 0, 'back in the room: the section names are gone');
  await U.press('Plan', 1500); for (let i = 1; i <= 5; i++) await U.press('Zoom out', 500); await look('Plan, zoomed out'); await U.shot('plan'); await U.press('3D', 1300);
  // the farm: as it was, and another room starts without them
  await V.up(); await U.wait(800); const f = (await U.tags('sec')).map((q) => q.text); U.ok(['Gestation', 'Farrowing', 'Nursery'].every((n) => f.includes(n)), 'on the farm the sections have their names: ' + f.join(', ')); await V.room('n1'); s = await look('Nursery 1'); await U.shot('n1');
});
