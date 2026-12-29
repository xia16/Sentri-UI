// touch_hand.cjs: fingers on a touch screen, for walks. const T = await require('../touch_hand.cjs')(U);
module.exports = async (U) => {
  const c = await U.page.context().newCDPSession(U.page), T = {};
  await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // the fingers that are on the screen: [{ x, y, id }]
  T.send = (type, ps) => c.send('Input.dispatchTouchEvent', { type: type, touchPoints: ps.map((p, i) => ({ x: p.x, y: p.y, id: p.id == null ? i : p.id })) });
  T.tap = async (p, ms) => { U.clicks++; await T.send('touchStart', [p]); await U.wait(90); await T.send('touchEnd', []); await U.wait(ms || 900); };
  // one finger goes from a to b and stays down
  T.hold = async (a, b, n) => { U.drags++; n = n || 10; await T.send('touchStart', [a]); await U.wait(150); for (let i = 1; i <= n; i++) { await T.send('touchMove', [{ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }]); await U.wait(35); } await U.wait(250); };
  T.up = async (ms) => { await T.send('touchEnd', []); await U.wait(ms || 1200); };
  // (touchEnd names the fingers that are lifted, and with none of them named all are)
  // a second finger comes down at q while the first rests at p, stirs, wanders off and is lifted again
  T.stir = async (p, q) => { const a = { x: p.x, y: p.y, id: 0 }, m = (d) => ({ x: q.x + d, y: q.y + d / 2, id: 1 }); await T.send('touchStart', [a, m(0)]); await U.wait(120); for (const d of [3, 20, 60]) { await T.send('touchMove', [a, m(d)]); await U.wait(60); } await U.wait(250); const s = T.look ? await T.look() : null; await T.send('touchEnd', [m(60)]); await U.wait(200); return s; };
  // two fingers that are spread by k around the middle of a and b
  T.pinch = async (a, b, k, q) => { q = q || {}; k = k || 1.6; const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, at = (p, f, i) => ({ x: m.x + (p.x - m.x) * f, y: m.y + (p.y - m.y) * f, id: i }); await T.send('touchStart', [at(a, 1, 0)]); await U.wait(q.late || 40); await T.send('touchStart', [at(a, 1, 0), at(b, 1, 1)]); await U.wait(60); for (let i = 1; i <= 10; i++) { const f = 1 + (k - 1) * i / 10; await T.send('touchMove', [at(a, f, 0), at(b, f, 1)]); await U.wait(35); } await T.send('touchEnd', [at(b, k, 1)]); await U.wait(60); await T.send('touchEnd', []); await U.wait(q.ms || 1000); };
  return T;
};
