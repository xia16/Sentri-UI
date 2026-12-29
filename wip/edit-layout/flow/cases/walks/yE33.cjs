// E33: a sensor or a fan goes on a wall by a click on the wall itself, and the dashed ring is there where the click puts it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const st = () => { const f = window.__flow, r = f.flRoom(), g = document.querySelector('[data-devgh]'), b = g && g.getBoundingClientRect(), d = r && r.devices.slice(-1)[0], L = d && [...f.labels.values()].find((q) => q.devId === d.id && q.el.isConnected), k = L && L.el.getBoundingClientRect(); return { view: f.ui().view, n: r ? r.devices.length : 0, last: d ? d.kind + ':' + (d.wall == null ? 'floor' : d.wall) : '', add: f.FL && f.FL.add, gh: g && g.style.display !== 'none' ? [b.left + 20, b.top + 20] : null, at: k ? [k.left + k.width / 2, k.top + k.height / 2] : null }; };
walk('yE33', async (U) => {
  await U.farm(); await U.edit();
  for (const plan of [false, true]) {
    await U.tag('Sick room', 'room', 2600); if (plan) await U.press('Plan', 1500);
    const s = await U.peek(() => window.__flow.flSize());
    for (const kind of ['nh3', 'temp', 'fan']) for (const [wall, u, v] of [['back', s.W * 0.42, s.L + 12], ['left', -12, s.L * 0.6], ['right', s.W + 12, s.L * 0.6], ['front', s.W * 0.8, -12]]) {
      if (plan && kind === 'temp') continue;
      const n0 = (await U.peek(st)).n; await U.press('Add device', 500); await U.tap('[data-fl="devk:' + kind + '"]', 600);
      const p = await U.pt(u, v); await U.hover({ x: p.x - 4, y: p.y - 3 }, 150); await U.hover(p, 350); const h = await U.peek(st);
      U.ok(h.gh, kind + ' ' + wall + (plan ? ' in Plan' : '') + ': the ring is shown on the wall');
      if (kind === 'nh3' || wall === 'back') await U.shot(kind + '_' + wall + (plan ? '_plan' : ''));
      await U.page.mouse.down(); await U.wait(180); await U.page.mouse.up(); await U.wait(800);
      const q = await U.peek(st); U.ok(q.n === n0 + 1 && q.last === kind + ':' + wall, kind + ' ' + wall + ': it hangs there (' + q.last + ')');
      if (h.gh && q.at) U.ok(Math.hypot(h.gh[0] - q.at[0], h.gh[1] - q.at[1]) < 60, '  and its mark is near where the ring was (' + Math.round(Math.hypot(h.gh[0] - q.at[0], h.gh[1] - q.at[1])) + ' px)');
      if (kind === 'nh3' && wall === 'back') await U.shot('placed' + (plan ? '_plan' : ''));
      if (q.n > n0) { await U.key('Escape', 300); await U.tap('[data-fl="undo"]', 600); } U.ok((await U.peek(st)).n === n0, '  one Undo takes it off');
      if ((await U.peek(st)).add) await U.key('Escape', 300);
    }
    // far beside the room a click still ends the step
    await U.press('Add device', 500); await U.tap('[data-fl="devk:nh3"]', 600); const far = await U.pt(-420, s.L * 0.5); await U.hover(far, 300); U.ok(!(await U.peek(st)).gh, 'four metres beside the room there is no ring');
    await U.page.mouse.down(); await U.wait(150); await U.page.mouse.up(); await U.wait(800); U.ok(!(await U.peek(st)).add, 'and a click there ends the step');
    if (!plan) { while ((await U.peek(st)).view === 'room') { await U.key('Escape', 900); } }
  }
});
