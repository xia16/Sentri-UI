// E32: Make other rooms like this: what stays in them is said, and nothing is a step when nothing changes
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE32', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const st = () => U.peek(() => ({ d: window.__flow.M().rooms.filter((r) => /Farrow/.test(r.name)).map((r) => (r.devices || []).map((d) => d.kind).sort().join()), past: window.__flow.hist.past.length }));
  await U.farm(); await U.edit(); await U.tag('Room 1', 'room', 2300); await U.press('Ammonia sensor', 900); await U.tap('[data-fl="dvdel"]', 1200); const s0 = await st();
  await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl="likeothers"]', 1500); await U.shot('1ask'); await U.press('Change them', 1200); await U.shot('2after'); const t1 = await H.text(), s1 = await st();
  U.ok(/their ammonia sensors stay/.test(t1), 'it says what stays: ' + t1); U.ok(s1.d.slice(1).every((x) => /nh3|ammonia/i.test(x)), 'they are there: ' + JSON.stringify(s1.d)); U.ok(s1.past === s0.past, 'nothing changed: no step (' + s0.past + ' to ' + s1.past + ')');
  await U.wait(3500);
  // the single way, twice
  for (const k of [1, 2]) { await U.tag('Room 2', 'room', 2300); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl="likeroom"]', 1500); await U.tag('Room 1', 'room', 900); await U.shot('3single' + k); const t = await H.text(); U.ok(/its ammonia sensor stays/.test(t), 'the single way, ' + k + ': ' + t); await H.home(); }
  // a real change: pens, and the sensors stay
  await U.tag('Room 1', 'room', 2300); await U.tag('A', 'lane', 900); await U.press('Delete lane', 1200); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl="likeothers"]', 1500); await U.press('Change them', 1200); await U.shot('4real'); const t4 = await H.text(); U.ok(/are the same as Farrowing Room 1 now/.test(t4) && /6 devices were taken down/.test(t4), 'pens changed, and what went with them (that is the one thing to know; what stays is said when nothing went): ' + t4); const s4 = await st(); U.ok(s4.d.slice(1).every((x) => /nh3|ammonia/i.test(x)), 'the sensors stay all the same: ' + JSON.stringify(s4.d)); await U.key('Meta+z', 1200); U.ok((await st()).past === s4.past - 1, 'one step');
});
