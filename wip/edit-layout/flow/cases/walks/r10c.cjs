const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// zone level: a room straight into the zone; a lane beside 50 stalls starts with 50; a device on a row; delete a row
walk('r10c', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Production Zone 1', 'zone'); await U.shot('zone'); U.say((await U.buttons()).filter((b) => /^Add/.test(b)));
  await U.press('Add room'); await U.at(700, 210, 2600); await U.shot('zoneroom'); U.say((await U.state()).room, await U.panel()); await U.tap('[data-fl="back"]', 1500);
  await U.tag('Gestation 2', 'room', 1300); await U.press('Add lane', 1300); await U.tap('[data-fl="spot:3:right"]', 1300); await U.press('Add pens'); await U.press('Gestation stall'); let s = await U.state(); U.say(s.room.lanes.slice(-1)); U.ok(/50 x Gest/.test(s.room.lanes.slice(-1)[0]), 'starts with 50 like its neighbour'); await U.shot('fifty');
  await U.tap('[data-fl="back"]', 1500); await U.tag('Sick room', 'room', 1300); await U.press('Add device'); await U.tap('[data-fl="devk:camera"]', 700); await U.shot('cam'); U.say((await U.buttons()).filter((b) => /devlane/.test(b))); { const c = await U.peek(() => { const f = window.__flow, p = f.Dv().room[f.flRoom().id].pens.find((x) => x.code === 'C1'), q = f.flScr(f.flRm(), p.u, p.v), b = f.flEl.getBoundingClientRect(); return { x: q.x + b.left + 30, y: q.y + b.top }; }); await U.at(c.x, c.y, 900); } /* (the row has a camera: no + there, a click on its pens puts another) */ await U.shot('camrow'); U.say(await U.panel());
  await U.key('Escape', 600); await U.tag('C', 'lane', 900); await U.press('Delete lane C', 900); s = await U.state(); U.ok(!s.room.ends.length, 'row C deleted'); U.say(s.room, s.msg);
});
