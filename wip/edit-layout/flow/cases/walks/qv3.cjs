// round 37, V3 and V4: no name and no mark is cut by a bar, a card or a line; it steps aside or goes. A zone or section that is well in sight has its name. PART=view (Farm view) or edit (Edit layout), CHAT=1 with the chat open
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs'), over = require(process.env.FLOW + '/tools/over.cjs');
const part = process.env.PART || 'view', chat = !!process.env.CHAT;
walk('qv3' + part, async (U) => { const M = way(U), V = over(U), H = require(process.env.FLOW + '/tools/viewhands.cjs')(U), P = U.page, fit = () => U.press('Fit to the screen', 1100);
  await U.farm(); if (part === 'view') {
    if (!chat) await U.press('Hide chat', 1300); await V.ok('the farm'); await U.press('Pigs', 1300); await V.ok('Pigs', 'pigs'); await U.press('Devices', 1300); await V.ok('Devices'); await V.zoom(M, 'n1', 4); await V.ok('Devices, nearer', 'devices'); await U.key('Escape', 900); await fit();
    // turned with the right button: the far end of the farm comes up to the top bar
    await V.turn(M, 300, 40); await V.ok('turned', 'turned'); await V.turn(M, 300, 60); await V.ok('turned further'); await fit();
    await U.press('Plan', 1400); await V.ok('Plan'); for (const [id, n] of [['q1', 5], ['g1', 6], ['fr3', 7], ['n2', 4], ['g3', 4]]) { await fit(); await V.zoom(M, id, n); await V.ok('Plan, near ' + id, 'plan_' + id); } await U.press('3D', 1400); await fit();
    // in a room: nearer, so that its door lies under the bar at the bottom
    await H.room('g2'); await V.ok('a room'); await U.press('Devices', 1300); await V.ok('a room, Devices', 'room'); await U.key('Escape', 900); await fit(); for (const n of [2, 2, 3]) { await V.zoom(M, 'g2', n); await V.ok('a room, nearer'); } await U.shot('near'); await fit(); await V.turn(M, 260, -80); await V.ok('a room, turned');
    // the view bar's menu
    await U.press('More view', 700); await V.ok('with the menu of the view open', 'menu');
  } else {
    await U.edit(); if (chat) await U.press('Chat', 1300); await fit(); await V.ok('the farm');
    const door = (id) => U.peek((id) => { const c = window.__l3 || window.__flow, rm = c.rooms.find((r) => r.id === id), d = rm.DR.find((x) => x.main) || rm.DR[0], w = c.wpos(rm, d.px + d.nx * 1.2, 0, d.pz + d.nz * 1.2); return [w.x, w.z]; }, id);
    await U.press('Add path', 800); for (const id of ['n1', 'g1']) { const s = await M.screen(await door(id)); await U.at(s.x, s.y, 700); } await U.key('Enter', 1500); U.ok(await U.peek(() => !!(window.__l3 || window.__flow).pathSel), 'a path is picked, its card is open'); await V.ok('with the card of a path', 'path');
    for (const [id, n] of [['fr3', 3], ['g2', 3], ['n2', 5]]) { await fit(); await V.zoom(M, id, n); await V.ok('the path card, near ' + id, 'path_' + id); }
    // the map is slid by hand, a little at a time: no name shows half on the way
    { const f = await M.fr(), p = await M.spot('none') || { x: f.x + 700 * f.k, y: f.y + 480 * f.k }; let bad = 0; await P.mouse.move(p.x, p.y); await P.mouse.down(); for (let i = 1; i <= 16; i++) { await P.mouse.move(p.x - i * 14 * f.k, p.y - i * 5 * f.k); await U.wait(60); if (i % 3 === 0 && (await V.under()).filter((q) => / px under /.test(q)).length) bad++; } await P.mouse.up(); await U.wait(500); U.ok(!bad, 'while the map moves: half names in ' + bad + ' of 5 pictures'); }
    await U.key('Escape', 600); await M.home(); await fit(); await V.turn(M, 300, 40); await V.ok('turned', 'turned');
  }
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
