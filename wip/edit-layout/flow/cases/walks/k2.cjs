const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('k2', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 1500); await U.press('Zone details: name, rooms, delete', 700); await U.shot('name'); U.say((await U.buttons()).slice(14)); await U.key('Escape', 500);
  await U.tag('Quarantine', 'sec', 1400); await U.shot('sec'); U.say((await U.buttons()).slice(12)); await U.press('Section details: name, code, rooms, delete', 700).catch(() => 0); await U.shot('secname');
});
