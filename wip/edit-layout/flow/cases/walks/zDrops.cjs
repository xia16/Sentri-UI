// round 42, left over from round 41: drop feeders that share a wall go to another wall, and the line says that; a drinker whose place is typed where there is no room makes no step
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zDrops', async (U) => {
  const st = () => U.peek(() => { const e = window.__flow.FL.ed, p = e.sel != null ? e.parts[e.sel] : null, g = document.querySelector('[data-guide]'); return { k: p && p.kind, at: p && p.at, pos: p && p.pos, steps: e.hist.length, fut: e.fut.length, msg: e.msg, line: g ? g.innerText.trim() : '' }; });
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'custom');
  await P.add(U, 'feeder', -146, 0); await U.tap('[data-fl="ed:kind:drop"]', 900); let s = await st(); U.ok(/another place/.test(s.line), 'one drop feeder: ' + s.line); await P.set(U, 'eddn', 3); await U.wait(2500); s = await st(); await U.shot('three'); U.ok(s.line === 'Drag it to another wall', 'three of them: ' + s.line);
  const at = async (i) => { const p = await U.peek((i) => { const f = window.__flow, u = f.flEdObj(f.FL.ed.sel).children.filter((k) => !k.isMesh)[i], b = new f.T.Box3().setFromObject(u), g = f.flE.group.position; return { x: (b.min.x + b.max.x) / 2 * 100 - g.x * 100, z: (b.min.z + b.max.z) / 2 * 100 - g.z * 100, y: b.min.y + 0.1 }; }, i); return p; };
  let p = await at(1); const h0 = s.steps; await U.drag(await P.pt(U, p.x, p.z, p.y), await P.pt(U, p.x, p.z + 60, p.y), { hold: 200 }); s = await st(); await U.shot('along'); U.ok(s.steps === h0 && s.at === 'left', 'dragged along its wall: no step ' + JSON.stringify(s));
  p = await at(1); await U.drag(await P.pt(U, p.x, p.z, p.y), await P.pt(U, 0, -196, 0.3), { hold: 200 }); s = await st(); await U.shot('other'); U.ok(s.steps === h0 + 1 && s.at === 'back', 'dragged to the back wall: ' + JSON.stringify(s));
  while ((await st()).steps) await U.tap('[data-fl="ed:undo"]', 500); if (await U.has('[data-fl="ed:keep"]')) await U.tap('[data-fl="ed:keep"]', 500);
  // a trough over most of a wall and a drinker beside it: every place along the wall is typed in turn
  await P.add(U, 'feeder', -146, 0); await P.set(U, 'edp-l', 330); await U.tap('[data-fl="ed:keep"]', 600); await P.add(U, 'drinker', -146, 190); s = await st(); await U.shot('beside'); U.say(s); const v0 = await (async () => { if (!(await U.has('[data-fl-in="edp-pz"]'))) await U.tap('[data-fl="ed:exact"]', 700); return P.val(U, 'edp-pz'); })(); let none = 0;
  for (const v of [2, 2.5, 1, 1.3, 3]) { const a = await st(), d0 = JSON.stringify((await P.drawn(U)).pop()), t0 = await P.val(U, 'edp-pz'); await P.set(U, 'edp-pz', v); const b = await st(), d1 = JSON.stringify((await P.drawn(U)).pop()); U.say(v, t0, await P.val(U, 'edp-pz'), b); if (d0 === d1) { none++; U.ok(b.steps === a.steps && b.msg === 'No room for it there', 'typed ' + v + ', it stands where it stood: no step, the line says ' + b.msg); if (none === 1) await U.shot('noroom'); } else U.ok(b.steps === a.steps + 1, 'typed ' + v + ': moved, one step'); await U.wait(2500); }
  U.ok(none > 0, 'at least one place has no room (' + none + '), it stood at ' + v0);
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
