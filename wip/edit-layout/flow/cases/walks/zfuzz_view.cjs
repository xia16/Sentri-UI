// fuzz: in View nothing of the layout moves. After Done inside a room its main door could still be dragged to another wall
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zfuzz_view', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const J = () => U.peek(() => JSON.stringify(window.__flow.M().rooms));
  await U.farm(); await U.edit(); await U.tag('Quarantine 1', 'room', 2400); await U.press('Done', 2400); await U.shot('1view'); const j0 = await J();
  const at = () => U.peek(() => { const f = window.__flow, L = [...f.labels.values()].find((l) => l.kind === 'door' && l.roomId === f.ui().roomId), b = L && L.el.getBoundingClientRect(), rm = f.rooms.find((x) => x.id === f.ui().roomId), p = f.flDoorXZ && rm && f.flDoorXZ(rm, 0), s = p && f.pathScr(p.x / 100, p.z / 100); return { vm: f.ui().vm, tag: b && b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null, door: s && { x: s.x, y: s.y } }; });
  const a = await at(); U.say('where', a); U.ok(a.vm === 'view', 'it is View');
  for (const k of ['tag', 'door']) { const p = (await at())[k]; if (!p) { U.say('no ' + k); continue; } await U.drag(p, { x: p.x + 160, y: p.y - 120 }, { ms: 1200 }); await U.shot('2' + k); U.ok((await J()) === j0, 'the ' + k + ' was dragged in View and the room is as it was'); }
});
