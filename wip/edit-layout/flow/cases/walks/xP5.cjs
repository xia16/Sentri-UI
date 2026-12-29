// xP5.cjs (P5): a hand that trembles at the edge of a step does not make the pen or a part flip between two places; a real pull goes on
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('xP5', async (U) => {
  const m = U.page.mouse, look = () => U.peek(() => { const f = window.__flow, e = f.FL.ed, p = e.drag && e.drag.parts ? e.drag.parts[e.drag.parts.length - 1] : null; return JSON.stringify([e.w, e.l, p ? p.opt : e.parts.map((q) => q.opt)]); });
  // goes on one step after the other until the first change, then to and fro there by 1.5 cm either side
  const shake = async (from, to, len) => { await m.move(from.x, from.y); await m.down(); await U.wait(200); const at = (c) => ({ x: from.x + (to.x - from.x) * c / len, y: from.y + (to.y - from.y) * c / len }), go = async (c) => { const q = at(c); await m.move(q.x, q.y); await U.wait(60); return look(); }; for (let c = 0; c <= 24; c += 2) await go(c); let was = await go(24), c = 24; while (c < 60) { c += 0.5; const v = await go(c); if (v !== was) break; } let n = 0; was = await look(); for (let k = 0; k < 16; k++) { const v = await go(c + (k % 2 ? 1.2 : -1.2)); if (v !== was) n++; was = v; } const far = await go(c + 40); return { n: n, on: far !== was }; };
  await P.open(U, 'Sick room', 'A'); let e = await P.ed(U); const d = await U.peek(() => { const f = window.__flow, q = f.flEdDots(f.FL.ed).find((v) => v.id === 'pen:r'); return [q.x, q.z]; });
  let r = await shake(await P.pt(U, d[0], d[1]), await P.pt(U, d[0] + 100, d[1]), 100); await U.shot('pen'); await m.up(); await U.wait(800); U.ok(r.n === 0 && r.on, 'the side of the pen: ' + r.n + ' flips in 16 small moves, and it goes on when the hand does: ' + r.on); await U.key('Meta+z', 700);
  await P.add(U, 'thing', 0, 0); await U.key('Escape', 500); r = await shake(await P.pt(U, 0, 0), await P.pt(U, 100, 0), 100); await U.shot('part'); await m.up(); await U.wait(800); U.ok(r.n === 0 && r.on, 'a part on the floor: ' + r.n + ' flips, and on: ' + r.on);
});
