// S2: one short line while a list is open in a room: Add device, Add pens, Another kind of pen, and the list of an empty lane
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes_lib.cjs');
walk('qS2', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room', 2600); const L = {};
  await U.press('Add device', 900); L.dev = await K.line(U); await U.shot('dev'); await U.key('Escape', 500);
  await U.tag('B', 'lane', 1000); await U.press('Add pens', 900); L.pens = await K.line(U); await U.shot('pens'); await U.key('Escape', 500);
  await U.tap('[data-fl^="swap:"]', 900); L.swap = await K.line(U); await U.shot('swap'); await U.key('Escape', 600);
  U.say(L); U.ok(/^Click the device to add/.test(L.dev), 'Add device: ' + L.dev); U.ok(/^Click a pen type, or drag it onto a plus/.test(L.pens), 'Add pens: ' + L.pens); U.ok(/^Click the pen type to put in their place/.test(L.swap), 'Another kind of pen: ' + L.swap);
  // what the lines say works: a pen type dragged onto a plus goes in; a click on a type changes the pens
  await U.press('Add pens', 900); const lanes = async () => JSON.stringify((await K.st(U)).lanes), a = await lanes(), b = await U.locBox(U.A.locator('[data-pre]').first()); if (b) { await U.page.mouse.move(b.x + 40, b.y + 20); await U.page.mouse.down(); await U.page.mouse.move(b.x - 60, b.y + 60, { steps: 6 }); L.held = await K.line(U); const t = await U.peek(() => { const f = window.__flow, b = f.flEl.getBoundingClientRect(), q = (f.FL.tg || []).filter((x) => !x.poly)[1]; return { x: q.x + b.left, y: q.y + b.top }; }); await U.page.mouse.move(t.x, t.y, { steps: 14 }); await U.wait(300); await U.shot('held'); await U.page.mouse.up(); await U.wait(1200); U.say('held', L.held, K.brief(await K.st(U))); await U.shot('dropped'); U.ok((await lanes()) !== a, 'a pen type dragged onto a plus goes in'); }
});
