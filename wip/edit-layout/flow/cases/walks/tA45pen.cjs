// tA45pen.cjs (A45): a pen is being changed when another page is opened: the change is kept, as with Back, and is one step for Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA45pen', async (U) => {
  const undo = async () => ((await U.buttons()).filter((x) => /^Undo ./.test(x))[0] || 'none').replace(' [undo]', ''), wide = () => U.peek(() => { const f = window.__flow, r = f.M().rooms.find((x) => x.id === 'g1'), t = f.M().types.find((x) => x.id === r.lanes[0].runs[0].type); return t.w; });
  const home = async () => { await U.press('Home', 1800); await U.press('Farm view', 4500); await U.edit(); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2300); const w0 = await wide(); await U.tag('A', 'lane', 1000); await U.press('Edit pen', 2500); await home(); U.ok((await undo()) === 'none' && (await wide()) === w0, 'nothing changed in the pen: no step, ' + (await undo()));
  const vb = () => U.peek(() => { const e = document.querySelector('[data-a="vw:fit"]'), b = e && e.getBoundingClientRect(); return !!b && b.width > 10 && getComputedStyle(e).visibility !== 'hidden' && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) !== null && e.checkVisibility(); }); U.ok(await vb(), 'the 3D, Plan and zoom buttons are there after the visit');
  await U.tag('Gestation 1', 'room', 2300); await U.tag('A', 'lane', 1000); await U.press('Edit pen', 2500); await U.press('Exact sizes', 700); await U.tap('[data-fl-in="edw"]', 400); await U.key('Meta+a', 80); await U.type('0.8', 200); await U.key('Enter', 700); await U.shot('pen'); await home();
  U.ok((await wide()) === 80, 'the pen is 0.8 m wide after the visit: ' + (await wide())); U.ok(/^Undo Change/.test(await undo()), 'and it is one step: ' + (await undo())); await U.shot('back'); U.ok(await vb(), 'the 3D, Plan and zoom buttons are there'); await U.key('Meta+z', 1200); U.ok((await wide()) === w0, 'Undo puts it back: ' + (await wide()));
});
