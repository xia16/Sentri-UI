// S4: the first lane, or the first space, of a new room: nobody touched the door, so nothing is said about it. A door somebody put there and that has to step aside is still spoken of
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes_lib.cjs');
walk('qS4', async (U) => {
  const msg = () => U.peek(() => window.__flow.FL.msg || '');
  await U.farm(); await U.edit(); await K.newRoom(U); await U.key('Escape', 500); await U.press('Add lane', 500); const a = await msg(); await U.shot('lane'); U.ok(!/door/i.test(a), 'first lane: ' + (a || 'nothing said')); await U.press('Group pen', 500); const a2 = await msg(); U.ok(!/door/i.test(a2), 'its first pens: ' + (a2 || 'nothing said')); await U.key('Escape', 500); await U.press('Back', 1800);
  await K.newRoom(U); await U.key('Escape', 500); await U.press('Add space', 500); const b = await msg(); await U.shot('space'); U.ok(!/door/i.test(b), 'first space: ' + (b || 'nothing said')); await U.key('Escape', 500); await U.press('Back', 1800);
  // the door put in the middle by hand, then a lane is put over it
  await K.newRoom(U); await U.key('Escape', 500); const d0 = (await K.st(U)).door, L = (await K.st(U)); const p = await U.pt(d0.u, 0), q = await U.pt(L.W * 0.3, 0); await U.drag(p, q, { steps: 14, hold: 200 }); const d1 = (await K.st(U)).door; await U.shot('moved'); U.say('door', d0, d1); await U.key('Escape', 500);
  await U.press('Add lane', 500); const c = await msg(), d2 = (await K.st(U)).door; await U.shot('over'); U.say('over the door', c, d1 && d1.u, d2 && d2.u); if (d1 && d2 && Math.abs(d1.u - d0.u) > 20 && Math.abs(d2.u - d1.u) > 15) U.ok(/door/i.test(c), 'a door put there by hand is spoken of when it steps aside: ' + c);
});
