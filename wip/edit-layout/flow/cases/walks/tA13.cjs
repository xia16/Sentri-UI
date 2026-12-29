// A room that is moved a little keeps the side its door is on; one that is taken over its corridor still turns to it (round 38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA13', async (U) => {
  const R = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === n), q = f.fp(r); return { face: f.flFacing(r), x: q.x0, z: q.z0, cx: (q.x0 + q.x1) / 2, cz: (q.z0 + q.z1) / 2, past: f.hist.past.length }; }, n);
  const scr = async (x, z) => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth), k = b.width / w, p = await U.peek((a) => { const q = window.__flow.pathScr(a[0], a[1]); return { x: q.x, y: q.y }; }, [x, z]); return { x: b.x + p.x * k, y: b.y + p.y * k }; };
  const move = async (n, dx, dz) => { await U.hover({ x: 480, y: 800 }, 500); const r = await R(n), a = await scr(r.cx, r.cz), b = await scr(r.cx + dx, r.cz + dz), t = (await U.tags('room')).find((q) => q.text === n), p = { x: t.x - t.w / 2 + 12, y: t.y }; await U.drag(p, { x: p.x + b.x - a.x, y: p.y + b.y - a.y }, { hold: 150, ms: 1500 }); };
  await U.farm(); await U.edit(); const s0 = await R('Sick room');
  for (const [dx, dz, w] of [[0, 1, '1 m down'], [0, 2.5, '2.5 m down'], [0.8, 1, 'down and to the right']]) {
    await move('Sick room', dx, dz); const s = await R('Sick room'); if (dz === 1 && !dx) await U.shot('1down');
    U.ok(s.z - s0.z > 0.5, 'Sick room was moved ' + w + ': ' + (s.z - s0.z).toFixed(1) + ' m'); U.ok(s.face === s0.face, 'its door is on the side it was (' + s.face + ')'); await U.key('ControlOrMeta+z', 1000);
  }
  // Redo and Undo keep it as well
  await move('Sick room', 0, 1); await U.key('ControlOrMeta+z', 900); U.ok(Math.abs((await R('Sick room')).z - s0.z) < 0.01, 'Undo: back at its place'); await U.key('ControlOrMeta+Shift+z', 900); U.ok((await R('Sick room')).face === s0.face, 'Redo: the door on its side'); await U.key('ControlOrMeta+z', 900);
  // turned by hand first: a small move leaves it as it was turned
  await U.tag('Sick room', 'room', 2300); await U.tap('[data-fl="rsz:open"]', 800); await U.press('Turn the room', 1400); for (let i = 0; i < 4 && !(await U.find('Add zone')); i++) await U.key('Escape', 1300);
  const t0 = await R('Sick room'); U.ok(t0.face !== s0.face, 'turned by hand'); await move('Sick room', 0, 1); U.ok((await R('Sick room')).face === t0.face, '1 m down: as it was turned'); await U.key('ControlOrMeta+z', 1000); await move('Sick room', 1, 0); U.ok((await R('Sick room')).face === t0.face, '1 m right: as it was turned'); await U.shot('2turned');
  // taken over the corridor its door is on: it turns to it
  await U.key('ControlOrMeta+z', 900); const g0 = await R('Gestation 3'); await move('Gestation 3', 0, 40); const g1 = await R('Gestation 3'); await U.shot('3over'); U.ok(g1.z - g0.z > 20 && g1.face === (g0.face + 2) % 4, 'Gestation 3 taken past the Sick room turns its door to it');
});
