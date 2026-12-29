// S8: nothing comes to stand over the gate without a word: a stall held at the wall of the gate goes there when the gate can step aside, else it says why not
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('qS8', async (U) => {
  const ed = () => U.peek(() => { const f = window.__flow, e = f.FL.ed; if (!e) return null; const W = e.w, L = e.l, banks = e.parts.filter((p) => p.kind === 'stalls').reduce((a, p) => a.concat(f.flEdBankRects(p, W, L)), []); const over = e.parts.filter((p) => p.kind === 'gate' && ['front', 'back', 'left', 'right'].indexOf(p.at) >= 0).some((p) => { const v = p.at === 'left' || p.at === 'right', len = v ? L : W, h = f.flEdHalf(e, 'gate', len, p), c = ((p.pos == null ? 50 : p.pos) - 50) / 100 * Math.max(0, len - 2 * h - 12); return banks.some((b) => { const near = p.at === 'front' ? b.z1 > L / 2 - 36 : p.at === 'back' ? b.z0 < -L / 2 + 36 : p.at === 'left' ? b.x0 < -W / 2 + 36 : b.x1 > W / 2 - 36; const a0 = v ? b.z0 : b.x0, a1 = v ? b.z1 : b.x1; return near && c + h > a0 + 2 && c - h < a1 - 2; }); }); return { stalls: e.parts.filter((p) => p.kind === 'stalls').reduce((a, p) => a + (p.n || 1), 0), over: over, size: W + ' x ' + L, hand: !!e.drag, why: e.drag ? e.drag.why || '' : '', msg: e.msg || '' }; });
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2400); await U.tag('A', 'lane', 1000);
  for (const [g, id] of [['Nursery', 'flatdeck'], ['Sick pigs', 'sick']]) {
    await U.press('Add pens', 700); await U.press('Custom pen', 1500); const sel = '[data-has][aria-label^="' + g + '"]'; if (await U.peek((s) => document.querySelector(s).getAttribute('aria-expanded') === 'false', sel)) await U.tap(sel, 500);
    await U.tap('[data-fl="np:pick:' + id + '"]', 1800); const e0 = await ed();
    for (const [nm, k] of [['mid', 0], ['left', -0.8], ['right', 0.8]]) {
      if (!(await U.has('[data-edpart="stalls"]'))) await U.press('Add part', 700); await U.press('Stalls', 700);
      const c = await U.peek((k) => { const f = window.__flow, g = f.flE.group.position, q = f.flS(new f.T.Vector3(g.x + f.FL.ed.w / 200 * k, 0.06, g.z + f.FL.ed.l / 200 * 0.92)), b = f.renderer.domElement.getBoundingClientRect(); return [q.x + b.left, q.y + b.top]; }, k);
      await U.page.mouse.move(c[0], c[1] - 80, { steps: 6 }); await U.page.mouse.move(c[0], c[1], { steps: 6 }); await U.wait(300); const h = await ed(); await U.shot(id + '_' + nm + '_held'); await U.at(c[0], c[1], 300); const e = await ed(); await U.wait(900); await U.shot(id + '_' + nm);
      /* (refused, the stall stays in the hand and the line says why: round 45) */ const said = /gate/.test(e.msg) || (e.hand && /gate/.test(e.why)); U.ok(!e.over || said, id + ' ' + nm + ': nothing over the gate without a word ' + JSON.stringify([h.why, e])); U.ok(e.stalls === 1 || said, id + ' ' + nm + ': it stands there or says why not'); U.ok(e.size === e0.size, 'the pen keeps its size');
      if ((await ed()).hand) await U.key('Escape', 400); if ((await ed()).stalls) { await U.key('Meta+z', 600); U.ok((await ed()).stalls === 0, 'Undo'); }
    }
    for (let i = 0; i < 3 && await ed(); i++) await U.press('Cancel', 1200);
  }
});
