// round 36, dev point 11: a zone that is drawn, put down, carried by its name or pulled by a dot is held in line with the zones beside it, with the thin line that a room has
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('p11', async (U) => { const M = way(U);
  const rects = () => U.peek(() => { const c = window.__l3 || window.__flow, o = {}; c.M().zones.forEach((z) => { const r = c.rectOf('zone', z.id); o[z.name] = r && { x0: +r.x0.toFixed(3), x1: +r.x1.toFixed(3), z0: +r.z0.toFixed(3), z1: +r.z1.toFixed(3) }; }); return o; });
  // where a point of the farm (metres) lies on the screen, how many pixels a metre is
  const at = async (x, z) => { const f = await M.fr(), p = await U.peek((a) => { const c = window.__l3 || window.__flow; return c.pathScr(a[0], a[1]); }, [x, z]); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  const lines = () => U.peek(() => { const c = window.__l3 || window.__flow, el = c.upEl; return el ? el.querySelectorAll('path').length / 2 : 0; });
  const hold = async (a, b, o) => { o = o || {}; await U.page.mouse.move(a.x, a.y); await U.page.mouse.down(); await U.wait(120); const n = 12; for (let i = 1; i <= n; i++) { await U.page.mouse.move(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n); await U.wait(20); } await U.wait(300); const l = await lines(); if (o.shot) await U.shot(o.shot); if (!o.keep) { await U.page.mouse.up(); await U.wait(1200); } return l; };
  await U.farm(); await U.edit(); if (!process.env.TURNED) await U.press('Plan', 1500); await U.press('Zoom out', 700); await U.press('Zoom out', 900);
  const R0 = await rects(), A = R0['Production Zone 1'], px = Math.abs((await at(A.x0 + 1, A.z1)).x - (await at(A.x0, A.z1)).x); U.say(A, 'pixels to a metre', px.toFixed(1));
  // drawn, its left side 0.6 m from the line of the other zone
  await U.press('Add zone', 700);
  let l = await hold(await at(A.x0 + 0.6, A.z1 + 12), await at(A.x0 + 34.3, A.z1 + 36.2), { shot: 'draw' }); U.ok(l >= 1, 'drawn: the line is there (' + l + ')');
  let R = await rects(), n = Object.keys(R).find((k) => !R0[k]), Z = R[n]; U.ok(!!Z && Math.abs(Z.x0 - A.x0) < 0.011, 'drawn: its left edge stands in line: ' + JSON.stringify(Z)); U.ok(await lines() === 0, 'let go: the line is gone'); if (!Z) return;
  const whole = (v) => Math.abs(v - Math.round(v)) < 0.021; U.ok(whole(Z.x1 - Z.x0) && whole(Z.z1 - Z.z0), 'its size is in whole metres');
  await U.shot('drawn');
  // the dot at its top, up to the edge of the other zone and past it: the yard road lies between the two, so it stops at the road (round 45)
  const road = await U.peek(() => { const c = window.__l3 || window.__flow; return c.pathRoad().z + 5; });
  const dots = async () => { const f = await M.fr(); return (await U.peek(() => [...document.querySelectorAll('[data-py]')].map((e) => { const b = e.getBoundingClientRect(); return { i: +e.getAttribute('data-py'), x: b.left + b.width / 2, y: b.top + b.height / 2 }; }))).map((q) => ({ i: q.i, x: f.x + q.x * f.k, y: f.y + q.y * f.k })); };
  const pull = async (i, x, z, o) => { await U.press('Fit to the screen', 900); await U.press('Zoom out', 700); const q = (await dots()).find((d) => d.i === i); if (!q) throw new Error('no dot ' + i); const c = await rects(), r = c[n], h = [[r.x0, 0], [r.x1, 0], [0, r.z0], [0, r.z1]][i], a = await at(i < 2 ? h[0] : A.x0, i < 2 ? A.z1 + 12 : h[1]), b = await at(i < 2 ? x : A.x0, i < 2 ? A.z1 + 12 : z); return hold(q, { x: q.x + b.x - a.x, y: q.y + b.y - a.y }, o); };
  l = await pull(2, 0, A.z1 + 0.5, { shot: 'dot' }); Z = (await rects())[n]; U.ok(Math.abs(Z.z0 - road) < 0.021, 'the dot at its top pulled to the other zone: it stops at the road between them (' + Z.z0 + ', ' + road.toFixed(2) + ')'); U.ok(l >= 1, 'with the line');
  await pull(2, 0, road + 5); Z = (await rects())[n]; U.ok(Z.z0 > road + 4, 'and away again: ' + Z.z0);
  await pull(2, 0, A.z1 - 6); Z = (await rects())[n]; U.ok(Math.abs(Z.z0 - road) < 0.021, 'pulled past the road it stops at the road: ' + Z.z0);
  // Esc puts it back, Undo goes one step
  { const z0 = Z.x1; await pull(1, Z.x1 + 9, 0, { keep: true }); await U.key('Escape', 300); await U.page.mouse.up(); await U.wait(500); Z = (await rects())[n]; U.ok(Math.abs(Z.x1 - z0) < 0.011 && await lines() === 0, 'Esc while a dot is held: as it was, and no line'); }
  await pull(0, A.x0 - 3, 0); Z = (await rects())[n]; U.ok(Z.x0 < A.x0 - 2, 'its left edge pulled out: ' + Z.x0); await pull(0, A.x0 - 0.5, 0); Z = (await rects())[n]; U.ok(Math.abs(Z.x0 - A.x0) < 0.011, 'and back into line: ' + Z.x0);
  await U.key('Control+z', 900); Z = (await rects())[n]; U.ok(Z.x0 < A.x0 - 2, 'Undo: out again'); await U.key('Control+Shift+z', 900); Z = (await rects())[n]; U.ok(Math.abs(Z.x0 - A.x0) < 0.011, 'Redo: in line');
  // carried by its name
  await U.key('Escape', 700); await M.home(); const name = async () => (await U.tags('zone')).find((t) => t.text.includes(n)), carry = async (dx, dz, o) => { await U.press('Fit to the screen', 900); await U.press('Zoom out', 700); /* (away from the edge of the map, where it moves along) */ const t = await name(), g = await M.ground(t), b = await M.screen([g[0] + dx, g[1] + dz]); return hold({ x: t.x, y: t.y }, b, o); }; // (metres on the ground under the name: seen aslant a pixel is not everywhere as many metres)
  await carry(7, 9); Z = (await rects())[n]; U.ok(Z.x0 > A.x0 + 5, 'carried away: ' + JSON.stringify(Z)); const dx = A.x0 + 0.6 - Z.x0;
  l = await carry(dx, 3, { shot: 'carry' }); Z = (await rects())[n]; U.ok(Math.abs(Z.x0 - A.x0) < 0.011 && l >= 1, 'carried back to 0.6 m from the line: it stands in line (' + Z.x0 + '), with the line'); U.ok(await lines() === 0, 'and the line goes'); await U.shot('carried');
  { const was = Z.x0; await carry(9, 0, { keep: true }); await U.key('Escape', 300); await U.page.mouse.up(); await U.wait(600); Z = (await rects())[n]; U.ok(Math.abs(Z.x0 - was) < 0.011 && await lines() === 0, 'Esc while it is carried: as it was, and no line'); }
  // put down with a click
  const R1 = await rects(); await U.press('Add zone', 700); const c = await at(A.x0 + 24 + 0.6, A.z0 - 24); await U.page.mouse.move(c.x - 30, c.y); await U.page.mouse.move(c.x, c.y); await U.wait(400); l = await lines(); await U.shot('ghost'); await U.at(c.x, c.y, 1500); R = await rects(); n = Object.keys(R).find((k) => !R1[k]); Z = R[n]; U.ok(!!Z && Math.abs(Z.x0 - A.x0) < 0.011 && l >= 1, 'put down with a click 0.6 m from the line: it stands in line (' + (Z && Z.x0) + '), with the line');
  // behind the other zone there is no road: the dot at its front goes up to the edge of that zone and no farther. A gap can be left (nearer than a metre the edges join)
  if (!(await dots()).length) await U.tag(n, 'zone', 1500);
  l = await pull(3, 0, A.z0 - 0.5); Z = (await rects())[n]; U.ok(Math.abs(Z.z1 - A.z0) < 0.011, 'its front pulled to half a metre from the other zone: they touch (' + Z.z1 + ', ' + A.z0 + ')'); U.ok(l >= 1, 'with the line');
  await pull(3, 0, A.z0 - 6); Z = (await rects())[n]; U.ok(Z.z1 < A.z0 - 4, 'and away again: ' + Z.z1); await pull(3, 0, A.z0 + 6); Z = (await rects())[n]; U.ok(Math.abs(Z.z1 - A.z0) < 0.021, 'pulled past the edge it stops at the edge: ' + Z.z1);
  await pull(3, 0, A.z0 - 2); Z = (await rects())[n]; U.ok(Math.abs(A.z0 - Z.z1 - 2) < 0.3, 'a gap of 2 m can be left: ' + (A.z0 - Z.z1).toFixed(2)); await U.shot('behind');
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
