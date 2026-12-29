// round 44: Make this like another room a second time says that the room is the same already, and does not ask for a name again
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wliketwice', async (U) => {
  const like = async () => { if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 1000); await U.press('Make this like another room', 1800); await U.tag('Nursery 1', 'room', 1300); }, msg = async () => (await U.state()).msg || '';
  await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room', 2500); await like(); await U.shot('first'); U.ok(/is like Nursery 1 now/.test(await msg()), await msg()); await U.press('Keep the name', 1500);
  await like(); const m = await msg(); U.ok(/^Gestation 2 is already the same as Nursery 1/.test(m) && !(await U.has('[data-fl="sameno"]')), m); await U.shot('second');
});
