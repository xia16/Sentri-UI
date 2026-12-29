// S6: a space alone in its lane is dragged along the room as far as there is free floor, and so is a lane with one short group of pens. The room grows by itself (Nursery 2)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes_lib.cjs');
walk('qS6', async (U) => {
  const at = (i) => U.peek((i) => { const f = window.__flow, g = f.flGeom(), L = g.lanes[i]; if (!L || !L.runs.length) return null; const q = f.Dv().room[f.flRoom().id], s = (q.spaces || [])[0], p = q.pens.filter((x) => x.code.replace(/\d+$/, '') === L.name); const z = p.length ? [Math.min(...p.map((x) => x.v)), Math.max(...p.map((x) => x.v))] : s ? [s.v, s.v] : null; return z ? { u: Math.round(p.length ? p[0].u : s.u), v: Math.round(z[0]), v1: Math.round(z[1]), L: g.L } : null; }, i);
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2600);
  await U.press('Add space', 900); await U.tap('[data-fl="spot:1:right"]', 1200); await U.key('Enter', 600); const a = await at(2), n0 = await U.peek(() => window.__flow.hist.past.length); U.say(K.brief(await K.st(U)), a);
  let p = await U.pt(a.u, a.v), q = await U.pt(a.u, a.v + 900); await U.drag(p, q, { mid: 'mid', steps: 24, hold: 200 }); const b = await at(2); await U.shot('along'); U.ok(b.v > a.v + 700, 'the space went ' + (b.v - a.v) + ' cm along the room, asked 900'); U.ok(b.L === a.L, 'the room keeps its length');
  await U.key('Meta+z', 900); U.ok(JSON.stringify(await at(2)) === JSON.stringify(a), 'Undo: one step back'); await U.key('Meta+Shift+z', 900); U.ok((await at(2)).v === b.v, 'Redo');
  // on to the far end: it stops at the wall, inside the room
  p = await U.pt(b.u, b.v); q = await U.pt(b.u, a.L + 400); await U.drag(p, q, { steps: 24, hold: 200 }); const c = await at(2), s = await K.st(U); await U.shot('end'); await U.wait(600); U.say('to the far end', c, K.brief(s)); U.ok(c.v > b.v + 300 && c.v < c.L, 'it stands at the far end, inside the room');
  p = await U.pt(c.u, c.v); q = await U.pt(c.u, a.v); await U.drag(p, q, { steps: 24, hold: 200 }); const d = await at(2); U.say('back by the door', d); U.ok(Math.abs(d.v - a.v) < 60, 'and back'); U.say(await U.peek(() => window.__flow.FL.msg || ''), 'steps', (await U.peek(() => window.__flow.hist.past.length)) - n0);
});
