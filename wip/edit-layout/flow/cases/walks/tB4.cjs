// B4: Add the first room never lies over a name, a dot or a room, however small the ground is on the screen
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const PART = process.env.PART || 'out';
walk('tB4_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit();
  const look = async (w) => { const f = await H.first(); return U.ok(f && !f.on.length, w + ': ' + JSON.stringify(f)); };
  if (PART === 'tiny') { // an empty farm, a zone of 6 x 6 m
    for (const z of ['Production Zone 1', 'Isolation Zone']) { await U.tag(z, 'zone'); await U.press('Zone details: name, rooms, delete'); const b = (await U.buttons()).find((x) => /^Delete zone/.test(x)); await U.press(b.replace(/ \[.*$/, ''), 2200); }
    await U.press('Add zone', 1500); await U.drag({ x: 700, y: 450 }, { x: 712, y: 458 }, { ms: 1600 }); await U.shot('1card'); await look('card open'); await U.press('Close', 1300); await U.shot('2back'); await look('card closed'); await U.press('Plan', 1500); await look('Plan'); await U.press('Zoom in', 700); await U.press('Zoom in', 700); await look('zoomed in'); await U.shot('3in');
    await U.press('Add the first room', 2400); const s = await H.st(); U.ok(s.at[0] === 'room' && s.rooms.length === 1, 'it adds the room'); return;
  }
  await U.press('Add zone', 1300); await H.click(await H.pt(20, 34), 1800); await U.shot('0new'); await look('new'); await U.press('Close', 1300); await look('back');
  for (let i = 1; i <= 7; i++) { await U.press('Zoom out', 600); await look('zoomed out ' + i); if (i % 2 === 0) await U.shot('out' + i); }
  await U.press('Plan', 1500); await look('Plan'); await U.shot('plan'); for (let i = 1; i <= 4; i++) { await U.press('Zoom in', 600); await look('Plan, zoomed in ' + i); } await U.shot('planin');
  // the map is dragged: it goes along
  await U.drag({ x: 500, y: 700 }, { x: 760, y: 560 }, { ms: 900 }); await look('map dragged'); await U.shot('dragged');
});
