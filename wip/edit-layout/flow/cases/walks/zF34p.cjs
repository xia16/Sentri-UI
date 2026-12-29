// zF34p: the pen editor: a width that cannot be is typed and Done pressed at once: the editor says what it is now and stays; the next Done saves. A good number and Done: one press
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF34p', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Room 2', 'room', 2400);
  const w = '[data-fl-in="edw"]', put = async (t) => { await U.tag('A', 'lane', 1200); await U.press('Edit pen', 1500); if (!(await U.has(w))) await U.press('Exact sizes', 700); const b = await U.locBox(U.A.locator(w).first()); await U.page.mouse.click(b.x + 14, b.y + b.height / 2); await U.key('Meta+a', 80); await U.type(t, 200); };
  const done = async () => { const b = await U.find('Done'); await U.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 }); await U.page.mouse.down(); await U.page.waitForTimeout(200); await U.page.mouse.up(); await U.wait(1300); }, ed = () => U.peek(() => { const e = window.__flow.FL.ed; return e ? { w: e.w, msg: e.msg } : null; });
  await put('0.2'); await done(); let e = await ed(); U.say(e); U.ok(!!e && !!e.msg, 'the editor stays and says it: ' + (e && e.msg)); U.ok(!e || (await U.has(w)), 'the number is there'); await U.shot('1stays');
  await U.wait(2600); await done(); U.ok(!(await ed()), 'the next Done saves'); await U.shot('2saved'); for (let i = 0; i < 3; i++) if (await U.has('[data-fl="sameno"]')) await U.tap('[data-fl="sameno"]', 700);
  await U.key('Escape', 700); await U.key('Escape', 700); if (!(await U.tags('lane')).length) await U.tag('Room 2', 'room', 2400); await put('2.4'); await done(); U.ok(!(await ed()), 'a good number: one press on Done'); await U.shot('3good');
}, { vw: 1280, vh: 720 });
