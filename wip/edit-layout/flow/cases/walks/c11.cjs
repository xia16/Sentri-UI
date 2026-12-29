const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('c11', async (U) => { await U.farm(); await U.edit(); const pg = U.page;
  const s = () => U.peek(() => { const u = window.__flow.ui(); return { tool: u.tool || '', plan: !!u.plan, view: u.view, rooms: window.__flow.M().rooms.length, zones: window.__flow.M().zones.length }; });
  await U.press('Add room', 900); await U.hover({ x: 700, y: 740 }, 500); U.say('add room', await s()); await U.shot('room'); await U.press('Cancel', 700); U.say('cancelled', await s());
  await U.press('Add room', 900); await U.key('Escape', 700); U.say('Esc', await s());
  await U.press('Add zone', 900); await U.hover({ x: 420, y: 760 }, 500); await U.shot('zone'); await U.press('Add room', 900); U.say('zone then room', await s()); await U.hover({ x: 700, y: 300 }, 500); await U.shot('over');
  await U.at(1010, 780, 2300); U.say('placed', await s()); await U.type('Yard'); await U.key('Enter', 600); await U.shot('placed'); });
