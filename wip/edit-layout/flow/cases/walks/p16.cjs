// dev point 16: Farm view, a line with several branches has its mark on the piece that joins them, clear of the lane letters; one with a single branch has it on that line. Edit layout keeps its places
process.env.DBG = '1'; // (what is read here is read from the page itself)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p16', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  // where the mark is, how far it is from the line on the floor (px), how far from the joining piece, and which letters it lies on
  const look = (id) => U.peek((id) => { const f = window.__l3, u = f.ui(), rm = f.rooms.find((r) => r.id === u.roomId), d = f.Dv().room[u.roomId].devices.find((x) => x.id === id), L = f.labels.get('dev:' + u.roomId + ':' + id), T = f.T;
    const b0 = f.labelsEl.getBoundingClientRect(), S = (a, b) => { const p = new T.Vector3(rm.X0 + a / 100, f.Y.YF + 0.05, rm.Z0 - b / 100).applyMatrix4(rm.g.matrixWorld).project(f.camera); return { x: (p.x + 1) / 2 * f.W, y: (1 - p.y) / 2 * f.H }; };
    const off = (p, g) => { const a = S(g[0], g[1]), b = S(g[2], g[3]), n = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / n)); return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y)); };
    const on = L && L.el.style.display !== 'none', r = on ? L.el.getBoundingClientRect() : null, p = r && { x: r.left - b0.left + r.width / 2, y: r.top - b0.top + r.height / 2 }, sg = d.route.segs, ks = [...new Set(sg.filter((g) => g[0] === g[2] && Math.abs(g[1] - g[3]) > 100).map((g) => g[0]))].length, bar = ks > 1 ? sg.find((g) => g[1] === g[3] && Math.abs(g[0] - g[2]) > 60 && sg.filter((h) => h[0] === h[2] && h[1] === g[1]).length > 1) : null;
    const ls = [...f.labels.values()].filter((x) => x.kind === 'lane' && x.roomId === u.roomId), up = ls.filter((x) => x.el.style.display !== 'none'); return { on: !!on, line: p ? Math.round(Math.min(...sg.map((g) => off(p, g)))) : -1, bar: bar ? Math.round(p ? off(p, bar) : -1) : null, letters: ls.length - up.length, over: r ? up.filter((x) => { const q = x.el.getBoundingClientRect(); return Math.hypot(q.left + q.width / 2 - r.left - r.width / 2, q.top + q.height / 2 - r.top - r.height / 2) < (q.width + r.width) / 2 - 1; }).map((x) => x.text) : [], branches: ks };
  }, id);
  const list = (r) => U.peek((r) => window.__l3.Dv().room[r].devices.filter((d) => d.serves === 'pens' && d.kind !== 'camera').map((d) => d.id), r);
  const all = async (name, id, tag, want) => { const bad = []; let n = 0; for (const d of await list(id)) { await U.tap('[data-a="dv:' + d + '"]', 900); const q = await look(d); n++; if (!q.on || q.line > 8 /* (beside a warning it steps aside a little: the line still runs under the mark, which is 30 px wide) */ || (q.bar != null && q.bar > 2) || q.over.length || q.letters) bad.push(d + ' ' + JSON.stringify(q)); if (want.indexOf(d) >= 0) await U.shot(tag + '_' + d); await U.tap('[data-a="devback"]', 700); } U.ok(!bad.length && n, name + ': ' + n + ' lines, each mark on its line, on the joining piece where there are branches, on no letter' + (bad.length ? ': ' + bad.join(' | ') : '')); };
  await U.farm();
  for (const [name, id, want] of [['Gestation 1', 'g1', ['g1-water-cde', 'g1-water-ab', 'g1-feed-b']], ['Gestation 2', 'g2', ['g2-water-ab']], ['Gestation 3', 'g3', ['g3-water']], ['Nursery 1', 'n1', ['n1-water']], ['Room 1', 'fr1', ['fr1-heat']]]) {
    await V.room(id); if (!/^Devices/.test(await V.txt())) await U.press('Devices', 1300); await all(name, id, '3d', want); await U.press('Plan', 1500); await all(name + ', Plan', id, 'plan', want.slice(0, 1)); await U.press('3D', 1500);
    await V.up();
  }
});
