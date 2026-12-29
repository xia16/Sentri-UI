// tundo.cjs: the arrow of Undo says what the message says: a space that is taken away is called by its name, not "the pens" or "lane E"
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tundo', async (U) => {
  const undo = async () => ((await U.buttons()).filter((x) => /^Undo ./.test(x))[0] || 'none').replace(' [undo]', ''), msg = () => U.peek(() => (window.__flow.FL || {}).msg || '');
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2300);
  // a space at the end of a lane
  await U.press('Add space', 900); const l = await U.peek(() => [...document.querySelectorAll('[data-fl]')].map((e) => e.getAttribute('data-fl')).filter((x) => /^(spot|endrow|stat|side)/.test(x))); U.say(l.join(' '));
  await U.tap('[data-fl="' + (l.find((x) => /^stat/.test(x)) || l[0]) + '"]', 1100); await U.type('Feed room'); await U.key('Enter', 600); await U.shot('space');
  const del = (await U.peek(() => [...document.querySelectorAll('[data-panel] [data-fl]')].filter((e) => /elete|emove/.test(e.innerText + (e.getAttribute('aria-label') || ''))).map((e) => e.getAttribute('data-fl')))); U.say(del.join(' ')); await U.tap('[data-fl="' + (del.find((x) => /^(gdel|delrun)/.test(x)) || del[0]) + '"]', 1000);
  U.say(await msg()); U.ok(/Feed room/.test(await msg()) && /Feed room/i.test(await undo()), 'at the end of a lane: "' + (await msg()) + '", the arrow: "' + (await undo()) + '"'); await U.shot('gone'); await U.tap('[data-fl="undo"]', 1000); await U.key('Escape', 500); await U.key('Escape', 500);
  if ((await U.peek(() => window.__flow.ui().view)) !== 'room') await U.tag('Gestation 1', 'room', 2300);
  // a space beside the lanes, alone in its lane
  await U.press('Add space', 900); await U.tap('[data-fl="' + l.find((x) => /^spot:4/.test(x)) + '"]', 1100); await U.type('Boar pen'); await U.key('Enter', 600); await U.shot('alone'); const d2 = (await U.peek(() => [...document.querySelectorAll('[data-panel] [data-fl]')].filter((e) => /elete|emove/.test(e.innerText + (e.getAttribute('aria-label') || ''))).map((e) => e.getAttribute('data-fl')))); U.say(d2.join(' ')); await U.tap('[data-fl="' + (d2.find((x) => /dellane/.test(x)) || d2[0]) + '"]', 1000);
  U.ok(/Boar pen/.test(await msg()) && /Boar pen/.test(await undo()), 'alone in its lane: "' + (await msg()) + '", the arrow: "' + (await undo()) + '"'); await U.shot('gone2');
});
