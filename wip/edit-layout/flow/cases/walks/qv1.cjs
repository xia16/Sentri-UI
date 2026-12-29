// round 37, V1: the chat opens or closes, the window gets another size: the place in the middle and the zoom stay, and what was in sight as a whole stays whole
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs'), over = require(process.env.FLOW + '/tools/over.cjs');
walk('qv1', async (U) => { const M = way(U), V = over(U), P = U.page;
  const near = (a, b, w) => { const d = Math.hypot(a.x - b.x, a.z - b.z) * a.px; U.ok(d < 12 && Math.abs(b.px / a.px - 1) < 0.04 && Math.abs(a.yaw - b.yaw) < 0.02, w + ': the middle moved ' + Math.round(d) + ' px, a metre was ' + a.px.toFixed(1) + ' px and is ' + b.px.toFixed(1)); };
  const keep = async (w, shot) => { const a = await V.mid(); if (shot) await U.shot(shot + '_a'); await U.press('Hide chat', 1000); const b = await V.mid(); U.ok(b.W > a.W + 300, w + ': the map is wider'); near(a, b, w + ', chat closed'); if (shot) await U.shot(shot + '_b'); await U.press('Chat', 1000); near(a, await V.mid(), w + ', chat open again'); };
  const whole = async (w) => { U.ok((await V.mid()).all, w + ': all of it is in sight'); await U.press('Hide chat', 1000); const b = await V.mid(); U.ok(b.all, w + ', chat closed: still all of it'); await U.press('Chat', 1000); U.ok((await V.mid()).all, w + ', chat open again: still all of it'); return b; };
  // (with the chat open the names on the farm are short: the room is found by what it is, not by its words)
  const open = async (id, ms) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name of ' + id); await U.at(t.x, t.y, ms || 2300); };
  await U.farm(); await whole('Farm view'); await V.zoom(M, 'fr2', 7); await keep('Farm view, near a room', 'view');
  await V.turn(M, 220, 40); await keep('and turned'); await U.press('Plan', 1500); await keep('and from above', 'plan'); await U.press('3D', 1500);
  // the window: smaller, another shape, and back
  { const a = await V.mid(); await P.setViewportSize({ width: 1280, height: 720 }); await U.wait(900); near(a, await V.mid(), 'a window of 1280 x 720'); await P.setViewportSize({ width: 900, height: 900 }); await U.wait(900); near(a, await V.mid(), 'a window of 900 x 900'); await P.setViewportSize({ width: 1440, height: 900 }); await U.wait(900); near(a, await V.mid(), 'and as it was'); }
  await U.press('Fit to the screen', 1200); await whole('Fit again');
  // turned by hand and whole: it stays whole, and turned
  await V.turn(M, 260, 30); if ((await V.mid()).all) { const y = (await V.mid()).yaw; await whole('the whole farm, turned'); U.ok(Math.abs((await V.mid()).yaw - y) < 0.02, 'and still turned'); }
  await U.press('Fit to the screen', 1200);
  // a room, with a card open, and the page put away and opened again
  await open('g2'); await whole('Farm view, a room'); await V.zoom(M, 'g2', 6); await keep('Farm view, near in a room'); await U.press('Devices', 1300); await keep('with a card open'); await U.key('Escape', 900); await U.press('Up one level', 1300); await U.press('Fit to the screen', 1200);
  await U.edit(); await M.home(); if (!(await U.buttons()).some((b) => /Hide chat/.test(b))) await U.press('Chat', 1300); await U.press('Fit to the screen', 1200); await whole('Edit layout'); await V.zoom(M, 'fr2', 6); await keep('Edit layout, near a room', 'edit'); await M.home(); await U.press('Fit to the screen', 1200);
  await open('fr2'); await whole('Edit layout, a room'); await U.tag('B', 'lane', 1200); await V.zoom(M, 'fr2', 5); await keep('Edit layout, near in a room, a lane picked', 'room'); await U.key('Escape', 900);
  // the chat closes while the view still flies: it arrives where it was going
  await M.home(); await U.press('Fit to the screen', 1200); await open('n1', 250); await U.press('Hide chat', 1800); U.ok((await V.mid()).all, 'closed while a room opens: the room is in sight'); const z = await V.mid(); await U.press('Fit to the screen', 1300); near(await V.mid(), z, 'and framed as Fit frames it');
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
