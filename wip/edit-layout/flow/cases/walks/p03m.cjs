// more that is held with the left button when the right one is pressed: a point of a path, the dot of a zone, a zone, a part of a pen and its dot. And where the right click lands: on a card, on a name, on the bar
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03m', async (U) => {
  const T = require('../keys_hand.cjs')(U), K = require('../hold_hand.cjs')(U), P = U.page; await U.farm(); await U.edit();
  const both = async (name, a, d, shot) => {
    if (!a) return U.ok(false, name + ': not on the map'); const ed = () => U.peek(() => { const e = window.__flow.FL && window.__flow.FL.ed; return e ? JSON.stringify([e.w, e.l, e.parts]) : ''; }), was = (await K.doc()) + (await ed()), s0 = await T.see(); await P.mouse.move(a.x, a.y); await U.wait(150); await P.mouse.down(); await P.waitForTimeout(330);
    for (let i = 1; i <= 12; i++) { await P.mouse.move(a.x + d.x * i / 12, a.y + d.y * i / 12); await P.waitForTimeout(25); } await U.wait(250); if (shot) await U.shot(shot);
    await P.mouse.down({ button: 'right' }); await P.waitForTimeout(80); await P.mouse.up({ button: 'right' }); await U.wait(250); await P.mouse.move(a.x + d.x + 12, a.y + d.y + 6, { steps: 3 }); await P.mouse.up(); await U.wait(900);
    const now = (await K.doc()) + (await ed()), s = await T.see(), n = (q) => /undo:(\d+)/.exec(q)[1]; U.ok(now === was && n(s) === n(s0), name + ' in the hand: the right button puts it back (' + s + ')');
  };
  const tag = async (t, k) => (await U.tags(k)).find((x) => x.text === t);
  await both('A zone', await tag('Isolation Zone', 'zone'), { x: -120, y: 60 }, 'zone');
  await U.press('Add path', 500); for (const p of [[330, 640], [420, 640], [420, 720]]) await U.at(p[0], p[1], 350); await U.key('Enter', 900); await both('A point of a path', (await K.all('[data-ph]', 'data-ph'))[2], { x: 60, y: 30 }, 'point'); U.ok(/pathcard/.test(await T.see()), 'and its card stays open'); await T.undo();
  await U.tag('Isolation Zone', 'zone', 1500); await U.tap('[aria-label*="details:" i]', 900); await both('The dot of a zone', (await K.all('[data-py]', 'data-py'))[0], { x: 50, y: 40 }); for (let i = 0; i < 4 && !/farm \| undo/.test(await T.see()); i++) await U.key('Escape', 800);
  // where the right click lands
  await U.tag('Nursery 1', 'room', 2200); const land = async (name, p) => { await T.rest(); await U.tag('B', 'lane', 800); const q = typeof p === 'function' ? await p() : p; await T.right(q); const s = await T.see(); U.ok(/room z1 n1 \| undo:0$/.test(s), 'a right click ' + name + ' closes the card of the lane (' + s + ')'); };
  await land('on the card', async () => { const b = await U.peek(() => { const e = [...document.querySelectorAll('[data-scroll] div')].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 200 && r.height > 40)[0]; return { x: e.left + 14, y: e.top + 8 }; }); const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U); return V.scr ? V.scr(b) : b; }); await land('on the letter of another lane', () => tag('A', 'lane')); await land('on the top bar', { x: 1000, y: 103 }); await land('on a pen', () => U.pt(200, 900)); await land('beside the room', { x: 900, y: 780 }); await land('on a dot', async () => (await K.dots())[0]);
  // the pen editor
  await U.tag('B', 'lane', 800); await U.tap('[data-fl^="ed:edit:"]', 1600); await both('The dot of a pen', (await K.all('[data-edpull]', 'data-edpull'))[0], { x: 40, y: 40 }, 'penpull'); U.ok(/pen:edit n/.test(await T.see()), 'and the pen stays open');
  await U.tap('[data-fl="ed:addpart"]', 500); { const h = (await K.all('[data-edpart]', 'data-edpart'))[0]; await both('A part from the list', h, { x: 560 - h.x, y: 470 - h.y }, 'part'); } U.ok(/pen:edit/.test(await T.see()), 'and the pen stays open');
});
