// while a path is drawn: with the pointer on the name of a room that lies over a door, the way to that door shows, as it does with the pointer on the door itself
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q2', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), P = U.page; await U.farm(); await U.edit();
  const cover = () => U.peek(() => { const f = window.__flow, L = [...f.labels.values()].filter((q) => q.kind === 'room' && q.el && q.el.style.display !== 'none').map((q) => q.el.getBoundingClientRect()); return f.pathDoorSpots().map((d) => ({ d, s: f.pathScr(d.x, d.z) })).filter((q) => L.some((b) => q.s.x > b.left + 4 && q.s.x < b.right - 4 && q.s.y > b.top + 3 && q.s.y < b.bottom - 3)).map((q) => [q.d.x, q.d.z, q.d.rid]); });
  const hv = () => U.peek(() => { const f = window.__flow, h = f.pathHv; return h ? { door: h.door ? h.door.rid : '', x: Math.round(h.x * 100), z: Math.round(h.z * 100), via: (h.via || []).length } : null; });
  const from = await H.scr(20, 14); await U.press('Add path', 800); await H.click(from, 600); await U.hover(await H.scr(30, 14), 300);
  for (const how of ['3D', 'Plan']) {
    await U.press(how, 1200); let c = await cover(); for (let k = 0; k < 9 && !c.length; k++) { await U.tap('[aria-label="Zoom out"]', 700); c = await cover(); } if (!c.length) { U.say(how + ': no name of a room lies over a door, as far out as one can go'); continue; }
    const q = c[0], p = await H.scr(q[0], q[1]); await P.mouse.move(p.x - 160, p.y + 60); await U.wait(300); await P.mouse.move(p.x, p.y, { steps: 6 }); await U.wait(500); const h = await hv(); await U.shot(how); U.ok(h && h.door === q[2] && Math.hypot(h.x - q[0] * 100, h.z - q[1] * 100) < 8, how + ': on the name the way to the door shows: ' + JSON.stringify(h));
    if (how === 'Plan') { const n = (await H.paths()).length; await H.click(p, 900); const l = await H.paths(), e = l.length > n && l[l.length - 1].pts; U.ok(e && [e[0], e[e.length - 1]].some((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) < 0.3), 'and the click makes the path that was shown'); await U.shot('done'); }
  }
});
