// F23, F24: at every quarter and every half quarter turn, in 3D and in Plan, what is open is wholly in the free part of the window; there and back gives the same picture. (round 42)
//   VW=1280 VH=720 and CHAT=0 (the chat put away) for the other windows; EDIT=1 the same in Edit layout; LV=farm,zone,sec,g1,g3 which levels
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), E = process.env;
walk('zF23', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), ed = !!E.EDIT;
  // the rooms of the level: how far their corners are out of the free part of the map (0: in), and the picture in six numbers
  const see = () => U.peek((ed) => {
    const f = window.__flow || window.__l3, u = f.ui(), T = f.T, W = f.W, H = f.H, I = f.insets(u), rs = f.rooms.filter((r) => (u.view === 'room' ? r.id === u.roomId : f.inScope(r.r, u))), v = new T.Vector3(); let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    rs.forEach((rm) => { const p = f.fp(rm.r); [[p.x0, p.z0], [p.x1, p.z0], [p.x0, p.z1], [p.x1, p.z1]].forEach((q) => { v.set(q[0] + f.off.x, 0.1, q[1] + f.off.z).project(f.camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }); });
    return { out: Math.round(Math.max(0, I.l - 6 - l, r - (W - I.r + 6), I.t - 14 - t, b - (H - I.b + 14))), box: [l, t, r, b].map(Math.round), fill: Math.round(100 * Math.max((r - l) / (W - I.l - I.r), (b - t) / (H - I.t - I.b))), cam: ['tx', 'ty', 'tz', 'dist'].map((k) => Math.round(f.cam[k] * 10) / 10).concat([Math.round(Math.cos(f.cam.yaw) * 100), Math.round(Math.sin(f.cam.yaw) * 100), Math.round(f.cam.pitch * 100)]).join(' ') };
  }, ed), same = (a, b) => a.split(' ').every((x, i) => Math.abs(x - b.split(' ')[i]) <= (i < 4 ? 0.35 : 1));
  const menu = () => U.has('[data-a="vw:turnLeft"]'), turn = async (d, n) => { if (!(await menu())) await U.press('More view', 400); for (let i = 0; i < (n || 1); i++) await U.press('Turn ' + d, 750); await U.wait(150); };
  const level = async (name) => {
    let s = await see(); const first = s.cam, bad = []; if (s.out) bad.push('opened: ' + s.out);
    for (let i = 1; i <= 8; i++) { await turn('left'); s = await see(); if (s.out > 0 || s.fill < 55) bad.push('left ' + i + ': out ' + s.out + ', fills ' + s.fill + ' %'); if (i === 2) await U.shot(name + '_left2'); if (i === 1 || i === 3 || i === 6) { const was = s.cam; await U.press('Plan', 1250); s = await see(); if (s.out > 0 || s.fill < 55) bad.push('Plan after ' + i + ': out ' + s.out + ', fills ' + s.fill + ' %'); if (i !== 6) await U.shot(name + '_plan' + i); if (i === 6) { const p0 = s.cam; await turn('left'); s = await see(); if (s.out) bad.push('Plan, left 1: out ' + s.out); await U.shot(name + '_planleft'); await turn('right', 2); s = await see(); if (s.out) bad.push('Plan, right 1: out ' + s.out); await turn('left'); s = await see(); if (!same(p0, s.cam)) bad.push('Plan, there and back: ' + p0 + ' / ' + s.cam); } await U.press('3D', 1250); s = await see(); if (!same(was, s.cam)) bad.push('3D again after ' + i + ': ' + was + ' / ' + s.cam); } }
    if (!same(first, s.cam)) bad.push('eight turns: ' + first + ' / ' + s.cam); await turn('right'); s = await see(); if (s.out) bad.push('right 1: out ' + s.out); await turn('left');
    U.ok(!bad.length, name + ': ' + (bad.join(' | ') || 'in the free part at each turn')); if (await menu()) await U.press('More view', 400);
  };
  // (a small window shows the whole screen smaller)
  const vw = +E.VW || 1440, vh = +E.VH || 900, k = Math.min(1, vw / 1440, vh / 900), away = () => U.page.mouse.click((vw - 1440 * k) / 2 + 437 * k, 38 * k);
  await U.farm(); if (E.CHAT === '0') { await away(); await U.wait(1600); U.ok(await U.peek(() => (window.__l3 || window.__flow).W) > 1200, 'the chat is put away'); } if (ed) await U.edit();
  for (const l of (E.LV || 'farm,sec,g1').split(',')) { if (l === 'zone' || l === 'sec') await U.tag(l === 'zone' ? 'Production Zone 1' : 'Gestation', l === 'zone' ? 'zone' : 'sec', 1800); else if (l !== 'farm') { if (ed) { const t = (await U.tags('room')).find((q) => q.room === l); await U.at(t.x, t.y, 2200); } else await V.room(l); } await level(l); }
  // a turned picture, and the chat goes away or comes back
  if (!ed && E.CHAT !== '0') { await turn('left'); const a = await see(); await away(); await U.wait(1800); let s = await see(); await U.shot('chatgone'); U.ok(!s.out && s.fill > 55 && same(a.cam.split(' ').slice(4).join(' ') + '', s.cam.split(' ').slice(4).join(' ')), 'the chat goes: turned as it was, and whole: ' + s.out + ', ' + s.fill + ' %'); await U.press('Chat', 1800); s = await see(); U.ok(!s.out && same(a.cam, s.cam), 'it comes back: the same picture: ' + a.cam + ' / ' + s.cam); }
  U.ok(!U.errs.length, 'no errors');
}, { vw: +E.VW || 1440, vh: +E.VH || 900 });
