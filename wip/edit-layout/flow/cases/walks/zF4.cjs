// zF4: one room with one lane of 11 crates, Room details open, turned four times: the letter of the lane never lies on its pens while there is free ground behind the door wall
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF4', async (U) => {
  await U.farm(); await U.edit();
  for (const z of ['Production Zone 1', 'Isolation Zone']) { await U.tag(z, 'zone'); await U.press('Zone details: name, rooms, delete'); const b = (await U.buttons()).find((x) => /^Delete zone/.test(x)); await U.press(b.replace(/ \[.*$/, ''), 2000); }
  await U.press('Add zone', 1500); await U.at(640, 400, 2000); await U.press('Add the first room', 2000); await U.press('Add the first lane of pens', 1500); await U.press('Farrowing, open', 1200); await U.tap('[data-fl="pickt:crate"]', 1800); await U.key('Escape', 1500);
  await U.tap('[data-fl="rsz:open"]', 1500);
  const on = async () => { const q = await U.peek(() => { const f = window.__flow, r = f.flRoom(), n = f.flGeom().lanes[0], L = [...f.labels.values()].find((k) => k.kind === 'lane' && k.roomId === r.id), c = L.el.getBoundingClientRect(); return { on: !!L.shown, x: c.left + c.width / 2, y: c.top + c.height / 2, b: [n.x0, n.voff || 0, n.x1, (n.voff || 0) + n.len] }; }), b = q.b, P = [await U.pt(b[0], b[1]), await U.pt(b[2], b[1]), await U.pt(b[2], b[3]), await U.pt(b[0], b[3])]; let s = 0; P.forEach((a, i) => { const e = P[(i + 1) % 4]; s += Math.sign((e.x - a.x) * (q.y - a.y) - (e.y - a.y) * (q.x - a.x)); }); return Object.assign(q, { over: Math.abs(s) === 4, P: P.map((a) => Math.round(a.x) + ',' + Math.round(a.y)).join(' ') }); };
  for (let i = 0; i < 5; i++) { if (i) await U.tap('[data-fl^="rmturn:"]', 3500); const q = await on(); U.say(i, q); U.ok(q.on && !q.over, 'turned ' + i + ' times: the letter is beside the pens'); await U.shot('t' + i); }
});
