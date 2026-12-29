// L12: on an empty farm the line at the bottom is there before Add path, after it and Esc, and after a path was let go; with a zone and no room it says how to go into the zone
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uL12', async (U) => {
  const line = () => U.peek(() => [...document.querySelectorAll('[data-guide],[data-phint],[data-hintbox]')].filter((e) => e.getBoundingClientRect().width > 1 && getComputedStyle(e).opacity !== '0').map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')), is = async (re, m) => { const t = await line(); U.ok(re.test(t), m + ': ' + t); };
  await U.farm(); await U.edit(); await is(/^Drag a room/, 'with rooms');
  for (const z of ['Isolation Zone', 'Production Zone 1']) { await U.tag(z, 'zone', 1500); await U.tap('[aria-label*="details:" i]', 900); const b = (await U.buttons()).find((x) => /^Delete zone/.test(x)); await U.press(b.replace(/ \[.*$/, ''), 2200); }
  await U.wait(7500); await U.shot('empty'); await is(/^Click /, 'empty'); await U.press('Add path', 1200); await is(/^Click /, 'Add path'); await U.key('Escape', 1200); await is(/^Click /, 'after Esc'); await U.shot('esc');
  await U.press('Add path', 900); await U.at(500, 600, 700); await U.at(800, 650, 700); await U.key('Enter', 900); await is(/^Drag /, 'a path is drawn'); await U.shot('drawn'); await U.key('Escape', 900); await is(/^Click /, 'and let go'); await U.shot('pathgo');
  await U.press('Add zone', 900); await U.key('Escape', 900); await is(/^Click /, 'Add zone and Esc'); await U.press('Add zone', 900); await U.at(700, 450, 1500); await U.key('Escape', 1000); await U.key('Escape', 1500); await is(/^(Click|Drag) /, 'one zone, no room'); await U.shot('zonefarm');
});
