// B30, B31, B24 with B32: a card that lies over Select closes first and the picked pens stay; the bar shows the actions there is room for; the chat counts sows, not pens. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB30', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), esc = async () => { await U.key('Escape', 1300); };
  const sel = () => U.peek(() => { const c = window.__l3; return [c.ovS().selecting ? 'select' : c.ovS().picking ? 'pick' : '', (c.ui().psel || []).join(' ')].join(':'); });
  const acts = () => U.peek(() => [...document.querySelectorAll('[data-a^="act:"]')].map((e) => e.innerText.trim()));
  const wide = () => U.peek(() => { const n = document.querySelector('[data-a="selcancel"]'), b = n && n.closest('[data-zone]') || (n && n.parentElement); if (!b) return null; const r = b.getBoundingClientRect(), c = n.getBoundingClientRect(), a = [...b.querySelectorAll('button')].map((e) => e.getBoundingClientRect()); let over = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { if (a[i].width && a[j].width && Math.min(a[i].right, a[j].right) - Math.max(a[i].left, a[j].left) > 1 && Math.min(a[i].bottom, a[j].bottom) - Math.max(a[i].top, a[j].top) > 1) over++; } return { w: Math.round(r.width), gap: Math.round(r.right - c.right), over: over, inside: a.every((x) => x.left >= r.left - 1 && x.right <= r.right + 1) }; });
  await U.farm(); await V.room('fr2'); const start = async () => { await U.press('Select', 1200); await V.pen('A3', 900); await V.pen('A5', 900); };
  await start(); let s = await see('A3, A5'); U.ok(/^2 sows/.test(s.chip), 'two sows: ' + s.chip); const a0 = await acts(); U.say('actions', a0, await wide());
  for (const [n, a] of [['Search', '[data-a="find"]'], ['Pigs', '[data-a="pigspanel"]'], ['Devices', '[data-a="devices"]']]) {
    await U.tap(a, 1300); const a1 = await acts(), w = await wide(); await U.shot('over_' + n); U.say(n + ' over it', a1, w); U.ok(a1.length >= 2 && w && w.inside && !w.over, 'B31: beside the card at least two actions, all in the bar');
    await esc(); s = await see('Esc'); U.ok((await sel()) === 'select:A3 A5' && !s.card, 'B30: Esc closes ' + n + ' and A3 and A5 stay picked: ' + (await sel()));
  }
  await U.tap('[data-a="pigspanel"]', 1300); const p = await V.penPt('B2'); await U.page.mouse.click(p.x, p.y, { button: 'right', delay: 150 }); await U.wait(1300); U.ok((await sel()) === 'select:A3 A5' && !(await V.txt()), 'a right click does the same: ' + (await sel()));
  await U.tap('[data-a="devices"]', 1300); { await U.press('Camera 1', 1300); s = await see('a page of Devices'); await esc(); s = await see('Esc 1'); await esc(); s = await see('Esc 2'); U.ok((await sel()) === 'select:A3 A5', 'a page of the Devices card, step by step: ' + (await sel())); while (await V.txt()) await esc(); }
  await esc(); U.ok(!(await sel()).replace(':', ''), 'the next Esc ends Select: ' + (await sel()));
  // a batch that was open before Select: its card goes first too, and the pens that were picked stay
  await V.pen('A7'); await U.press('Batch 32', 1200); await U.press('Select', 1300); await V.pen('A9', 900); await V.pen('A10', 900); s = await see('two pens over a batch'); U.ok(/^2 sows/.test(s.chip), 'the chat says what is picked, not the batch: ' + s.chip); await esc(); s = await see('Esc'); U.ok((await sel()) === 'select:A9 A10' && !s.card && !s.batch, 'Esc closes the batch, A9 and A10 stay: ' + (await sel())); await esc();
  // ----- B32 empty pens, B24 group pens, sows and boars
  await V.up(); await V.room('sick'); await U.press('Select', 1100); await V.pen('A2', 900); s = await see('one empty pen'); await V.pen('B2', 900); s = await see('two empty pens'); await U.shot('empty2'); U.ok(/^2 pens/.test(s.chip), 'B32: two empty pens: ' + s.chip); await V.pen('A1', 900); s = await see('and a sow'); U.ok(/^1 sow\b/.test(s.chip), 'with a sow: ' + s.chip); await esc();
  await V.up(); await V.room('g3'); await U.press('Select', 1100); await V.pen('A1', 900); s = await see('g3 one'); await V.pen('A2', 900); await V.pen('A3', 900); s = await see('g3 three'); await U.shot('group3'); const n = (/(\d+) sows from 3 pens/.exec(s.foot) || [])[1]; U.ok(n && s.chip.indexOf(n + ' sows') === 0, 'B24: the chat says as many sows as the bar: ' + n + ' | ' + s.chip); await esc();
  await V.up(); await V.room('g1'); await U.press('Select', 1100); await V.pen('D3', 900); await V.pen('E2', 900); s = await see('a sow and a boar'); await U.shot('mix'); U.ok(/^2 pigs/.test(s.chip) || !/boar/.test(JSON.stringify(await V.who('g1'))), 'a sow and a boar are pigs: ' + s.chip); await esc();
  await V.up(); await V.room('n1').catch(() => 0); if ((await V.view()) === 'room') { await U.press('Select', 1100); await V.pen('A1', 900); await V.pen('A2', 900); s = await see('nursery'); U.ok(/^2 pens/.test(s.chip), 'weaners are counted by pen: ' + s.chip); await U.shot('nursery'); }
  U.ok(!U.errs.length, 'no errors');
});
