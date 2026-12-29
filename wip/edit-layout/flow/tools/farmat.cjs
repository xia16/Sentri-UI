// farmat.cjs: for walks on the farm level: where a place of the farm lies on the screen, and what stands there. It only reads the page; the clicks are the mouse's.
//   const H = require('../../tools/farmat.cjs')(U);   H.scr(x, z) in metres; H.box('Nursery 1'); H.paths(); H.inside(path)
module.exports = (U) => {
  const M = require('./mapway.cjs')(U), H = Object.assign({}, M);
  H.scr = async (x, z) => { const f = await M.fr(), p = await U.peek((a) => { const c = window.__flow, q = c.pathScr(a[0], a[1]); return { x: q.x, y: q.y }; }, [x, z]); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  H.box = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === n); return r ? f.fp(r) : null; }, n);
  H.rect = (k, n) => U.peek(([k, n]) => { const f = window.__flow, l = (k === 'sec' ? f.M().sections : f.M().zones).find((q) => q.name === n); return l ? f.rectOf(k, l.id) : null; }, [k, n]);
  H.click = async (p, ms) => { U.clicks++; const P = U.page; await P.mouse.move(p.x - 15, p.y - 6); await U.wait(80); await P.mouse.move(p.x, p.y, { steps: 4 }); await U.wait(200); await P.mouse.down(); await P.waitForTimeout(120); await P.mouse.up(); await U.wait(ms || 900); };
  H.home = async () => { for (let k = 0; k < 7 && (await M.at()) !== 'farm'; k++) await U.key('Escape', 700); };
  H.text = () => U.peek(() => { const f = window.__flow, u = f.ui(), t = [...document.querySelectorAll('[data-guide],[data-phint],[role=status],[data-toast]')].filter((e) => e.getBoundingClientRect().width).map((e) => e.innerText.replace(/\s+/g, ' ').trim()); return [u.toast && (u.toast.text || u.toast), f.FL && f.FL.msg].concat(t).filter(Boolean).join(' | '); });
  // the paths drawn by hand, in metres; and how many metres of one lie in a room (its whole width counts, 10 cm at its edge do not)
  H.paths = () => U.peek(() => window.__flow.pathDoc().filter((p) => !p.auto).map((p) => ({ id: p.id, w: (p.w || 120) / 100, pts: p.pts.map((q) => [q[0] / 100, q[1] / 100]) })));
  H.inside = (p) => U.peek((p) => { const f = window.__flow, R = f.flPartsAll(); let n = 0; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, K = Math.ceil(l / 0.1); for (let k = 0; k <= K; k++) { const x = a[0] + (b[0] - a[0]) * k / K, z = a[1] + (b[1] - a[1]) * k / K; if ([0, p.w / 2 - 0.1, 0.1 - p.w / 2].some((s) => { const X = x - (b[1] - a[1]) / l * s, Z = z + (b[0] - a[0]) / l * s; return R.some((q) => X > q.x0 + 0.05 && X < q.x1 - 0.05 && Z > q.z0 + 0.05 && Z < q.z1 - 0.05); })) n += l / K; } } return Math.round(n * 10) / 10; }, p);
  // a path drawn point by point, finished with Enter; pts: [x, z] in metres
  H.draw = async (pts) => { await U.press('Add path', 900); for (const q of pts) { const p = await H.scr(q[0], q[1]); await U.page.mouse.move(p.x - 30, p.y - 8); await U.wait(120); await H.click(p, 600); } await U.key('Enter', 900); return (await H.paths()).pop(); };
  return H;
};
