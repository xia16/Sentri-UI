// A2: an empty zone whose card is closed has its four dots, and the line at the bottom is about them, not about a room that is not there
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA2', async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500);
  await U.press('Add zone', 900); await U.drag({ x: 260, y: 160 }, { x: 620, y: 380 }, { ms: 1500 }); await U.key('Enter', 900); await U.key('Escape', 1200); await U.hover({ x: 800, y: 700 }, 900); await U.shot('1closed');
  let s = await H.st(); U.ok(/dot/.test(s.line) && /zone/.test(s.line), 'the line speaks of the dots: ' + s.line);
  // a click on free ground picks nothing, the line stays; at the farm it speaks of rooms again
  await U.press('Up one level', 1500); await U.hover({ x: 800, y: 760 }, 900); s = await H.st(); U.ok(/room/.test(s.line), 'at the farm it speaks of rooms: ' + s.line); await U.shot('2farm');
  // the same in the zone whose only room was taken out
  await U.tag('Isolation Zone', 'zone'); await U.press('Zone details: name, rooms, delete'); await U.press('Add or take out rooms'); await U.tag('Quarantine 1', 'room', 1500); await U.key('Escape', 900); await U.key('Escape', 1200); await U.hover({ x: 40, y: 500 }, 900); s = await H.st(); await U.shot('3iso'); U.ok(/dot/.test(s.line), 'also in a zone that was emptied: ' + s.line);
});
