// faults 11, 17: a room put on another zone, or picked into it, belongs to it, and no two zones lie over each other; all rooms are in sight when one is to be picked
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_farm5_ground', async (U) => { const H = require('../../tools/zones_lib.cjs')(U), snap = () => U.peek(() => window.__flow.hjson());
  await U.farm(); await U.edit(); const j = await snap(), zone = async (n) => /\[([^/]*)\//.exec(await H.room(n))[1];
  for (const [n, t, dx, dz, to] of [['n2', 'Nursery 2', -12, -46, 'Isolation Zone'], ['q1', 'Quarantine 1', -90, 30, 'Production Zone 1'], ['q1_front', 'Quarantine 1', -40, 85, 'Production Zone 1']]) {
    const s = await H.pullTag(t, 'room', dx, dz, n), a = await H.all(); U.ok(!a.bad.length, n + ': nothing lies over anything else: ' + JSON.stringify(a.bad)); U.ok((await zone(t)) === to, t + ' is in ' + (await zone(t))); U.ok(s.text.includes(t + ' is now in ' + to), 'it says so: ' + s.text);
    await H.undo(); U.ok((await snap()) === j, 'one Undo puts it back');
  }
  await H.pullTag('Sick room', 'room', 0, 25); U.ok((await zone('Sick room')) === 'Production Zone 1' && !(await H.all()).bad.length, 'a room that is moved within its zone stays in it'); await H.undo();
  await U.press('Fit to the screen', 900); await U.tag('Isolation Zone', 'zone', 2000); await U.tap('[aria-label^="Zone details"]', 1000); await U.press('Add or take out rooms', 1500); await U.shot('pick'); const all = async () => (await U.tags('room')).length; U.ok((await all()) >= 8, 'the rooms that can be picked are in sight: ' + (await all())); await U.press('Fit to the screen', 1200); U.ok((await all()) >= 8, 'and Fit to the screen shows them all: ' + (await all()));
  const q = (await U.tags('room')).find((k) => /Nursery 2/.test(k.text)); await H.click(q, 1300); await U.shot('picked'); U.say(await H.text()); let a = await H.all(); U.ok(!a.bad.length && (await zone('Nursery 2')) === 'Isolation Zone', 'picked, it is in Isolation Zone and the zones lie beside each other: ' + JSON.stringify(a.bad));
  await H.undo(); U.ok((await snap()) === j, 'one Undo takes it back'); const g = (await U.tags('room')).find((k) => /Gestation 1/.test(k.text)); await H.click(g, 1300); await U.shot('far'); U.say(await H.text()); a = await H.all(); U.ok(!a.bad.length && (await snap()) === j && /in the way/.test(await H.text()), 'one that lies too far off stays where it was, and it says why: ' + JSON.stringify(a.bad));
});
