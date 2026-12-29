// D27 touch, the walls of a room: one finger drags a wall by its dot, a second one counts for nothing
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD27d', async (U) => {
  await U.farm(); await U.edit(); const T = await require('../touch_hand.cjs')(U); await U.press('Plan', 1500); await U.tag('Quarantine 1', 'room', 2500); await U.tap('[data-fl="rsz:open"]', 900);
  const doc = () => U.peek(() => JSON.stringify([window.__flow.M().rooms.map((r) => { const q = Object.assign({}, r); delete q.base; return q; }), (document.querySelector('[data-flow]') || document.body).innerText.replace(/\s+/g, ' ')])); T.look = doc;
  const dots = () => U.peek(() => [...document.querySelectorAll('[data-pull^="wall"]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-pull'), x: b.left + b.width / 2, y: b.top + b.height / 2 }; })), fr = await U.locBox(U.A.locator('canvas').first()), b0 = await U.peek(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { x: b.left, y: b.top }; });
  const w = await dots(); U.say(JSON.stringify(w)); await U.shot('dots'); if (!U.ok(w.length > 0, 'the walls have dots')) return;
  for (const d of w.filter((q) => /x1|z0|x0|z1/.test(q.k)).slice(0, 4)) {
    const p = { x: d.x + fr.x - b0.x, y: d.y + fr.y - b0.y }, x = /x/.test(d.k), to = { x: p.x + (x ? 46 : 0), y: p.y + (x ? 0 : -46) }, d0 = await doc();
    await T.hold(p, to); const h = await doc(); await T.up(); const e = await doc(); U.ok(e !== d0, d.k + ': one finger drags it'); await U.key('Control+z', 1300);
    await T.hold(p, to); const h2 = await doc(), s = await T.stir(to, { x: 300, y: 300 }), l = await doc(); await U.shot(d.k.replace(/\W/g, '_')); U.ok(s === h2 && l === h2, d.k + ': a second finger does not move it'); await T.up(); U.ok(await doc() === e, d.k + ': it ends where the first finger was'); await U.key('Control+z', 1300); }
});
