// After Done, and in a room, no path is still shown in the light green of the one under the pointer
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tPH', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), hot = () => U.peek(() => window.__flow.pathHot || '');
  await U.farm(); await U.edit(); await U.press('Plan', 1300); await H.draw([[20, -62], [90, -62]]); await U.key('Escape', 500); const p = await H.scr(50, -62); await U.hover(p, 600); U.ok((await hot()) === 'p1', 'under the pointer it is light green'); await H.click(p, 900); await U.press('Done', 2500); await U.shot('done'); U.ok((await hot()) === '', 'Farm view: none is (' + (await hot()) + ')');
  await U.edit(); await U.hover(await H.scr(50, -62), 600); await U.tag('Nursery 1', 'room', 2400); U.ok((await hot()) === '', 'in a room: none is'); await U.key('Escape', 1500); await U.hover(await H.scr(50, -62), 600); U.ok((await hot()) === 'p1', 'back on the farm it works as before');
});
