// L12: a name that was dragged and put back with Esc has no blue ring of the browser round it; who goes by Tab still sees where he is
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uL12b', async (U) => {
  await U.farm(); await U.edit(); await U.press('Plan', 1500);
  const ring = () => U.peek(() => { const a = document.activeElement, f = window.__flow; return a && f.labelsEl.contains(a) ? a.textContent.trim() + ': ' + getComputedStyle(a).outlineStyle : ''; });
  const at = () => U.peek(() => JSON.stringify(window.__flow.M().rooms.map((r) => r.at)));
  for (const [kind, name] of [['room', 'Gestation 2'], ['sec', 'Nursery'], ['zone', 'Isolation Zone']]) {
    const t = (await U.tags(kind)).find((q) => q.text === name), a0 = await at(); await U.page.mouse.move(t.x, t.y); await U.page.mouse.down(); for (let i = 1; i <= 8; i++) await U.page.mouse.move(t.x + i * 5, t.y - i * 6); await U.wait(250); U.ok(await at() !== a0 || await U.peek(() => window.__flow.h.hand()), name + ' is in the hand');
    await U.page.keyboard.press('Escape'); await U.wait(500); await U.shot(kind); const r = await ring(); U.ok(!/auto|solid/.test(r), name + ': no ring round a name after Esc (' + r + ')'); await U.page.mouse.up(); await U.wait(600); U.ok(await at() === a0, name + ' stands where it stood');
    await U.page.keyboard.press('Shift'); await U.wait(200); const q = await ring(); U.ok(!/auto|solid/.test(q), name + ': nor after another key (' + q + ')'); }
  // by Tab the ring is there
  let r = ''; for (let i = 0; i < 40 && !/auto/.test(r); i++) { await U.page.keyboard.press('Tab'); r = await ring(); } await U.shot('tab'); U.ok(/auto/.test(r), 'with Tab the name one stands on has the ring (' + r + ')');
});
