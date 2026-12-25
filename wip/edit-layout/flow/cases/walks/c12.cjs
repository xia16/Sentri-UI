const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c12', async (U) => { await U.farm(); await U.edit(); await U.press('Add room', 900); await U.press('Done', 1500); U.say(await U.peek(() => { const u = window.__flow.ui(); return [u.vm, u.tool || '']; })); await U.shot('done'); });
