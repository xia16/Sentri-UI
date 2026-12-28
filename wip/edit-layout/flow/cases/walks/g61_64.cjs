// faults 61 and 64, Nursery 1: pens beside the main door made deeper ask about the pigs, although the door moved aside for them; a side wall pulled in all the way leaves the untouched door between the two lanes
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require('../../tools/lanes_lib.cjs');
walk('g61_64', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2300); const s0 = await K.st(U), a = await U.pt(0, 1000), b = await U.pt(100, 1000), d = { x: b.x - a.x, y: b.y - a.y };
  await U.tag('A', 'lane', 900); const g = (await K.grips(U)).find((q) => q.k === 'deep'); await U.drag(g, { x: g.x + d.x * 0.6, y: g.y + d.y * 0.6 }, { ms: 900 }); let s = await K.st(U); U.say(K.brief(s)); await U.shot('deeper');
  U.ok(s.door.u > s0.door.u + 40, 'the door moved aside for the deeper pens: ' + s0.door.u + ' > ' + s.door.u); U.ok(await U.has('[data-fl="msgact"],[data-fl="sameall"]') || (await U.buttons()).some((t) => /^Make it \d+/.test(t)), 'and one is asked whether the pigs still hold: ' + s.msg);
  await U.press('Make it 13', 900); U.ok(/Pigs per pen.*0\.\d+ m² each/.test(await U.panel()) && (await U.buttons()).some((t) => /=13>/.test(t)), 'Make it 13 does it'); await U.tap('[data-fl="undo"]', 900); await U.tap('[data-fl="undo"]', 1200); await U.key('Escape', 700); s = await K.st(U); U.ok(s.lanes[0].x1 === s0.lanes[0].x1, 'back as it was');
  await U.tap('[data-fl="rsz:open"]', 900); const w = (await K.grips(U)).find((q) => q.k === 'wall:x0'); await U.drag(w, { x: w.x + d.x * 5, y: w.y + d.y * 5 }, { ms: 1100, steps: 24 }); s = await K.st(U); U.say(K.brief(s)); await U.shot('wall');
  const [A, B] = s.lanes; U.ok(B.x0 - A.x1 < 80, 'the wall is in as far as it goes, the walkway is ' + (B.x0 - A.x1) + ' cm'); U.ok(s.door.u >= A.x1 && s.door.u <= B.x0, 'the door nobody touched stands at that walkway: ' + s.door.u);
});
