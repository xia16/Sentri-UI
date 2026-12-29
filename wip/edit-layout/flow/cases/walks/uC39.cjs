// C39: Done, another tab, a button of the bar or a level up while a path is being drawn: what was drawn so far is finished as a path, with an Undo. One point alone is let go
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC39', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), n = () => U.peek(() => (window.__flow.M().paths || []).length), on = () => U.peek(() => !!window.__flow.pathDraw);
  const two = async () => { await U.press('Add path', 900); await H.click({ x: 200, y: 690 }, 500); await H.click({ x: 420, y: 800 }, 500); };
  await U.farm(); await U.edit(); const n0 = await n();
  await two(); await U.shot('drawing'); await U.press('Done', 1500); await U.shot('done'); await U.edit(); U.ok(await n() === n0 + 1, 'Done: the path is there', await n()); await U.shot('done2');
  await U.key('Meta+z', 1200); U.ok(await n() === n0, 'Undo takes it away', await n()); await U.key('Meta+Shift+z', 1200); U.ok(await n() === n0 + 1, 'Redo brings it back', await n()); await U.key('Meta+z', 1200);
  await two(); await U.press('Add room', 1200); await U.shot('addroom'); U.ok(await n() === n0 + 1 && !await on(), 'Add room: the path is there', await n()); await U.key('Escape', 900); await U.key('Meta+z', 1200); U.ok(await n() === n0, 'Undo takes it away', await n());
  await two(); await U.press('Add zone', 1200); U.ok(await n() === n0 + 1, 'Add zone: the path is there', await n()); await U.key('Escape', 900); await U.key('Meta+z', 1200);
  await two(); await U.key('Escape', 900); await U.shot('esc'); U.ok(await n() === n0, 'Escape still lets the drawing go', await n()); await U.key('Escape', 700);
  await U.press('Add path', 900); await H.click({ x: 200, y: 690 }, 500); await U.press('Add room', 1200); U.ok(await n() === n0 && !await on(), 'one point is no path', await n()); await U.key('Escape', 900);
  await two(); await U.press('Home', 1500); await U.shot('home'); await U.farm(); await U.shot('back'); U.ok(await n() === n0 + 1, 'the Home tab: the path is there', await n());
});
