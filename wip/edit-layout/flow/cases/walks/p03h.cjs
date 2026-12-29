// things held with the left button: pressing the right one puts them back, as Esc does. And what the right button does besides: it slips up to 8 px, and pressed and pulled it turns the view
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03h', async (U) => {
  const T = require('../keys_hand.cjs')(U), K = require('../hold_hand.cjs')(U), P = U.page; await U.farm(); await U.edit();
  const both = async (name, a, d, shot) => {
    const was = await K.doc(); await P.mouse.move(a.x, a.y); await U.wait(150); await P.mouse.down(); await P.waitForTimeout(330);
    for (let i = 1; i <= 12; i++) { await P.mouse.move(a.x + d.x * i / 12, a.y + d.y * i / 12); await P.waitForTimeout(25); } await U.wait(250); if (shot) await U.shot(shot);
    await P.mouse.down({ button: 'right' }); await P.waitForTimeout(80); await P.mouse.up({ button: 'right' }); await U.wait(250); await P.mouse.move(a.x + d.x + 12, a.y + d.y + 6, { steps: 3 }); await P.mouse.up(); await U.wait(900); if (shot) await U.shot(shot + '_right');
    const now = await K.doc(), s = await T.see(); U.ok(now === was && /undo:0/.test(s), name + ' in the hand: the right button puts it back (' + s + ')'); if (now !== was) await T.undo();
  };
  const tag = async (t, k) => { const q = (await U.tags(k)).find((x) => x.text === t); return { x: q.x, y: q.y }; };
  await both('A room', await tag('Quarantine 1', 'room'), { x: -160, y: 30 }, 'room');
  // slips of the hand, and a pull
  const yaw = () => U.peek(() => Math.round(window.__flow.cam.yaw * 1000)); await U.press('Add zone', 500);
  for (const s of [3, 8]) { if (!/tool:zone/.test(await T.see())) await U.press('Add zone', 500); await T.right(null, s); U.ok(!/tool/.test(await T.see()), 'a right click that slips ' + s + ' px still lets go of the new zone'); }
  await U.press('Add zone', 500); const y0 = await yaw(); await P.mouse.move(700, 640); await P.mouse.down({ button: 'right' }); await P.mouse.move(820, 640, { steps: 8 }); await P.mouse.up({ button: 'right' }); await U.wait(500); const y1 = await yaw(); U.ok(y0 !== y1 && /tool:zone/.test(await T.see()), 'pressed and pulled it turns the view, and the zone stays in the hand: ' + y0 + ' ' + y1);
  await P.mouse.move(820, 640); await P.mouse.down({ button: 'right' }); await P.mouse.move(700, 640, { steps: 8 }); await P.mouse.up({ button: 'right' }); await U.wait(500); await T.right(); await U.press('Fit to the screen', 900).catch(() => 0);
  // in a room
  await U.tag('Nursery 1', 'room', 2200);
  await both('A lane', await tag('B', 'lane'), { x: 70, y: 0 }, 'lane'); await both('A door', await (async () => { const t = (await U.tags('door'))[0]; return { x: t.x, y: t.y }; })(), { x: 40, y: 10 });
  await T.rest(); await both('A device', await K.dev('temp'), { x: 25, y: 60 }, 'dev'); await T.rest();
  await U.tag('B', 'lane', 800); for (const d of (await K.dots()).filter((q) => /^(pens|deep|wide)$/.test(q.k)).slice(0, 2)) await both('The dot ' + d.k, d, { x: 40, y: -40 });
  await T.rest(); await U.tap('[data-fl="rsz:open"]', 700); { const w = (await K.dots()).find((q) => /^wall/.test(q.k)); if (w) await both('A wall', w, { x: 50, y: 20 }); else U.ok(false, 'no dot on a wall'); }
});
