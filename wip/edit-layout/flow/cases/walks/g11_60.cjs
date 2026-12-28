// Reshape walls: one step back after the second change, by the button, by the keys and by Esc with the corner still held: rings, + and size are those of the walls that came back
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g11_60', async (U) => {
  const K = require('../hold_hand.cjs')(U); await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1800); await U.tap('[data-fl="rsz:open"]', 800); await U.press('Reshape walls', 900);
  const [W, L] = await K.size(), ring = async (i) => (await K.dots()).find((d) => new RegExp('^(corner|step):' + i + '$').test(d.k)), out = () => U.peek(() => (window.__flow.flRoom().outline || []).map((p) => p.map(Math.round))), rings = async () => (await K.dots()).filter((d) => /^(corner|step):/.test(d.k)).length;
  const back = async (n, o6) => { const o = await out(), k = await rings(); await U.shot(n); U.ok(JSON.stringify(o) === o6, n + ': the walls are as after the first corner'); U.ok(k === o.length, n + ': ' + k + ' rings for ' + o.length + ' corners'); U.ok(!(await U.has('[data-fl="shape:del"]')), n + ': no corner is picked'); U.ok(!/fit/.test((await U.buttons()).join()), n + ': nothing is said not to fit'); U.ok(!U.errs.length, n + ': no page error (' + U.errs.length + ')'); };
  await K.hold(await ring(2), await K.wall(W * 0.72, L * 0.8)); const o6 = JSON.stringify(await out()); U.ok((await out()).length === 6, 'the first corner is cut off'); const second = async (o) => K.hold(await ring((await out()).findIndex((p) => p[0] < 1 && p[1] > L - 2)), await K.wall(W * 0.25, L * 0.82), o);
  await second({ shot: 'held' }); U.ok((await out()).length === 8, 'and the second'); await U.shot('two'); await U.tap('[data-fl="undo"]', 1500); await back('undo', o6);
  await second(); await U.key('Meta+z', 1500); await back('keys', o6);
  await second({ esc: true }); await back('esc', o6);
  // and it goes on: the corner can be dragged again, brought back, and deleted
  await second(); U.ok((await out()).length === 8, 'the corner is cut off again'); await U.key('Meta+z', 900); await U.key('Meta+Shift+z', 1300); U.ok((await out()).length === 8 && (await rings()) === 8, 'redo: 8 corners, 8 rings'); await U.shot('redo'); const c = await ring(4); await U.at(c.x, c.y, 700); U.ok(await U.has('[data-fl="shape:del"]'), 'a corner that is clicked can be deleted'); U.ok(!U.errs.length, 'no page error');
});
