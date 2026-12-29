const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// a slow press (180 ms): right after a number is typed, and while the view still moves
walk('c9', async (U) => { await U.farm(); await U.edit(); const pg = U.page, W = (ms) => pg.waitForTimeout(ms);
  const slow = async (t, before) => { let b = null; for (let k = 0; k < 20 && !b; k++) { b = await U.find(t); if (!b) await W(100); } if (!b) return U.ok(false, 'not on screen: ' + t); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await W(180); await pg.mouse.up(); await W(700); };
  const st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(); return { lanes: r.lanes.map((l) => l.name + ':' + l.runs.map((u) => u.n)).join(' '), add: !!f.FL.pick, title: (document.querySelector('[data-scroll]') || {}).textContent }; });
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('Slow'); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500); await U.press('Gestation stall', 700); await U.type('40');
  await slow('Duplicate lane'); U.say('typed 40, then Duplicate held', await U.peek(() => window.__flow.flRoom().lanes.map((l) => l.name + ':' + l.runs.map((u) => u.n)).join(' ')));
  await U.tap('[data-fl-in="rn:0"]', 200); await U.type('30'); await slow('Add pens'); const open = await U.has('[data-pre]'); U.ok(open, 'typed 30, then Add pens held: the list of pens is open'); await U.key('Escape', 500);
  U.say(await U.peek(() => window.__flow.flRoom().lanes.map((l) => l.name + ':' + l.runs.map((u) => u.n)).join(' ')));
  await U.key('Escape', 500); await U.press('Add lane', 700); await U.tap('[data-fl="endrow:far"]', 700); U.ok(await U.has('[data-pre]'), 'a new lane opens its list of pens by itself'); await U.shot('a'); });
