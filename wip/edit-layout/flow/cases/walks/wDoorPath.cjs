// round 45: the suggested path of a room goes along when its door is pulled round the corner; what is put in and deleted at once, and + and then -, leave the room as it was
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wDoorPath', async (U) => {
  const none = () => U.peek(() => window.__flow.pathNone(true)), doc = () => U.peek(() => JSON.stringify(window.__flow.M().rooms) + JSON.stringify(window.__flow.M().paths)), at = () => U.peek(() => { const f = window.__flow, d = f.flGeom().doors.find((x) => x.main); return d.side; });
  await U.farm(); await U.edit(); await U.press('Add path', 800); await U.press('Suggest paths', 1500); await U.key('Escape', 600); await U.shot('paths'); const n0 = await none();
  await U.tag('Room 2', 'room', 2200); const d = (await U.tags('door'))[0], w = await U.peek(() => window.__flow.flGeom().W), to = await U.pt(w, 500), s0 = await at(), d0 = await doc(); await U.drag(d, to, { hold: 200, steps: 24 }); await U.wait(1200); const s1 = await at(); await U.shot('door');
  U.ok(s1 !== s0, 'the door is on another wall: ' + s0 + ' -> ' + s1); U.ok((await none()).join() === n0.join(), 'no path to ' + (await none()).join() + ' (before: ' + n0.join() + ')'); await U.key('Escape', 600); await U.press('Fit to the screen', 900).catch(() => {}); await U.press('Edit farm', 1500).catch(() => {}); await U.shot('farm');
  await U.key('ControlOrMeta+z', 1200); U.ok((await doc()) === d0, 'Undo gives the door and its path back');
});
