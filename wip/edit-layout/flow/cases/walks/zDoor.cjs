// zDoor: a room is turned, Undo is pressed on the farm, and the room is opened again: the name of its main door is there, with its edge to touch, and the door can be dragged by it. Plan and 3D, with a path at the door
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zDoor', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), m = (b) => (b.x0 + b.x1) / 2, home = async () => { await H.home(); await U.press('Fit to the screen', 900); };
  const door = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), L = [...f.labels.values()].find((q) => q.kind === 'door' && q.roomId === r.id); return L ? { on: !!L.shown, h: L.el.offsetHeight, x: Math.round(L.sx), y: Math.round(L.sy), u: f.flGeom().doors[0].u } : null; });
  const see = async (w) => { const d = await door(); U.say(w, d); U.ok(!!d && d.on, w + ': the name of the main door is there'); U.ok(!!d && d.h >= 44, w + ': it has its edge to touch'); await U.shot(w.replace(/\W+/g, '_')); return d; };
  await U.farm(); await U.edit(); await U.press('Plan', 1500); const b1 = await H.box('Gestation 1'), b2 = await H.box('Gestation 2');
  await H.draw([[m(b1), b1.z1 + 0.3], [m(b1), 5], [m(b2), 5], [m(b2), b2.z1 + 0.3]]); await U.key('Escape', 900); await home();
  await U.tag('Gestation 2', 'room', 1800); await U.press('Room details', 900); await U.press('Turn the room', 1300); await see('turned'); await H.home(); await U.key('Meta+z', 1300); await home();
  await U.tag('Gestation 2', 'room', 2000); const d0 = await see('Plan after Undo'); await U.press('3D', 1800); await see('3D after Undo'); await U.press('Plan', 1800);
  const t = (await U.tags('door'))[0]; if (!U.ok(!!t, 'the name can be taken hold of')) return; await U.drag(t, { x: t.x + 60, y: t.y }, { hold: 200, steps: 20, ms: 1500 }); const d1 = await door(); U.ok(d1 && d0 && d1.u !== d0.u, 'the door is dragged by its name: ' + (d0 && d0.u) + ' -> ' + (d1 && d1.u)); await U.shot('dragged');
}, { vw: 1280, vh: 720 });
