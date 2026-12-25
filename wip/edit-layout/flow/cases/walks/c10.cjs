const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c10', async (U) => { await U.farm(); await U.edit(); const pg = U.page, W = (ms) => pg.waitForTimeout(ms);
  const slow = async (t, ms) => { const b = typeof t === 'string' && t[0] === '[' ? await U.locBox(U.A.locator(t).first()) : await U.find(t); if (!b) return U.ok(false, 'not on screen: ' + t); U.clicks++; await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await W(180); await pg.mouse.up(); await W(ms || 800); };
  const names = () => U.peek(() => window.__flow.M().rooms.map((r) => r.name).concat(window.__flow.M().zones.map((z) => z.name)));
  // a zone: its name typed, then Delete held; undo
  await U.press('Add zone', 700); await U.at(1010, 780, 1500); await U.type('West'); await slow('Add room', 800); U.say('typed West, then Add room held:', (await names()).includes('West'), await U.peek(() => window.__flow.ui().tool || '')); await U.shot('zone');
  await U.at(1010, 780, 2300); await U.type('One'); await slow('Add the first lane', 1000); U.say('typed One, then Add the first lane held:', (await names()).includes('One'), await U.peek(() => (window.__flow.flRoom() || { lanes: [] }).lanes.length)); await U.shot('room');
  await U.key('Escape', 600); await U.tap('[data-fl="rsz:open"]', 700); await U.tap('[data-fl-in="rmname"]', 200); await U.key('Meta+a', 60); await U.type('Two'); await slow('Done', 2500); U.say('typed Two, then Done held:', (await names()).includes('Two'), await U.peek(() => window.__flow.ui().vm)); await U.shot('done'); });
