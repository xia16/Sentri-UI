// what stands on the map at each step of Edit layout: tags, marks, outlines, words, and which lie on each other (round 35)
// PART=farm|room|room2|room3|pen|view ROOM='Gestation 1' FLOW=<flow> ROOT=<build> OUT=<folder> node census.cjs
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'); const fs = require('fs'), path = require('path');
const only = (process.env.ONLY || '').split(',').filter(Boolean), room = process.env.ROOM || 'Gestation 1', res = [];
walk('census' + (process.env.PART || ''), async (U) => {
  await U.farm(); await U.edit();
  const count = async (n) => {
    await U.wait(400); const c = await U.peek(() => {
      const f = window.__flow, vis = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 2 && b.height > 2 && s.visibility !== 'hidden' && +s.opacity > 0.05 && b.left < innerWidth && b.right > 0 && b.top < innerHeight && b.bottom > 0; };
      const tags = [...f.labels.values()].filter((L) => L.el && L.el.isConnected && L.el.style.display !== 'none' && vis(L.el)).map((L) => { const b = L.el.getBoundingClientRect(); let op = 1; for (let e = L.el; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity; return { k: L.kind, t: (L.el.textContent || '').trim(), own: L.roomId === f.ui().roomId, op: Math.round(op * 100) / 100, l: b.left, t0: b.top, r: b.right, b: b.bottom }; });
      const root = f.flEl && f.flEl.isConnected ? f.flEl : document.body, bars = [...document.querySelectorAll('[data-rsv],[data-panel],[data-hint],[role=menu],[data-menu]')].filter(vis), inBar = (e) => { const b = e.getBoundingClientRect(); return b.top < 80 || !!e.closest('[data-panel],[data-hint],[role=menu]'); };
      const marks = [...root.querySelectorAll('button,[data-tgt],[data-pull],[data-lanemark]')].filter((e) => vis(e) && !inBar(e) && e.tagName !== 'polygon').map((e) => { const b = e.getBoundingClientRect(); return { a: e.getAttribute('data-fl') || e.getAttribute('data-pull') || e.getAttribute('data-tgt') || '', al: e.getAttribute('aria-label') || '', l: b.left, t0: b.top, r: b.right, b: b.bottom }; });
      const shapes = [...root.querySelectorAll('svg polygon, svg polyline, svg path[stroke-dasharray], svg line')].filter((e) => vis(e) && !e.closest('button') && e.getBoundingClientRect().width > 40).length;
      const h = [...document.querySelectorAll('[data-hint],[data-guide]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), p = [...document.querySelectorAll('[data-panel]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
      return { tags, marks, shapes, h, p };
    });
    const by = {}; c.tags.forEach((t) => { const k = (t.own ? '' : 'other-') + t.k + (t.op < 0.6 ? '-dim' : ''); by[k] = (by[k] || 0) + 1; });
    const all = c.tags.concat(c.marks), hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 5 && Math.min(a.b, b.b) - Math.max(a.t0, b.t0) > 5; let ov = 0; const ovl = []; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (hit(all[i], all[j])) { ov++; if (ovl.length < 6) ovl.push((all[i].t || all[i].al || all[i].k) + '×' + (all[j].t || all[j].al || all[j].k)); }
    const o = { n, total: c.tags.length + c.marks.length + c.shapes, tags: by, marks: c.marks.length, shapes: c.shapes, on: ov, ovl, line: c.h.join(' / '), card: c.p.map((x) => x.split(' ').length).join('+') }; res.push(o); U.say(o); await U.shot(n);
  };
  const esc = async () => { for (let i = 0; i < 5; i++) { const s = await U.peek(() => { const f = window.__flow, F = f.FL; return f.ui().view === 'room' && F && (F.add || F.sel || F.pk || F.drag) ? 1 : 0; }); if (!s) break; await U.key('Escape', 500); } };
  const step = async (n, fn) => { if (only.length && !only.includes(n)) return; try { await fn(); await count(n); } catch (e) { U.say('--', n, String(e.message || e).slice(0, 160)); } await esc(); };
  const P = process.env.PART || 'room', M = async (n, fn) => step(n, fn);
  if (P === 'farm') {
    await M('farm', async () => {});
    await M('f_addzone', async () => { await U.press('Add zone', 900); }); await U.key('Escape', 500);
    await M('f_addroom', async () => { await U.press('Add room', 900); const v = U.page.viewportSize(); await U.hover({ x: v.width * .45, y: v.height * .78 }); }); await U.key('Escape', 500); await U.key('Escape', 500);
    await M('f_addpath', async () => { await U.press('Add path', 900); }); await U.key('Escape', 500); await U.key('Escape', 500);
    await M('f_zone', async () => { await U.tag('Production Zone 1', null, 1500); }); await U.press('Back', 1500).catch(() => {});
    await M('f_section', async () => { await U.tag('Gestation', null, 1500); });
  }
  if (P === 'pen' || P === 'room' || P === 'room2' || P === 'room3') await U.tag(room, 'room', 2600);
  if (P === 'pen') {
    await U.tag('A', 'lane', 1200); await U.press('Edit pen', 1700);
    await count('p_open'); await U.tap('[data-fl="ed:addpart"]', 700); await count('p_addpart'); const f = U.A.locator('[data-edpart="feeder"]'); if (await f.count()) { await f.first().click(); await U.wait(600); await count('p_carry'); await U.key('Escape', 500); }
    await U.key('Escape', 500); const r = U.A.locator('[data-edcard="type"] [data-fl^="ed:part:"]'); if (await r.count()) { const b = await U.locBox(r.nth(2)); await U.at(b.x + 40, b.y + b.height / 2, 800); await count('p_part'); }
  }
  if (P === 'view') {
    await U.press('Done', 2500); await count('v_farm'); await U.tag(room, 'room', 2600); await count('v_room'); const t = (await U.tags('pen'))[4]; if (t) { await U.at(t.x, t.y, 1500); await count('v_pen'); }
  }
  if (P === 'room') {
    await step('room', async () => {});
    await step('addlane', async () => { await U.press('Add lane', 900); });
    await step('adddoor', async () => { await U.press('Add door', 900); });
    await step('devlist', async () => { await U.press('Add device', 900); });
    await step('addstore', async () => { await U.press('Add space', 900); });
  }
  if (P === 'room2') for (const k of ['camera', 'feeder', 'temp', 'fan', 'menu']) await step('dev_' + k, async () => { await U.press('Add device', 900); const q = k === 'menu' ? 'camera' : k; if (!(await U.has('[data-fl="devk:' + q + '"]'))) throw new Error('no kind'); await U.tap('[data-fl="devk:' + q + '"]', 900); if (k === 'menu') await U.tap('[aria-label^="More"]', 900); });
  if (P === 'room3') {
    await step('lane', async () => { await U.tag('B', 'lane', 900); });
    await step('pens', async () => { const t = (await U.tags('pen')).find((x) => /^B1/.test(x.text)) || (await U.tags('pen'))[5]; await U.at(t.x, t.y, 900); });
    await step('door', async () => { const t = (await U.tags('door'))[0]; await U.at(t.x, t.y, 900); });
    await step('device', async () => { const t = (await U.tags('device')); if (!t.length) throw new Error('no device tags'); await U.at(t[Math.floor(t.length / 2)].x, t[Math.floor(t.length / 2)].y, 900); });
    await step('details', async () => { await U.tap('[data-fl="rsz:open"]', 900); });
  }
  fs.writeFileSync(path.join(process.env.OUT, 'census' + (process.env.PART || '') + '.json'), JSON.stringify(res, null, 1));
}, process.env.VW ? { vw: +process.env.VW, vh: +process.env.VH } : undefined);
