// round 34, dev point 21: a mouse wheel zooms, slow or fast; two fingers slide the map; a pinch zooms; the place under the pointer stays under it; and what is under it is lit
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('f21', async (U) => { const M = way(U), P = U.page, N = 4.000244140625;
  const rep = (n, e) => Array.from({ length: n }, () => e), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), pct = (a, b) => Math.round((b / a - 1) * 100) + '%';
  // [name, events, what it must do, mode and ctrl]
  const kinds = [['Mac mouse, slow', rep(5, [0, -N, 330, 12]), 'in'], ['Mac mouse, fast', [1, 2, 5, 9, 14, 9, 3].map((n) => [0, n * N, 40, -12 * n]), 'out'], ['Windows mouse', rep(3, [0, -100, 180, 120]), 'in'], ['Firefox mouse', rep(3, [0, 3, 180, 0]), 'out', { mode: 1 }],
    ['two fingers, slowly', [1, 1, 2, 3, 4, 4, 3, 2, 1, 1].map((v) => [0, v, 16]), 'slide'], ['two fingers, a flick', [4, 19, 48, 90, 116, 104, 70, 41, 22, 11, 5, 2, 1].map((v) => [0, -v, 16]), 'slide'], ['two fingers, sideways', [3, 14, 40, 60, 31, 9, 2].map((v) => [v, 0, 16]), 'slide'], ['a pinch', [2, 4, 7, 9, 6, 3].map((v) => [0, -v, 16, 120]), 'in', { ctrl: true }]];
  const all = async (name, at) => { for (const [k, evs, want, o] of kinds) {
    await P.mouse.move(at.x, at.y); const c0 = await M.cam(), g = await M.ground(at); await M.wheel(at, evs, o); await U.wait(260); const c1 = await M.cam(), s = await M.screen(g), d = far(s, at), z = c1.dist / c0.dist;
    const sum = evs.reduce((a, e) => [a[0] + e[0], a[1] + e[1]], [0, 0]), did = Math.abs(z - 1) < 0.004 ? 'slide' : z < 1 ? 'in' : 'out';
    if (want === 'slide') U.ok(did === 'slide' && d > Math.min(8, Math.hypot(...sum) * 0.5), name + ', ' + k + ': the map slides ' + Math.round(d) + ' px and does not zoom (' + pct(c0.dist, c1.dist) + ')');
    else U.ok(did === want && Math.abs(z - 1) > 0.12 && d < 3, name + ', ' + k + ': zooms ' + want + ' ' + pct(c0.dist, c1.dist) + ', the place under the pointer moved ' + d.toFixed(1) + ' px'); } };
  const plan = async (on) => { await U.press(on ? 'Plan' : '3D', 1100); };
  await U.farm();
  const mid = { x: 1010, y: 520 };
  await all('View, farm', mid); await U.press('Fit to the screen', 900); await plan(true); await all('View, farm, Plan', mid); await plan(false); await U.press('Fit to the screen', 900);
  let p = await M.spot('room', 'g2'); await U.at(p.x, p.y, 1700); await all('View, room', mid); await M.home();
  await U.edit(); await all('Edit, farm', mid); await U.press('Fit to the screen', 900); await plan(true); await all('Edit, farm, Plan', mid); await plan(false); await U.press('Fit to the screen', 900);
  // the room that is lit after the wheel is the one under the pointer, without a move of the hand
  p = await M.spot('room', 'fr3'); await M.over(p); await M.wheel(p, [2, 14, 40, 78, 96, 70, 33, 12, 3].map((v) => [v, 0, 16])); await U.wait(400);
  { const under = await M.under(p), h = await U.peek(() => { const h = (window.__l3 || window.__flow).hoverChip; return h ? h.k + ' ' + h.id : ''; }); U.ok(under && under !== 'room fr3' && h === under, 'after a slide the lit room is the one that now lies under the pointer (' + under + ', lit: ' + h + ')'); } await U.shot('lit');
  await U.press('Fit to the screen', 900); p = await M.spot('room', 'g2'); await U.at(p.x, p.y, 1700); await all('Edit, room', mid); await plan(true); await all('Edit, room, Plan', mid); await plan(false);
  // over a mark of the room that is no part of a card
  await U.press('Fit to the screen', 900); const n = (await U.peek(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^Room details/.test(b.getAttribute('aria-label') || '')).map((b) => b.getAttribute('aria-label'))))[0]; await U.press(n, 900);
  const dot = await U.peek(() => { const f = window.__flow, b = [...f.ovEl.querySelectorAll('[data-rsv]')].map((e) => e.getBoundingClientRect()).find((b) => b.width > 20 && b.width <= 64 && b.height <= 64 && b.top > 160); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; });
  if (dot) { const f = await M.fr(), at = { x: f.x + dot.x * f.k, y: f.y + dot.y * f.k }, a = await M.cam(); await M.wheel(at, rep(3, [0, -N * 3, 200, 36])); await U.wait(300); const b = await M.cam(); U.ok(b.dist < a.dist * 0.9, 'over a dot on a wall the wheel zooms the map as well (' + pct(a.dist, b.dist) + ')'); } else U.ok(false, 'a dot on a wall');
  // over a card it does not
  { const a = await M.cam(); await M.wheel({ x: 1240, y: 400 }, rep(3, [0, 100, 60, -120])); await U.wait(300); const b = await M.cam(); U.ok(Math.abs(b.dist / a.dist - 1) < 0.002, 'over a card the map stays'); }
  await U.shot('end');
});
