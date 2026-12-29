// D27 touch: two fingers zoom the map wherever the first of them came down: on pens, a lane's letter, a door, a device, a wall, a path, the name of a zone. Nothing is picked, moved, placed or opened by it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD27b', async (U) => {
  await U.farm(); await U.edit(); const T = await require('../touch_hand.cjs')(U), H = require('../rooms_hand.cjs')(U); await U.press('Plan', 1500);
  const st = () => U.peek(() => { const f = window.__flow, u = f.ui(), F = f.FL || {}; return { d: f.cam.dist, doc: JSON.stringify([f.M().rooms.map((r) => Object.assign({}, r, { base: 0 })), f.M().zones, f.pathDoc().map((p) => p.pts)]), st: JSON.stringify([u.view, u.zoneId, u.secId, u.roomId, u.tool, u.selIds, F.sel, F.pk && [F.pk.k, F.pk.i, F.pk.id], F.add, F.addDev, F.pull, F.msg, f.pathSel || '', !!f.pathDrag, f.pathDraw && f.pathDraw.pts.length, !!F.gd, !!F.mv, F.ed && [F.ed.parts.length, F.ed.sel, F.ed.drag && F.ed.drag.kind], F.xw && F.xw.lane]) }; });
  // a: where the first finger comes down
  const zoom = async (name, a, k) => { const b = { x: a.x + (a.x > 700 ? -110 : 110), y: a.y + 20 }, s0 = await st(); await T.pinch(a, b, k || 1.5, { late: 60 }); const s1 = await st(); U.ok(s1.d < s0.d * 0.85, name + ': the map is zoomed (' + (s0.d / s1.d).toFixed(2) + ')'); U.ok(s1.doc === s0.doc, name + ': nothing moved'); U.ok(s1.st === s0.st, name + ': nothing picked or opened' + (s1.st === s0.st ? '' : ' ' + s0.st + ' > ' + s1.st)); if (s1.st !== s0.st || s1.d >= s0.d * 0.85) await U.shot(name.replace(/\W+/g, '_')); return s1; };
  const fit = async () => { await U.press('Fit to the screen', 1200); };
  await zoom('room name', (await U.tags('room')).find((q) => q.text === 'Gestation 3')); await fit(); await zoom('zone name', (await U.tags('zone'))[0]); await fit(); const sc = (await U.tags('sec'))[0]; if (sc) { await zoom('section name', sc); await fit(); }
  await U.tag('Gestation 2', 'room', 2500); await U.shot('room');
  await zoom('pens', await U.pt(500, 900)); await fit(); await zoom('letter', (await U.tags('lane')).find((q) => q.text === 'B')); await fit(); await zoom('door', (await U.tags('door'))[0]); await fit();
  const V = await U.tags('device'); for (const i of [0, V.length - 1]) { await zoom('device ' + i, V[i]); await fit(); }
  // a lane is picked: its pens, then a wall
  const L = (await U.tags('lane')).find((q) => q.text === 'B'); await T.tap(L, 1500); U.ok(JSON.parse((await st()).st)[6], 'a tap on the letter still picks the lane'); await zoom('picked pens', await U.pt(300, 1500)); await fit(); await U.key('Escape', 900);
  // while something is being placed
  await U.press('Add door', 900); await zoom('Add door', await U.pt(500, 900)); await fit(); await U.key('Escape', 800);
  await U.press('Add device', 900); await U.press('Ventilation fan', 900); await zoom('a device for a wall', await U.pt(500, 900)); await fit(); await U.key('Escape', 800); await U.key('Escape', 800);
  await U.press('Add device', 900); await U.press('Camera', 900); await zoom('a device for the room', await U.pt(500, 900)); await fit(); await U.key('Escape', 800); await U.key('Escape', 800);
  await U.press('Add device', 900); await U.press('Feed line', 900); await zoom('a device for pens', await U.pt(300, 900)); await fit(); await U.key('Escape', 800); await U.key('Escape', 800);
  // one finger goes on as before
  const D = (await U.tags('door'))[0]; await T.tap(D, 1300); U.ok(/door/i.test(await U.panel() || ''), 'a tap on the door opens its card'); await U.shot('door_card');
});
