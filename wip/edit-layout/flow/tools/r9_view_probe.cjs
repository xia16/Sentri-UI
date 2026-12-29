// r9_view_probe.cjs: round 9, View. Walks the one screen (Home > Farm view) at farm, zone, section and room level, zoomed
// out and in, then Edit layout, and checks: labels (no two shown labels overlap, none cut by the board's edge, none under
// 11 px), the pen kit's models and the pigs in View at the close zoom, no pigs in Edit layout, draw calls, triangles, fps.
//   ROOT=<abs one dir> OUT=<shots dir> [DAY=1] node tools/r9_view_probe.cjs
const O = require('./one.cjs');
const TAG = process.env.TAG || ('p' + (process.env.DAY ? 'd' : 'n'));
(async () => {
  const S = await O.open(TAG); const { page, shot, errs, app, close } = S;
  await page.addInitScript(() => { window.__dbg = true; }); await page.reload(); await page.waitForTimeout(3500);
  const A = app();
  await A.getByText('Farm view', { exact: true }).first().click(); await page.waitForTimeout(5000);
  const fails = [];
  // what the board shows now: labels by kind, overlaps between shown labels, labels cut by the edge, the smallest text
  const look = () => A.evaluate(() => {
    const c = window.__l3, u = c.ui(), sb = c.labelsEl.parentNode.getBoundingClientRect(), shown = [];
    c.labels.forEach((L) => {
      if (!L.el || L.el.style.display === 'none' || !L.el.isConnected) return;
      const b = L.el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
      const fs = parseFloat(getComputedStyle(L.el).fontSize) || 0;
      shown.push({ k: L.kind, key: L.key, t: (L.el.textContent || '').trim().slice(0, 18), l: b.left - sb.left, t0: b.top - sb.top, r: b.right - sb.left, b: b.bottom - sb.top, fs: fs });
    });
    const by = {}; shown.forEach((s) => { by[s.k] = (by[s.k] || 0) + 1; });
    const pinK = { tick: 1, pend: 1, flag: 1, gm: 1, ghost: 1 };
    const over = [];
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
      const a = shown[i], b = shown[j];
      if (pinK[a.k] || pinK[b.k]) continue;
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t0, b.t0);
      if (ox > 2 && oy > 2) over.push(a.t + ' / ' + b.t);
    }
    const W = sb.width, H = sb.height;
    const cut = shown.filter((s) => s.k !== 'zone' && s.k !== 'sec' && (s.l < -1 || s.t0 < -1 || s.r > W + 1 || s.b > H + 1)).map((s) => s.t);
    const small = shown.filter((s) => s.fs > 0 && s.fs < 11 && /\w/.test(s.t)).map((s) => s.t + ' ' + s.fs);
    const ri = c.renderer.info.render;
    return { view: u.view + (u.roomId ? ':' + u.roomId : '') + (u.zoneId ? ' z ' + u.zoneId : '') + (u.secId ? ' s ' + u.secId : ''), vm: u.vm, ppm: +c.ppm().toFixed(1), by: by, over: over, cut: cut, small: small,
      kit: c.vwK ? +c.vwK.k.toFixed(2) : 0, pk: +(c.pk || 0).toFixed(2), pigs: c.pkRoom ? ((c.rooms.find((r) => r.id === c.pkRoom) || {}).pigCount || 0) : 0, calls: ri.calls, tris: ri.triangles };
  });
  const fps = () => A.evaluate(async () => { window.__alwaysDirty = true; let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); window.__alwaysDirty = false; return Math.round(n / ((performance.now() - t0) / 1000)); });
  const step = async (name, o) => {
    o = o || {};
    await page.waitForTimeout(o.wait || 900);
    const L = await look();
    if (o.fps) L.fps = await fps();
    await shot(name);
    console.log(name.padEnd(12), JSON.stringify(L));
    if (L.over.length) fails.push(name + ': labels overlap ' + L.over.slice(0, 3).join(', '));
    if (L.cut.length) fails.push(name + ': labels cut by the edge ' + L.cut.slice(0, 3).join(', '));
    if (L.small.length) fails.push(name + ': text under 11 px ' + L.small.slice(0, 3).join(', '));
    if (o.kit === true && !(L.kit > 0.99 && L.pk > 0.99 && L.pigs > 0)) fails.push(name + ': models and pigs should be up (kit ' + L.kit + ', pigs ' + L.pk + ', ' + L.pigs + ')');
    if (o.kit === false && (L.kit > 0 || L.pk > 0)) fails.push(name + ': models or pigs up where they should not be (kit ' + L.kit + ', pigs ' + L.pk + ')');
    if (o.noPigs && (L.pk > 0 || L.pigs > 0)) fails.push(name + ': pigs in Edit layout');
    return L;
  };
  const ev = (f, a) => A.evaluate(f, a);
  const zoom = async (k, n) => { for (let i = 0; i < n; i++) { await ev((x) => window.__l3.zoomBy(x), k); await page.waitForTimeout(650); } };
  const goRoom = async (id) => { await ev((r) => window.__l3.goRoom(r), id); await page.waitForTimeout(3500); };
  const up = async () => { await ev(() => window.__l3.goScope('', '')); await page.waitForTimeout(3000); };

  // ---- View ----
  await step('farm');
  await zoom(1.5, 2); await step('farm_out');
  await zoom(0.5, 3); await step('farm_in');
  await up();
  const sc = await ev(() => { const m = window.__l3.M(), z = m.zones[0], s = (m.sections || []).find((x) => x.zone === (z && z.id)); return { z: z && z.id, s: s && s.id }; });
  if (sc.z) { await ev((z) => window.__l3.goScope(z, ''), sc.z); await page.waitForTimeout(3000); await step('zone'); }
  if (sc.z && sc.s) { await ev((o) => window.__l3.goScope(o.z, o.s), sc); await page.waitForTimeout(3000); await step('section'); }
  await up();
  await goRoom('g2'); await step('g2', { kit: false });
  await zoom(1.5, 1); await step('g2_out', { kit: false });
  await zoom(1.5, 1); await step('g2_out2', { kit: false });
  await zoom(0.6, 5); await step('g2_in', { kit: true, fps: true, wait: 1400 });
  await zoom(0.6, 1); await step('g2_in2', { kit: true, wait: 1200 });
  await zoom(1.6, 5); await step('g2_back', { kit: false, wait: 1400 });
  await goRoom('fr2'); await zoom(0.6, 3); await step('fr2_in', { kit: true, fps: true, wait: 1400 });
  // a pen under the pointer: its frame sits on the models' floor
  const hp = await ev(() => { const c = window.__l3, rm = c.rooms.find((r) => r.id === 'fr2'), p = rm.pens.find((q) => q.code === 'B11') || rm.pens[0], v = c.wpos(rm, p.x, c.Y.YF + 0.2, p.z).clone().project(c.camera), b = c.renderer.domElement.getBoundingClientRect(); return { x: b.left + (v.x * 0.5 + 0.5) * b.width, y: b.top + (-v.y * 0.5 + 0.5) * b.height }; });
  const fb = await page.frames().find((f) => f === A).frameElement().catch(() => null);
  const off = fb ? await fb.boundingBox() : { x: 0, y: 0 };
  await page.mouse.move(off.x + hp.x, off.y + hp.y); await step('fr2_hover', { kit: true });
  await page.mouse.move(5, 5);
  await zoom(0.6, 1); await step('fr2_in2', { kit: true });
  for (const r of ['n1', 'q1', 'sick', 'g1', 'fr4']) {
    await goRoom(r); await zoom(0.6, r === 'g1' ? 4 : 2); await step(r + '_in', { wait: 1400 });
    // a group pen picked in View opens on its own, as before
    if (r === 'n1' || r === 'q1') {
      // the group pen nearest the middle of the board
      const at = await ev((rid) => { const c = window.__l3, rm = c.rooms.find((x) => x.id === rid), cell = c.IP.cell[rid] || {}, b = c.renderer.domElement.getBoundingClientRect(); let best = null; rm.pens.forEach((p) => { if (!(cell[p.code] && (cell[p.code].n || 1) > 1)) return; const v = c.wpos(rm, p.x, c.Y.YF + 0.3, p.z).clone().project(c.camera), x = (v.x * 0.5 + 0.5) * b.width, y = (-v.y * 0.5 + 0.5) * b.height, d = Math.hypot(x - b.width / 2, y - b.height * 0.6); if (!best || d < best.d) best = { d: d, code: p.code, x: b.left + x, y: b.top + y }; }); return best; }, r);
      if (at && at.x > 0 && at.y > 0) {
        await page.mouse.click(off.x + at.x, off.y + at.y); await page.waitForTimeout(1600);
        const gp = await ev(() => { const g = window.__l3.ovS().gp; return g ? g.code : ''; });
        await step(r + '_open');
        if (!gp) fails.push(r + ': picking group pen ' + at.code + ' did not open it');
        await ev(() => window.__l3.gpClose && window.__l3.gpClose()); await page.waitForTimeout(1200);
      }
    }
  }
  await up();
  // ---- Edit layout: no pigs, labels as tidy ----
  await A.getByText('Edit layout', { exact: true }).first().click(); await page.waitForTimeout(3000);
  await step('e_farm', { noPigs: true });
  await goRoom('g2'); await step('e_g2', { noPigs: true });
  await zoom(1.5, 2); await step('e_g2_out2', { noPigs: true });
  await zoom(0.6, 5); await step('e_g2_in', { noPigs: true, wait: 1400 });
  await goRoom('fr2'); await zoom(0.6, 3); await step('e_fr2_in', { noPigs: true, wait: 1400 });
  console.log('checks failed ' + fails.length); fails.forEach((f) => console.log('  ' + f));
  console.log('errors', errs.length, errs.slice(0, 3).join(' | '));
  await close();
})();
