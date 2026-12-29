// E34: Undo or Redo of a change that was made elsewhere: one sees it
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE34', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const st = () => U.peek(() => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === 'Nursery 1'), b = f.fp(r), u = f.ui(); return { at: u.view === 'room' ? (f.flRoom() || {}).name : 'farm' + (u.zoneId ? ' zone' : '') + (u.secId ? ' section' : ''), n: r.lanes.length, seen: u.view === 'room' ? r.id === u.roomId : f.flSeesBox(b, true) }; });
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tag('A', 'lane', 800); await U.tap('[data-fl="dellane"]', 1200); await H.home(); const n = (await st()).n;
  await U.tag('Gestation 1', 'room', 2400); await U.tap('[data-fl="undo"]', 2500); let s = await st(); await U.shot('1undo'); U.ok(s.n === n + 1 && s.at === 'farm' && s.seen, 'Undo in Gestation 1: up on the farm, where Nursery 1 is seen: ' + JSON.stringify(s));
  await U.tag('Gestation 1', 'room', 2400); await U.tap('[data-fl="redo"]', 2500); s = await st(); await U.shot('2redo'); U.ok(s.n === n && s.at === 'farm' && s.seen, 'Redo: the same: ' + JSON.stringify(s));
  // what was done in the open room itself: one stays there, also when it changed a neighbour's paths or devices only
  await U.tag('Gestation 1', 'room', 2400); const p0 = await U.peek(() => window.__flow.hist.past.length); await U.tag('A', 'lane', 800); await U.tap('[data-fl="dellane"]', 1200); U.ok((await U.peek(() => window.__flow.hist.past.length)) === p0 + 1, 'a lane of Gestation 1 deleted'); await U.key('Meta+z', 1500); s = await st(); U.ok(s.at === 'Gestation 1', 'its own change: one stays ' + JSON.stringify(s)); await U.key('Meta+Shift+z', 1500); s = await st(); U.ok(s.at === 'Gestation 1', 'Redo too ' + JSON.stringify(s)); await U.key('Meta+z', 1500);
  // the next one back was made in Nursery 1
  await U.key('Meta+z', 2500); s = await st(); await U.shot('3next'); U.ok(s.n === n + 1 && s.at === 'farm' && s.seen, 'one further back: up on the farm ' + JSON.stringify(s));
  await U.key('Meta+z', 1500);
});
