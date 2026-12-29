// E26, E31: a pen's number stands inside its room: a lane across by the door with the walkway closed, and in Plan with a feed or water line that begins at the first pens
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE26', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500);
  // every number that is shown: how far outside the walls it stands (px), and how far off its own pen
  const see = () => U.peek(() => { const f = window.__flow, u = f.ui(), rm = f.flRm(), g = f.flGeom(), w = f.E.cornersOf(rm.r, g).map((c) => f.flScr(rm, c[0], c[1])), o = [], n = [], far = [];
    f.labels.forEach((L) => { if (L.kind !== 'pen' || L.roomId !== u.roomId || !L.vis || !L.shown || !L.pen) return; n.push(L.pen.code); const h = f.flS(L.pos.clone()), q = L.pen, e = [[q.sx / 2, 0], [0, q.sz / 2]].map((k) => f.flS(f.wpos(rm, q.x + k[0], f.Y.YF + 0.3, q.z + k[1]).clone())), half = Math.max(...e.map((k) => Math.hypot(k.x - h.x, k.y - h.y))), off = Math.hypot(L.sx - h.x, L.sy - h.y); if (off > half + 44) far.push(L.pen.code + ' ' + Math.round(off)); if (f.inPoly(w.map((s) => [s.x, s.y]), L.sx, L.sy)) return; const d = Math.min(...w.map((a, i) => { const b = w[(i + 1) % w.length], dx = b.x - a.x, dy = b.y - a.y, k = Math.min(1, Math.max(0, ((L.sx - a.x) * dx + (L.sy - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * k - L.sx, a.y + dy * k - L.sy); })); if (d > 15) o.push(L.pen.code + ' ' + Math.round(d)); }); return { out: o, far: far, n: n.sort().join(' ') }; });
  const ask = async (t) => { const s = await see(); await U.shot(t.replace(/[^A-Za-z0-9]+/g, '_')); U.say(t, s.n); U.ok(!s.out.length, t + ': no number outside the walls ' + s.out.join(', ')); U.ok(!s.far.length, t + ': every number by its own pen ' + s.far.join(', ')); return s; };
  await ask('as it is');
  await U.press('Add lane', 1200); await U.tap('[data-fl="endrow:door"]', 1400); await U.press('Gestation stall', 1200); await U.key('Escape', 900); if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 900);
  const a = await ask('lane across'); U.ok(/\bF1\b/.test(a.n) && /\bF28\b/.test(a.n), 'the first and the last number of the new lane show');
  const p = await U.pt(300, 95); await U.at(p.x, p.y, 1200); await U.press('Delete walkway', 2500); const b = await ask('walkway closed'); U.ok(/\bF1\b/.test(b.n), 'F1 shows');
  // in Plan, first with the new lane still empty (the room is longer: a number has space below the lanes), then as the room was
  await U.tap('[data-fl="undo"]', 1200); await U.tap('[data-fl="undo"]', 1200);
  await U.press('Plan', 1500); const at = (c) => U.peek((c) => window.__flow.flPenScreen(c), c);
  for (const turn of [0, 1]) {
    if (turn) { await U.tap('[data-fl="undo"]', 1500); await U.press('Fit to the screen', 1200); }
    for (const [kind, x, y] of [['feeder', 'A5', 'A41'], ['feeder', 'A4', 'A10'], ['water', 'C5', 'C30']]) { const P = await at(x), Q = await at(y); await U.press('Add device', 800); await U.tap('[data-fl="devk:' + kind + '"]', 900); await U.drag(P, Q, { hold: 150 }); await U.wait(1200); await ask('plan ' + turn + ' ' + kind + ' ' + x); await U.key('Escape', 900); await U.tap('[data-fl="undo"]', 900); }
  }
  await ask('plan as it was');
});
