// D28 touch: a swipe up or down in the list of pen types scrolls it, also when it starts on a pen type; a pull sideways still takes the pen type to the lane. The parts of a pen the same
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD28', async (U) => {
  await U.farm(); await U.edit(); const T = await require('../touch_hand.cjs')(U); await U.press('Plan', 1500); await U.press('Add room', 1200); await U.at(880, 600, 2000); await U.press('Add the first lane', 1500);
  const st = () => U.peek(() => { const e = document.querySelector('[data-pre]') || document.querySelector('[data-edpart]'), w = e && e.closest('[data-scroll]'); return w ? w.scrollTop : -1; });
  const row = (sel, n) => U.peek(([sel, n]) => { const w = document.querySelector(sel).closest('[data-scroll]').getBoundingClientRect(), l = [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((b) => b.top > w.top + 4 && b.bottom < w.bottom - 4), b = l[n < 0 ? l.length + n : n]; return { x: b.left + b.width / 2, y: b.top + b.height / 2, n: l.length }; }, [sel, n]);
  const pens = async () => ((await U.state()).room || {}).pens;
  const swipe = async (a, b) => { await T.hold(a, b, 14); const on = await U.peek(() => { const F = window.__flow.FL; return !!((F.drag && F.drag.on) || (F.ed && F.ed.drag && F.ed.drag.on)); }); await T.up(1200); return on; };
  const a = await row('[data-pre]', -1), n0 = await pens(); let on = await swipe(a, { x: a.x, y: a.y - 260 }); const s1 = await st(); await U.shot('up'); U.ok(s1 > 100 && !on, 'a swipe up that starts on a pen type scrolls the list (' + Math.round(s1) + ')');
  const b = await row('[data-pre]', 0); on = await swipe(b, { x: b.x + 6, y: b.y + 330 }); const s2 = await st(); U.ok(s2 < s1 - 60 && !on, 'and back down (' + Math.round(s2) + ')'); U.ok(await pens() === n0, 'nothing was added');
  await T.tap(await row('[data-pre]', 1), 1400); U.ok(await U.peek(() => { const F = window.__flow.FL; return !!(F.hold || F.count || F.np); }) || await pens() > n0, 'a tap on it still takes it'); await U.shot('tap'); await U.key('Escape', 900);
  if (await st() < 0) { await U.press('Undo', 1200).catch(() => 0); if (await U.find('Add the first lane of pens')) await U.press('Add the first lane of pens', 1500); }
  const n1 = await pens(), c = await row('[data-pre]', 0), to = await U.pt(300, 900); await T.hold(c, { x: to.x, y: to.y }, 20); await U.shot('side'); await T.up(1800); await U.shot('side_end'); U.ok(await pens() > n1, 'pulled sideways to the room it adds pens: ' + await pens());
});
