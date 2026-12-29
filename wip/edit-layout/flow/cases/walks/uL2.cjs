// L2: the name of a section or a zone stays where it is, in sight, while the pointer is on its ground: Edit layout, zoomed in, in 3D and in Plan
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uL2', async (U) => {
  const nm = async () => { const t = await U.peek(() => { const f = window.__flow || window.__l3; return [...f.labels.values()].filter((L) => (L.kind === 'sec' || L.kind === 'zone') && L.el).map((L) => ({ t: L.text, on: !!L.on, vis: L.el.style.display !== 'none', x: Math.round(L.sx), y: Math.round(L.sy), w: L.w, in: L.sx > 0 && L.sx + (L.w || 0) < f.W && L.sy > 0 && L.sy < f.H })); }); return t; };
  await U.farm(); await U.edit();
  for (const m of ['3D', 'Plan']) {
    await U.press(m, 1500);
    for (let z = 1; z <= 4; z++) {
      await U.tap('[aria-label="Zoom in"]', 900); await U.page.mouse.move(700, 895); await U.wait(600);
      const a = (await nm()).filter((q) => q.vis && q.in);
      for (const q of a) { // the pointer goes over the map until this ground is lit, then rests
        let hit = null; for (const p of [[q.x + 40, q.y + 60], [q.x + 120, q.y + 120], [850, 480], [845, 640], [330, 630], [620, 480], [1100, 600], [700, 450], [500, 350], [900, 550], [500, 600], [300, 300]]) { const o = await U.peek(() => { const b = window.__flow.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top }; }); await U.hover({ x: p[0] + (p[0] === q.x + 40 || p[0] === q.x + 120 ? o.x : 0), y: p[1] + (p[1] === q.y + 60 || p[1] === q.y + 120 ? o.y : 0) }, 350); const c = (await nm()).find((k) => k.t === q.t); if (c && c.on) { hit = c; break; } }
        if (!hit) continue; await U.wait(400); const c = (await nm()).find((k) => k.t === q.t); const ok = U.ok(c.vis && c.in && Math.hypot(c.x - q.x, c.y - q.y) < 40, m + ', zoomed ' + z + ' times: ' + q.t + ' stays: ' + q.x + ',' + q.y + ' > ' + c.x + ',' + c.y + (c.vis ? '' : ' gone')); if (!ok || z === 3) await U.shot(m + z + '_' + q.t.replace(/\W/g, '')); await U.page.mouse.move(700, 895); await U.wait(400);
      }
    }
    await U.tap('[aria-label="Show it all"],[aria-label="Fit"],[aria-label="Show all"]', 900).catch(() => 0);
  }
});
