// round 34, dev point 05: what was picked in View (a lane, a pen) stays there. Edit layout begins with nothing picked, and never more than one card stands on the right
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('f05', async (U) => { const M = way(U);
  // the cards that lie on the map's right side: the editor's own, and the older one
  const cards = () => U.peek(() => { const f = window.__l3 || window.__flow, b = f.renderer.domElement.getBoundingClientRect(); return [...document.querySelectorAll('div,section,aside')].filter((e) => { const q = e.getBoundingClientRect(), s = getComputedStyle(e); return s.boxShadow !== 'none' && s.visibility !== 'hidden' && q.width > 300 && q.width < 460 && q.height > 90 && q.top > 100 && Math.abs(q.right - b.right) < 24; }).map((e) => Math.round(e.getBoundingClientRect().width)); });
  const letter = async (t) => { const L = (await U.tags('lane')).find((q) => q.text === t); await U.at(L.x, L.y, 900); };
  await U.farm(); { const p = await M.spot('room', 'g2'); await U.at(p.x, p.y, 2200); } await letter('B');
  U.ok(await U.peek(() => /Looking at\s+(.*\s)?lane B/i.test(document.body.innerText)), 'View: the chat looks at lane B'); await U.shot('view');
  await U.edit(); let c = await cards(); U.ok(!c.length, 'Edit layout opens without a card (' + c.join() + ')'); await U.shot('edit');
  await letter('C'); c = await cards(); U.ok(c.length === 1, 'lane C picked: one card (' + c.join() + ')'); await U.shot('laneC');
  await U.key('Escape', 800); await U.press('Add device', 900); c = await cards(); U.ok(c.length === 1, 'Add device: one card (' + c.join() + ')'); await U.shot('device'); await U.key('Escape', 700);
  // back in View the lane can be picked again, and the chat says so
  await U.press('Done', 2200); if (!(await U.peek(() => /Looking at/.test(document.body.innerText)))) await U.press('Chat', 1200); await letter('A'); U.ok(await U.peek(() => /Looking at\s+(.*\s)?lane A/i.test(document.body.innerText)), 'View again: lane A picked, and the chat looks at it'); await U.shot('view_again');
  await U.edit(); for (let i = 0; i < 3; i++) await U.key('Escape', 900);
  // several rooms picked on the farm: their card is still there
  await U.page.keyboard.down('Shift'); for (const n of ['Room 1', 'Room 2', 'Room 3']) { const t = (await U.tags('room')).find((q) => q.text === n); await U.at(t.x, t.y, 900); } await U.page.keyboard.up('Shift'); await U.wait(500);
  U.ok(await U.peek(() => /3 rooms selected/.test(document.body.innerText)), 'the card of several rooms on the farm stays'); c = await cards(); U.ok(c.length === 1, 'and it is one card (' + c.join() + ')'); await U.shot('several');
});
