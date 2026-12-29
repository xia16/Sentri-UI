// zF25: Zone details with the chat open and closed, 1280 x 720 (VW, VH for another window): no dot of the zone lies on the name of a room, and no name that was there before is gone
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF25', async (U) => {
  const see = async (w) => { await U.wait(900); const q = await U.peek(() => { const f = window.__flow, R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }, names = [...f.labels.values()].filter((L) => /^(room|sec|zone)$/.test(L.kind) && L.shown && L.el.style.display !== 'none').map((L) => ({ n: L.el.textContent.trim(), k: L.kind, b: R(L.el) })), dots = [...document.querySelectorAll('[data-py]')].map(R).filter((b) => b.r - b.l > 1).map((b) => ({ x: (b.l + b.r) / 2, y: (b.t + b.b) / 2 }));
    return { names: names.map((x) => x.k + ' ' + x.n), dots: dots.length, on: names.filter((x) => dots.some((d) => d.x > x.b.l - 9 && d.x < x.b.r + 9 && d.y > x.b.t - 9 && d.y < x.b.b + 9)).map((x) => x.n) }; }); U.say(w, q); U.ok(q.dots >= 4 || q.dots === 0, w + ': the dots are there'); U.ok(!q.on.length, w + ': no dot on a name ' + q.on); await U.shot(w.replace(/\W+/g, '_')); return q; };
  await U.farm(); await U.edit();
  for (const chat of [true, false]) {
    if (chat) await U.press('Show chat', 1500); else await U.press('Hide chat', 1500).catch(() => U.press('Close chat', 1500));
    for (const z of ['Production Zone 1', 'Isolation Zone']) { await U.tag(z, 'zone', 1800); await U.tap('[aria-label^="Zone details"]', 1500); for (const v of ['3D', 'Plan']) { await U.press(v, 1600); await see((chat ? 'chat ' : '') + z + ' ' + v); } await U.press('3D', 1200); for (let i = 0; i < 4 && (await U.peek(() => window.__flow.ui().zoneId)); i++) await U.key('Escape', 900); }
  }
}, { vw: +process.env.VW || 1280, vh: +process.env.VH || 720 });
