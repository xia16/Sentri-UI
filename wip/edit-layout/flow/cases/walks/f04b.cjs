// round 34, dev point 04, what could break: a small window, Plan, names, a long press that becomes a drag, a picked path, several picked rooms, a finger, a turned room
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('f04b', async (U) => { const M = way(U), P = U.page, name = (id) => U.peek((id) => (window.__l3 || window.__flow).zoneById(id).name, id);
  const zat = () => U.peek(() => { const m = window.__flow.M(); return m.rooms.map((r) => r.id + ':' + r.at.x + ',' + r.at.z).join(' '); }), same = async (a) => a === (await zat());
  await U.farm(); await U.edit(); const f = await M.fr(); U.say('the page is drawn at', Math.round(f.k * 100) + '%'); const a0 = await zat();
  let p = await M.spot('room', 'g2'); await M.press(p, 200, 7); await U.wait(1300); U.ok(await M.at() === 'room g2' && await same(a0), 'a slip of 7 px on the screen: a click (' + await M.at() + ')'); await M.home();
  p = await M.spot('room', 'n2'); await M.press(p, 200, 14); await U.wait(900); U.ok(await M.at() === 'farm', 'a pull of 14 px: a drag, nothing opens (' + await M.at() + ')'); if (!(await same(a0))) await U.key('Meta+z', 900); U.ok(await same(a0), 'and Undo puts it back');
  // names: a long press opens, a pull moves
  let t = (await U.tags('room')).find((q) => q.text === 'Nursery 2'); await M.press(t, 700); await U.wait(1300); U.ok(await M.at() === 'room n2', 'the name of a room, pressed for long, opens it (' + await M.at() + ')'); await M.home();
  t = (await U.tags('sec')).find((q) => q.text === 'Nursery'); await M.press(t, 700); await U.wait(1300); U.ok(/^sec /.test(await M.at()), 'the name of a section, pressed for long, opens it (' + await M.at() + ')'); await M.home();
  t = (await U.tags('zone')).find((q) => q.text === 'Isolation Zone'); await U.drag(t, { x: t.x - 60, y: t.y + 90 }); U.ok(!(await same(a0)) && await M.at() === 'farm', 'the name of a zone, pulled, moves the zone'); await U.key('Meta+z', 900); U.ok(await same(a0), 'Undo puts it back');
  // the ground pressed for long, then pulled
  { const sid = await U.peek(() => window.__flow.M().sections.find((s) => /Quarantine/.test(s.name)).id); p = await M.spot('sec', sid); if (p) { await U.drag(p, { x: p.x - 60, y: p.y + 80 }, { hold: 450 }); U.say('ground held and pulled: moved', !(await same(a0)), await M.at()); if (!(await same(a0))) await U.key('Meta+z', 900); U.ok(await same(a0), 'the ground of a section, held and pulled: as before, and Undo'); if (await M.at() !== 'farm') await M.home(); } }
  // Plan
  await U.press('Plan', 1100); p = await M.spot('sec', 's-far'); await M.press(p); await U.wait(1300); U.ok(await M.at() === 'sec s-far', 'Plan: the ground opens the section (' + await M.at() + ')'); p = await M.spot('room', 'fr2'); await M.press(p, 500); await U.wait(1300); U.ok(await M.at() === 'room fr2', 'Plan: a slow click opens the room (' + await M.at() + ')'); await U.press('3D', 1000); await M.home();
  // several rooms picked: a click on ground lets go of them and opens nothing
  await P.keyboard.down('Shift'); for (const n of ['Room 1', 'Room 2']) { const q = (await U.tags('room')).find((x) => x.text === n); await U.at(q.x, q.y, 700); } await P.keyboard.up('Shift'); await U.wait(300);
  p = await M.spot('sec', 's-far'); let o = await M.over(p); await M.press(p); await U.wait(700); U.ok(await M.at() === 'farm' && !(await U.peek(() => window.__flow.ui().selKind)), 'two rooms picked: a click on the ground lets go of them (' + await M.at() + ', pointer: ' + o.cursor + ')');
  // a path picked: the same
  { const q = await U.peek(() => { const f = window.__flow, b = f.renderer.domElement.getBoundingClientRect(); for (let y = b.top + 100; y < b.bottom - 120; y += 5) for (let x = b.left + 40; x < b.right - 380; x += 7) if (document.elementFromPoint(x, y) === f.renderer.domElement && f.pathAt(x, y)) return { x: x, y: y }; return null; }); if (q) { const g = await M.fr(); await U.at(g.x + q.x * g.k, g.y + q.y * g.k, 900); const on = await U.peek(() => window.__flow.pathSel || ''); if (on) { p = await M.spot('sec', 's-far'); await M.press(p); await U.wait(800); U.ok(await M.at() === 'farm' && !(await U.peek(() => window.__flow.pathSel)), 'a path picked: a click on the ground lets go of it (' + await M.at() + ')'); } else U.say('no path picked there'); } else U.say('no path on this farm'); }
  // a double click; and a second click on another thing of the room while the map flies
  await M.home(); p = await M.spot('room', 'g2'); U.clicks += 2; await P.mouse.dblclick(p.x, p.y); await U.wait(1500); U.ok(await M.at() === 'room g2' && !(await U.panel()), 'a double click opens the room and picks nothing in it (' + await M.at() + ')');
  await M.home(); p = await M.spot('room', 'g2'); await M.press(p); await P.waitForTimeout(500); await U.press('Add lane', 900); U.ok(await U.peek(() => window.__flow.FL.add === 'lane'), 'a button pressed at once after it works'); await U.key('Escape', 600);
  await M.home(); await U.key('Escape', 500); U.ok(await M.at() === 'farm', 'Esc at the farm stays there');
  // a room that is turned
  { p = await M.spot('room', 'q1'); if (p) { await M.press(p); await U.wait(1500); const id = await M.at(); await U.press('Room details', 800); await U.press('Turn the room', 1200); await U.key('Escape', 500); await M.home(); const a = await zat(); p = await M.spot('room', 'q1'); await M.press(p, 400, 5); await U.wait(1300); U.ok(await M.at() === id && await same(a), 'a turned room: a slow click opens it (' + await M.at() + ')'); await M.home(); } }
  // a finger: a tap opens, a tap on the ground too, one finger slides the map, two pinch
  const cdp = await P.context().newCDPSession(P), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type: type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: i })) });
  const tap = async (q, ms) => { await touch('touchStart', [q]); await P.waitForTimeout(ms || 80); await touch('touchEnd', []); await U.wait(1400); };
  p = await M.spot('room', 'g2'); await tap(p); U.ok(await M.at() === 'room g2', 'a finger: a tap opens the room (' + await M.at() + ')'); await M.home();
  p = await M.spot('sec', 's-far'); await tap(p, 350); U.ok(await M.at() === 'sec s-far', 'a finger: a slow tap on the ground opens the section (' + await M.at() + ')'); await M.home();
  { const c0 = await M.cam(), q = { x: P.viewportSize().width / 2, y: P.viewportSize().height / 2 }; await touch('touchStart', [{ x: q.x - 40, y: q.y }, { x: q.x + 40, y: q.y }]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [{ x: q.x - 40 - i * 8, y: q.y }, { x: q.x + 40 + i * 8, y: q.y }]); await P.waitForTimeout(16); } await touch('touchEnd', []); await U.wait(700); const c1 = await M.cam(); U.say('two fingers apart:', Math.round((c1.dist / c0.dist - 1) * 100) + '%', await M.at()); }
  await U.shot('end');
}, { vw: +(process.env.VW || 900), vh: +(process.env.VH || 600) });
