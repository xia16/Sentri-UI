// 12 of the developers' second report: every line and message at the bottom of the map has the bottom edge and the height of the bar at the bottom left, and goes above that bar when there is no room beside it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p12', async (U) => {
  const B = require(process.env.FLOW + '/tools/lowline.cjs')(U), step = B.step, free = B.free;
  await U.farm(); await U.edit();
  await step('the farm', async () => { await U.hover({ x: 700, y: 500 }, 700); }, 'farm');
  await step('Add room', () => U.press('Add room', 900)); await U.key('Escape', 500); await step('Add zone', () => U.press('Add zone', 900)); await U.key('Escape', 500); await step('Add path', () => U.press('Add path', 900), 'path'); await U.key('Escape', 500);
  await U.tag('Nursery 2', 'room', 2400);
  await step('a room', async () => { await U.hover({ x: 640, y: 860 }, 700); }, 'room'); await step('Add door', () => U.press('Add door', 900), 'door'); await free(); await step('Add space', () => U.press('Add space', 900)); await free();
  await step('a lane picked', () => U.tag('A', 'lane', 900)); await step('a message with Undo', () => U.press('Turn the pens around', 1100), 'undo'); await U.press('Undo', 900); await free();
  await step('a plain message', async () => { await U.press('Add device', 900); await U.tap('[data-fl="devk:fan"]', 900); }); await free();
  await step('the pen editor', async () => { await U.tag('A', 'lane', 900); await U.press('Edit pen', 1600); await U.hover({ x: 640, y: 500 }, 600); }, 'editor'); await U.press('Back', 1500);
  await free(); await step('a room deleted', async () => { await U.tap('[data-fl="rsz:open"]', 900); await U.press('Delete room', 1700); }, 'deleted');
  // the chat opens while the message is there: it goes to its new place, clear of the bar
  await step('a room deleted, the chat open', async () => { await U.press('Chat', 1300); }, 'chat'); await U.press('Undo', 1500);
  // a card at the right and the chat at the left: no room beside the bar, so the line stands above it
  await U.tag('Nursery 2', 'room', 2400); await step('a lane picked, the chat open', () => U.tag('A', 'lane', 1200), 'above'); await free(); await step('Add door, the chat open', () => U.press('Add door', 900), 'chatdoor'); await free(); await U.press('Hide chat', 1300);
  await step('Plan', async () => { await U.press('Plan', 1500); await U.hover({ x: 640, y: 860 }, 600); });
});
