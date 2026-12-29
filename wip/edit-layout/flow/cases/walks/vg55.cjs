// Farm view, Pigs: the farm moves into what the card leaves free, so the pens of a kind that is ticked can be seen; without the card it is back in the middle (55). Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg55', async (U) => {
  await U.farm(); await U.wait(800);
  const q1 = () => U.peek(() => { const c = window.__l3, rm = c.rooms.find((x) => x.id === 'q1'), b = c.renderer.domElement.getBoundingClientRect(), p = document.querySelector('[data-zone="panel"]'), xs = rm.pens.map((x) => c.flS(c.wpos(rm, x.x, c.Y.YF, x.z).clone())); return { l: Math.min(...xs.map((q) => q.x)), r: Math.max(...xs.map((q) => q.x)), t: Math.min(...xs.map((q) => q.y)), b: Math.max(...xs.map((q) => q.y)), card: p ? p.getBoundingClientRect().left - b.left : 1e9, W: b.width, H: b.height }; });
  const clear = (q) => q.l > 0 && q.r < Math.min(q.card, q.W) && q.t > 72 && q.b < q.H, say = (q) => Object.keys(q).map((k) => k + ' ' + Math.round(q[k])).join(', ');
  for (const chat of ['Hide chat', 'Show chat']) {
    if (await U.find(chat)) await U.press(chat, 1500); const a = await q1();
    await U.press('Pigs', 1500); const b = await q1(); U.ok(b.card < 1e8 && clear(b), chat + ': with the Pigs card open Quarantine 1 is beside it (' + say(b) + ')');
    await U.tap('[data-a="kind:gilts"]', 1500); const c = await q1(); U.ok(clear(c), chat + ': the gilts can be seen'); await U.shot(chat.replace(' ', '_') + '_gilts');
    await U.tap('[data-a="kind:gilts"]', 900); await U.press('Pigs', 1600); const d = await q1(); U.ok(Math.abs(d.l - a.l) < 6 && Math.abs(d.t - a.t) < 6, chat + ': the card gone, the farm is where it was'); await U.shot(chat.replace(' ', '_') + '_closed');
  }
  // zoomed in on another place, a tick shows where those pigs are
  await U.press('Zoom in', 700); await U.press('Zoom in', 700); await U.press('Zoom in', 900); await U.press('Pigs', 1200); await U.shot('near'); await U.tap('[data-a="kind:gilts"]', 1600); const e = await q1(); U.ok(clear(e) || (e.l > 0 && e.l < e.card && e.t < e.H), 'from near by as well (' + say(e) + ')'); await U.shot('near_gilts');
});
