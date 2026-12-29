// A lane grows by six stalls and then by nine more: the room beyond the next one is pushed by the second step only. One stall fewer again: that room comes nearer or stays, it never goes further off (it went on, without a word, by all the room had grown)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), { lib } = require(process.env.FLOW + '/tools/farmlib.cjs');
walk('wStepBack', async (U) => { const L = lib(U); await L.empty(); const at = async (n) => (await L.rooms()).find((r) => r.name === n), PENS = 'Gestation stall';
  await L.room(0, 0, 'Sows', [[PENS, 36]], { first: true, face: 'left' }); const s = await at('Sows'); await L.room(s.x1 + 8, 0, 'Near', [], { w: 5, l: 6 }); await L.room(s.x1 + 22, 0, 'Far', [], { w: 5, l: 6 }); await L.fit();
  const put = async (n, x, z) => { for (let k = 0; k < 3; k++) { const r = await at(n), dx = x - r.x0, dz = z - r.z0; if (Math.hypot(dx, dz) < 0.3) return; await L.drag(r, dx, dz); } };
  const a = await at('Sows'), up = a.z1 - a.z0 > a.x1 - a.x0; U.say(up, a); await put('Near', a.x1 + 1.5, a.z0 + 0.5); const b = await at('Near'); await put('Far', b.x1 + 4.5, b.z0); await U.shot('row'); const R0 = await L.rooms(); U.say(R0);
  await U.tag('Sows', 'room', 1500); await U.tag('A', 'lane', 900); const n = async (v) => { await L.field('rn:0', v); await U.wait(500); return [await at('Sows'), await at('Near'), await at('Far')]; };
  const g1 = await n(36 + 6); U.say(g1); await U.shot('first'); const g2 = await n(36 + 15); U.say(g2, (await U.state()).msg); await U.shot('second'); await U.tap('[data-fl="nminus:0"]', 900); const g3 = [await at('Sows'), await at('Near'), await at('Far')]; U.say(g3); await U.shot('fewer');
  const d = (p, q) => Math.hypot(p.x0 - q.x0, p.z0 - q.z0), f0 = R0.find((r) => r.name === 'Far'), n0 = R0.find((r) => r.name === 'Near'); U.ok(d(g2[2], f0) > 0.5 && d(g1[2], f0) < 0.05, 'the far room is pushed by the second step only: ' + d(g1[2], f0).toFixed(2) + ', ' + d(g2[2], f0).toFixed(2));
  U.ok(d(g3[2], f0) <= d(g2[2], f0) + 0.02, 'one fewer: it does not go further off: ' + d(g3[2], f0).toFixed(2)); U.ok(d(g3[1], n0) <= d(g2[1], n0) + 0.02, 'nor does the near one');
  await n(36); const g4 = await L.rooms(); U.ok(g4.every((r) => d(r, R0.find((q) => q.id === r.id)) < 0.05), 'as many as at first: all stand where they stood'); await U.shot('back');
  await n(36 + 15); await U.key('Meta+z', 900); U.ok((await L.rooms()).every((r) => d(r, R0.find((q) => q.id === r.id)) < 0.05), 'Undo of the typed numbers: they stand there too');
});
