// D29: the dot at the end of a path on open ground says what it does, and not that it leads to another door
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD29', async (U) => {
  const line = () => U.peek(() => [...document.querySelectorAll('[data-guide]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join()); await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.press('Add path', 900); await U.at(560, 250, 600); await U.at(800, 250, 600); await U.press('Finish path', 1400);
  await U.hover({ x: 800, y: 250 }, 900); await U.shot('end'); let t = await line(); U.ok(/^Drag the dot/.test(t) && !/door/.test(t), 'on the end: ' + t); await U.hover({ x: 680, y: 250 }, 900); t = await line(); U.ok(/bend/.test(t), 'on the middle: ' + t);
});
