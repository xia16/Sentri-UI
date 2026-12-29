// round 37, V6: a room stands as a whole in the middle again after its copies were in view: Esc out of Duplicate room, Undo after the copies were added, and the room opened once more, in 3D and in Plan
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs');
walk('qv6', async (U) => { const M = way(U);
  const c0 = async () => M.cam(), same = (a, b, n) => U.ok(Math.abs(a.dist / b.dist - 1) < 0.02 && Math.hypot(a.tx - b.tx, a.tz - b.tz) < 0.02 * b.dist, n + ': the room stands as when it was opened (' + a.dist.toFixed(0) + ' m away, was ' + b.dist.toFixed(0) + '; moved ' + Math.hypot(a.tx - b.tx, a.tz - b.tz).toFixed(1) + ' m)');
  const copies = async (n) => { await U.tap('[data-fl="rsz:open"]', 600); await U.press('Duplicate room', 700); for (let i = 1; i < n; i++) await U.tap('[data-fl="dup:more"]', 250); await U.wait(700); };
  // (the name is clicked when the map stands still: on a map that flies it is somewhere else by the time the press comes, and the click lands on the ground beside it)
  const still = async () => { for (let i = 0; i < 40; i++) { if (await U.peek(() => { const f = window.__l3 || window.__flow; return !f.tw && !f.rf; })) return; await U.wait(100); } };
  const at = async () => /room/.test(await M.at()), open = async () => { if (!(await at())) { await still(); await U.tag('Nursery 1', 'room', 2200); } };
  await U.farm(); await U.edit();
  for (const plan of [0, 1]) { const w = plan ? 'Plan, ' : ''; await M.home(); if (plan) await U.press('Plan', 1500); await U.tag('Nursery 1', 'room', 2300); const home = await c0();
    await copies(4); if (!plan) await U.shot('copies'); await U.key('Escape', 1300); same(await c0(), home, w + 'Esc out of 4 copies'); await U.key('Escape', 700); await U.shot('esc' + plan);
    await copies(3); await U.tap('[data-fl="dup:close"]', 1300).catch(() => U.key('Escape', 1300)); same(await c0(), home, w + 'Back on the card'); await U.key('Escape', 700); await U.key('Escape', 300); await M.home(); await open(); same(await c0(), home, w + 'closed and opened again');
    // the copies are added and taken back, quickly and slowly, and the room is opened again
    for (const ms of [80, 350, 900]) { await copies(4); await U.key('Enter', ms); await U.key('ControlOrMeta+z', ms); await open(); await U.wait(600); same(await c0(), home, w + 'added, Undo after ' + ms + ' ms, opened again'); }
    // added, Undo, straight back from the zone
    await copies(2); await U.key('Escape', 60); await M.home(); await open(); same(await c0(), home, w + 'Esc and out while it still flies, opened again');
  }
  // a small zone in Plan is nearly as near as its room: the room is framed all the same
  await M.home(); const has = (await U.tags('zone')).some((q) => /Isolation/.test(q.text)); if (has) { await U.press('Fit to the screen', 1100); await U.tag('Quarantine 1', 'room', 2300); const q = await c0(); await U.key('Escape', 1300); await U.tag('Quarantine 1', 'room', 2300); same(await c0(), q, 'Quarantine 1, from its zone'); }
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
