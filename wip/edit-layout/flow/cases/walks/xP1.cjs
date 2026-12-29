// xP1.cjs (P1): Swap left and right gives the mirror image, part for part: drinkers beside a gate, a crate's nipple, the hinges of the gates. Swapped twice, or undone, the pen is as it was
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('xP1', async (U) => {
  const st = async () => { const e = await P.ed(U); return JSON.stringify([e.w, e.l, e.parts]); }, hinges = () => U.peek(() => { const f = window.__flow, e = f.FL.ed, g = f.flE.group.position, out = []; e.parts.forEach((p, i) => { if (p.kind !== 'gate') return; const o = f.flEdObj(i); let c = null; o.traverse((m) => { if (m.isMesh && m.material === f.kit2.M.dark && !c) { c = new f.T.Vector3(); m.getWorldPosition(c); } }); if (c) out.push([Math.round((c.x - g.x) * 100), Math.round((c.z - g.z) * 100)]); }); return out; });
  const swap = async (t) => {
    const a = await P.drawn(U), h = await hinges(), s0 = await st(); await U.shot(t + '_before'); await U.tap('[data-fl="ed:mirror"]', 900); const b = await P.drawn(U), h2 = await hinges(); await U.shot(t + '_after');
    const off = a.map((p, i) => (p.box && b[i].box ? Math.max(Math.abs(p.box[0] + b[i].box[2]), Math.abs(p.box[2] + b[i].box[0]), Math.abs(p.box[1] - b[i].box[1])) : 0)), w = off.indexOf(Math.max(...off));
    U.ok(Math.max(...off) <= 2, t + ': every part is where its mirror image is, at most ' + off[w] + ' cm off (' + a[w].k + ' ' + a[w].at + ')');
    U.ok(h.every((q, i) => Math.abs(q[0] + h2[i][0]) <= 2 && Math.abs(q[1] - h2[i][1]) <= 2), t + ': the hinges of the gates too: ' + JSON.stringify(h) + ' > ' + JSON.stringify(h2));
    await U.tap('[data-fl="ed:mirror"]', 900); U.ok((await st()) === s0, t + ': swapped twice it is as it was'); await U.key('Meta+z', 600); await U.key('Meta+z', 600); U.ok((await st()) === s0, t + ': and undone too');
  };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'gstalls');
  const e = await P.ed(U); await P.add(U, 'gate', e.w / 2 - 2, 20); await U.key('Escape', 500); await swap('drinkers');
  await U.key('Escape', 500); await U.press('Home', 1800); await P.open(U, 'Room 1', 'A'); await swap('crate');
});
