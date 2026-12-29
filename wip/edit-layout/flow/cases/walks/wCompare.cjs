// Compare with the card of a sow beside it: the map makes room for both cards, so that the open room and the sow that was clicked are seen, in 3D and in Plan, with the chat and without; Esc and the right button close her card first, and only that; after the X the same sow opens again
process.env.DBG = process.env.DBG || '1'; // (it looks into the page of Farm view)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wCompare', async (U) => {
  const V = require('../../tools/viewhands.cjs')(U);
  // the pens of the open room whose middle lies under a card or outside the map
  const under = () => U.peek(() => {
    const f = window.__l3, rm = f.rooms.find((r) => r.id === f.ui().roomId), b = f.renderer.domElement.getBoundingClientRect(), C = [...document.querySelectorAll('[data-zone="panel"],[data-zone="her"]')].map((e) => e.getBoundingClientRect());
    return rm.pens.filter((p) => { const w = f.wpos(rm, p.x, f.Y.YF, p.z).clone().project(f.camera), x = b.left + (w.x + 1) / 2 * b.width, y = b.top + (1 - w.y) / 2 * b.height; return x < b.left || x > b.right || y < b.top || y > b.bottom || C.some((c) => x > c.left && x < c.right && y > c.top && y < c.bottom); }).map((p) => p.code);
  });
  const st = () => U.peek(() => { const O = window.__l3.ovS(); return O.panel + (O.panel === 'compare' && O.her ? '+' + O.her : ''); }), right = async () => { const q = await V.scr({ x: 520, y: 760 }); await U.page.mouse.click(q.x, q.y, { button: 'right' }); await U.wait(1200); };
  const see = async (t) => { const l = await under(); U.ok(l.length === 0, t + ': every pen is seen (' + l.length + ' are not' + (l.length ? ': ' + l.slice(0, 6).join(' ') : '') + ')'); };
  await U.farm(); await V.room('fr2'); await V.pen('A9'); await U.press('Batch 32', 1200); await U.press('All dates', 1000); await U.tap('[data-a="donetask"]', 1200); await U.press('Compare', 2200);
  await V.pen('A7', 2200); U.ok((await st()) === 'compare+A7', 'her card beside Compare: ' + (await st())); await U.shot('3d'); await see('3D, chat open');
  await U.key('Escape', 1500); U.ok((await st()) === 'compare', 'Esc closes her card and nothing else: ' + (await st())); await V.pen('A7', 2000); await right(); U.ok((await st()) === 'compare', 'the right button too: ' + (await st()));
  await V.pen('A7', 2000); if ((await st()) === 'compare+A7') await U.tap('[data-a="herclose"]', 1500); U.ok((await st()) === 'compare', 'the X: ' + (await st())); await V.pen('A7', 2000); U.ok((await st()) === 'compare+A7', 'and the same sow opens again: ' + (await st()));
  await U.press('Plan', 1800); await U.shot('plan'); await see('Plan, chat open'); await U.press('Hide chat', 1800); await U.shot('plan_wide'); await see('Plan, without the chat'); await U.press('3D', 1800); await U.shot('3d_wide'); await see('3D, without the chat');
  await U.key('Escape', 1200); await U.key('Escape', 1200); U.ok((await st()) === 'done', 'two times Esc: her card, then Compare: ' + (await st()));
}, { vw: 1440, vh: 900 });
