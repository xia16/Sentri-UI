// E24: the large picture of a pen lies over the map only for the moment: letters and the door's name under it are there when it has closed
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE24', async (U) => {
  const seen = async () => (await U.tags()).filter((t) => /lane|door/.test(t.kind)).map((t) => t.text).sort().join(' ');
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500); await U.press('Show chat', 900);
  await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl^="rmturn:"]', 1700); await U.key('Escape', 1500);
  for (const plan of [true, false]) {
    await U.press(plan ? 'Plan' : '3D', 2500); await U.tag('B', 'lane', 1500); const a = await seen();
    for (let k = 0; k < 2; k++) {
      const b = await U.locBox(U.A.locator('[data-fl="swap:0"]').first()); await U.page.mouse.move(b.x + 20, b.y + b.height / 2, { steps: 8 }); await U.wait(1500);
      U.ok(await U.peek(() => { const c = document.querySelector('[data-hovcard]'); return !!c && +getComputedStyle(c).opacity > 0.9; }), 'the large picture is open'); if (!k) await U.shot(plan ? 'open' : 'open3d');
      await U.page.mouse.move(600 + k * 40, 650 - k * 60, { steps: 10 }); await U.wait(2500); const c = await seen(); U.ok(c === a, (plan ? 'Plan' : '3D') + ': all letters and the door are still there (' + a + ' / ' + c + ')'); if (!k) await U.shot(plan ? 'closed' : 'closed3d');
    }
    await U.key('Escape', 1000);
  }
});
