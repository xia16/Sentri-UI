// E20, E21: a lane between two others in a room whose width was typed: the strips along the side walls give way first, the walkways stay walkways, the main door stays near its place
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE20', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500);
  const st = () => U.peek(() => { const f = window.__flow, g = f.flGeom(), L = g.lanes.filter((l) => !l.inline).sort((a, b) => a.x0 - b.x0), r = Math.round; return { W: r(g.W), left: r(L[0].x0), gaps: L.slice(1).map((l, i) => r(l.x0 - L[i].x1)), right: r(g.W - L[L.length - 1].x1), door: r(g.doors.find((x) => x.main).u) }; });
  const a0 = await st(); await U.tap('[data-fl="rsz:open"]', 800); await U.exact('[data-fl-in="rmw"]'); await U.tap('[data-fl-in="rmw"]', 300); await U.key('ControlOrMeta+a'); await U.type('19.4'); await U.key('Enter', 1500); await U.tap('[data-fl="selback"]', 900);
  const a = await st(); U.say('typed', a); U.ok(a.W === 1940 && a.left >= 100 && Math.min(...a.gaps) >= 80, 'the room is 19.4 m wide, with its walkways');
  for (const spot of ['0:right', '1:right']) {
    await U.press('Add lane', 1200); await U.tap('[data-fl="spot:' + spot + '"]', 2000); const b = await st(); U.say('lane', b, (await U.state()).msg); await U.shot('lane' + spot[0]);
    U.ok(b.W === 1940 && Math.min(...b.gaps) >= 80, 'an empty lane: every walkway between the lanes takes a door'); U.ok(Math.abs(b.door - a.door) < 300, 'the main door is still in the middle: ' + a.door + ' to ' + b.door);
    await U.tap('[data-fl="pickt:group"]', 2500); const c = await st(); U.say('pens', c); U.ok(Math.min(...c.gaps) >= 45 && c.left + c.right === 0, 'with pens the lanes stand against the walls and share the floor between them'); U.ok(Math.abs(c.door - a.door) < 300, 'the main door is still in the middle: ' + c.door);
    await U.press('Plan', 2500); await U.shot('plan' + spot[0]); await U.press('3D', 2000);
    await U.key('Escape', 700); for (let k = 0; k < 4 && (await st()).gaps.length > a.gaps.length; k++) await U.tap('[data-fl="undo"]', 1200); U.ok(JSON.stringify(await st()) === JSON.stringify(a), 'Undo: as it was');
  }
  // a width somebody typed for the strip stays
  void a0;
});
