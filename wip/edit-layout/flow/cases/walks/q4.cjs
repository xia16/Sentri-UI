// a drawn path runs past the doors of a row. A room of it is dragged back, turned, or the path is dragged away: every door stays on a path, by a few steps that are laid in the same Undo step and go when the room is back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q4', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), L = require('../../tools/farmlib.cjs').lib(U), P = U.page; await U.farm(); await U.edit(); await U.press('Plan', 1200);
  const doc = () => U.peek(() => JSON.stringify([window.__flow.pathDoc(), window.__flow.M().rooms.map((r) => [r.id, r.at, r.rot || 0])]));
  // which rooms have a door on a path (as the walking order reads it), and the short pieces; the pieces through a room
  const on = () => U.peek(() => { const f = window.__flow, W = f.pathDoc().map((p) => ({ pts: f.pathPts(p), w: f.pathWm(p) })), out = new Set(); f.E.doorSites(f.M()).forEach((s) => { if (f.pathOnOne({ x: s.x / 100, z: s.z / 100 }, W)) out.add(f.roomById(s.room).name); }); return [...out]; }), pieces = async () => (await H.paths()).slice(1);
  let row = [];
  const all = async (say, n) => { const o = await on(), p = await pieces(), thru = (await Promise.all(p.map(H.inside))).filter((v) => v > 0.3); await U.shot(say.replace(/\W+/g, '_')); U.ok(row.every((r) => o.indexOf(r) >= 0), say + ': every door is on a path' + (row.every((r) => o.indexOf(r) >= 0) ? '' : ', not ' + row.filter((r) => o.indexOf(r) < 0).join(' and '))); if (n != null) U.ok(p.length === n && !thru.length, say + ': ' + p.length + ' joining pieces, ' + n + ' wanted, none through a room'); };
  U.say(JSON.stringify(await H.draw([[64, 0.95], [110, 0.95]]))); for (let i = 0; i < 3; i++) await U.key('Escape', 300); row = await on(); U.ok(row.length >= 3 && row.indexOf('Farrowing Room 2') >= 0, 'it runs past the doors of ' + row.join(', ')); await all('drawn', 0); const d0 = await doc();
  const drag = async (n, dx, dz) => { const b = await H.box(n); await L.drag(Object.assign({}, b), dx, dz); await U.wait(900); };
  await drag('Farrowing Room 2', 0, -5); U.ok((await doc()) !== d0, 'Farrowing Room 2 dragged 5 m back'); await all('Farrowing Room 2 back', 1);
  await U.key('ControlOrMeta+z', 900); U.ok((await doc()) === d0, 'one Undo takes back the room and the piece'); await U.key('ControlOrMeta+Shift+z', 900); await all('Redo', 1); await drag('Farrowing Room 2', 0, 5); await all('Farrowing Room 2 where it was', 0); while ((await doc()) !== d0) { await U.key('ControlOrMeta+z', 700); if (U.keys > 60) break; }
  // turned round: its door is at the back
  { const b = await H.box('Farrowing Room 2'); await H.click(await H.scr((b.x0 + b.x1) / 2, b.z0 * 0.75 + b.z1 * 0.25), 1500); await U.press('Room details', 800); await U.press('Turn the room', 1200); await H.home(); await U.press('Fit to the screen', 1200); } await all('Farrowing Room 2 turned round', 1);
  for (let i = 0; i < 6 && (await doc()) !== d0; i++) await U.key('ControlOrMeta+z', 700); U.ok((await doc()) === d0, 'Undo'); await U.press('Fit to the screen', 1200);
  // the path itself is dragged away, and back
  const pull = async (dz) => { const z = (await H.paths())[0].pts[0][1], a = await H.scr(73, z), b = await H.scr(73, z + dz); U.drags++; await P.mouse.move(a.x - 8, a.y); await P.mouse.move(a.x, a.y, { steps: 3 }); await U.wait(200); await P.mouse.down(); await U.wait(300); await P.mouse.move(b.x, b.y, { steps: 12 }); await U.wait(250); await P.mouse.up(); await U.wait(900); };
  await pull(5); await all('the path dragged 5 m away'); U.ok((await pieces()).length >= 2, 'by ' + (await pieces()).length + ' joining pieces'); for (let i = 0; i < 3; i++) await U.key('Escape', 300); await U.key('ControlOrMeta+z', 900); U.ok((await doc()) === d0, 'one Undo'); await U.key('ControlOrMeta+Shift+z', 900); await pull(-5); await all('the path dragged back', 0);
});
