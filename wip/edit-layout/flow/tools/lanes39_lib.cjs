// lanes39_lib.cjs: what the walks of round 39 about lanes read and do, in the hands of farmer.cjs
const L = module.exports = Object.assign({}, require('./lanes3_lib.cjs'));
L.pen = async (U, c) => { const q = await U.peek((c) => { const f = window.__flow, r = f.flRoom(), p = f.Dv().room[r.id].pens.find((x) => x.code === c); return p && [p.u, p.v]; }, c); return U.pt(q[0], q[1]); };
// one pen picked, by clicks on it
L.one = async (U, c) => { for (let k = 0; k < 4; k++) { const o = await U.peek(() => { const f = window.__flow, s = f.FL.sel, r = f.flRoom(); return f.flOne() == null ? '' : f.flCodeAt(r, f.flLane(f.flGeom(), s.lane).ln, s.lane, s.run, f.flOne()); }); if (o === c) return true; await L.held(U, await L.pen(U, c), 150, 1000); } return false; };
// where the end of a row across lies (cm), as the page has it: { u0, u1, v0, v1 }
L.rows = (U) => U.peek(() => { const f = window.__flow, g = f.flGeom(); return (g.ends || []).map((e, k) => { const R = f.flRow(g, k), a = f.flUV(g, R, R.u0, R.s), b = f.flUV(g, R, R.u1, Math.max(R.end, R.s + (R.ln.len || 0))); return { name: e.name, at: e.at, n: e.n, u0: Math.min(a[0], b[0]), u1: Math.max(a[0], b[0]), v0: e.v0, v1: e.v0 + e.depth }; }); });
// something of the card dragged slowly to a point of the map, held there, and let go
L.carry = async (U, sel, p, mid) => { const b = await U.A.locator(sel).first().boundingBox(), a = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await U.page.mouse.move(a.x, a.y); await U.wait(200); await U.page.mouse.down(); await U.wait(150); for (let i = 1; i <= 24; i++) { await U.page.mouse.move(a.x + (p.x - a.x) * i / 24, a.y + (p.y - a.y) * i / 24); await U.wait(30); } await U.wait(700); if (mid) await U.shot(mid); await U.page.mouse.up(); await U.wait(1400); };
