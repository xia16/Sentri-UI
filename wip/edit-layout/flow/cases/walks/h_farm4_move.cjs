// round 34, third pass: a room pulled a little (6 px, held as a hand holds what it moves) moves that little; any width of a corridor can be left, to 10 cm, and what the
// line says while the room is held is what it has when it is let go. A quick click that slips by 6 px still opens the room (see f04)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), fs = require('fs'), FARM = process.env.FLOW + '/cases/farms/two-wings.json';
walk('h_farm4_move', async (U) => {
  const P = U.page, src = JSON.parse(fs.readFileSync(FARM, 'utf8')), doc = src.doc || src; await U.farm(); await U.edit();
  await U.peek((d) => { const f = window.__flow, M = f.M(), pick = (n) => d.rooms.find((r) => r.name === n), a = pick('Farrowing 1'), b = pick('Farrowing 2'), c = pick('Boars'); [[a, 0, 0], [b, 950, 0], [c, 0, 2400]].forEach((q) => { q[0].at = { x: q[1], z: q[2] }; delete q[0].zone; });
    Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d, { zones: [], sections: [], rooms: [a, b, c], paths: [] }); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, doc);
  await U.wait(1200); await U.press('Plan', 1500);
  const st = () => U.peek(() => { const f = window.__flow, R = f.M().rooms, a = f.fp(R[0]), c = f.fp(R[2]), q = f.pathScr((c.x0 + c.x1) / 2 + 2.5, c.z1 - 4), s = document.querySelector('[data-seatline]'); return { gap: Math.round((c.z0 - a.z1) * 100), x: Math.round(c.x0 * 100), px: f.pathPxM(c.x0, c.z0), p: { x: q.x, y: q.y }, say: s ? s.innerText.trim() : '', view: f.ui().view }; });
  const fr = async () => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.peek(() => innerWidth); return { x: b.x, y: b.y, k: b.width / w }; };
  const pull = async (dy, shot) => { const F = await fr(), s = await st(), x = F.x + s.p.x * F.k, y = F.y + s.p.y * F.k; U.drags++; await P.mouse.move(x, y, { steps: 3 }); await P.mouse.down(); await P.waitForTimeout(220); for (let i = 1; i <= 14; i++) { await P.mouse.move(x, y + dy * i / 14); await P.waitForTimeout(18); } await P.waitForTimeout(250); const h = await st(); if (shot) await U.shot(shot); await P.mouse.up(); await U.wait(900); return h; };
  let a = await st(); U.say('px to a metre', Math.round(a.px * 10) / 10, 'gap', a.gap); let h = await pull(-6, 'six'), b = await st();
  U.ok(b.view === 'farm' && b.gap < a.gap - 15 && b.gap > a.gap - 60, 'pulled up by 6 px the room moves by that: ' + a.gap + ' > ' + b.gap + ' cm (' + b.view + ')');
  if (b.view !== 'farm') { await U.key('Escape', 1200); await U.key('Escape', 1200); await U.wait(800); }
  const cor = [];
  for (const want of [170, 230, 180, 240, 190, 250, 210, 130]) { a = await st(); if (Math.abs(a.gap - want) < 5) { cor.push(want); continue; } h = await pull((want - a.gap) / 100 * a.px, want === 240 ? 'held240' : ''); b = await st(); const m = /([\d.]+) m from/.exec(h.say), said = m ? Math.round(+m[1] * 100) : -1; U.ok(Math.abs(b.gap - want) <= 6, 'a corridor of ' + want / 100 + ' m can be left: ' + b.gap + ' cm'); U.ok(said === b.gap, 'and the line said so: "' + h.say + '"'); if (b.view !== 'farm') { await U.key('Escape', 1200); await U.key('Escape', 1200); } }
  const F = await fr(), s = await st(), at = JSON.stringify([s.gap, s.x]), x = F.x + s.p.x * F.k, y = F.y + s.p.y * F.k; await U.shot('end');
  await P.mouse.move(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.move(x + 3, y + 1); await P.mouse.move(x + 6, y + 1); await P.waitForTimeout(60); await P.mouse.up(); await U.wait(1500); const e = await st(); U.ok(e.view === 'room' && JSON.stringify([e.gap, e.x]) === at, 'a quick click that slips by 6 px opens the room and does not move it');
});
