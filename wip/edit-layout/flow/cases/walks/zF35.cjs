// F35: the second click of a double click on Done or on Edit layout presses nothing in the bar that came up under it
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
walk('zF35', async (U) => {
  await U.farm();
  const dbl = async (t, gap) => { const b = await U.find(t), x = b.x + b.width / 2, y = b.y + b.height / 2; await U.page.mouse.move(x, y); await U.wait(300); for (const k of [0, 1]) { U.clicks++; await U.page.mouse.down(); await U.page.waitForTimeout(60); await U.page.mouse.up(); if (!k) await U.page.waitForTimeout(gap); } await U.wait(2500); };
  const plain = () => U.peek(() => { const f = window.__l3, O = f.ovS(); return { vm: f.ui().vm, selecting: !!O.selecting, plan: !!f.ui().plan, view: f.ui().view }; });
  for (const gap of [110, 350]) { await dbl('Edit layout', gap); let s = await plain(); U.ok(s.vm === 'edit' && s.view === 'farm', gap + ' ms: Edit layout is open ' + JSON.stringify(s)); await dbl('Done', gap); s = await plain(); U.ok(s.vm === 'view' && !s.selecting && !s.plan, gap + ' ms: plain Farm view after Done ' + JSON.stringify(s)); }
  await U.shot('done');
  await room(U, 'fr2'); await U.edit(); await dbl('Done', 110); const s = await plain(); U.ok(s.vm === 'view' && !s.selecting && s.view === 'room', 'the same in a room ' + JSON.stringify(s)); await U.shot('room');
  await U.press('Select', 900); U.ok((await plain()).selecting, 'Select itself still works');
});
