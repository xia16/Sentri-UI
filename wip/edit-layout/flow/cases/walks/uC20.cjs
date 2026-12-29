// C20: a door in a wall that two rooms share is drawn anew in both rooms: when it is added, dragged along the wall and deleted
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC20', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1200);
  const m = await H.mid('Nursery 2'), a = await H.fp('Nursery 2'), b = await H.fp('Nursery 1'), p = await H.farm(b.x1, a.z0), q = await H.farm(a.x0, a.z0); const g = { x: m.x, y: m.y + 60 }; await U.drag(g, { x: g.x + p.x - q.x, y: g.y }, { hold: 200, steps: 25, rest: 500, ms: 1600 }); await U.shot('0touch');
  // (where the opening of the door is drawn: its tag, and that a click there opens the card of the door)
  const tag = async () => (await U.tags('door')).filter((t) => /Door/.test(t.text) && !/Main/.test(t.text)), go = async (n) => { await H.up(); await U.tag(n, 'room', 2000); };
  await U.tag('Nursery 2', 'room', 1800); const L = (await U.state()).room.l; await U.press('Add door', 800); await H.click(await U.pt(0, L / 2), 1200); await U.shot('1added');
  await go('Nursery 1'); const W = (await U.state()).room.w; let t = await tag(); await U.shot('2next'); U.ok(t.length === 1, 'the next room shows the door: ' + t.map((x) => x.text)); if (t[0]) { await H.click(t[0], 1000); const c = await U.panel(); U.ok(/Nursery 2/.test(c), 'and its card opens: ' + c.slice(0, 80)); await U.key('Escape', 700); }
  await go('Nursery 2'); t = await tag(); const by = await H.by(0, -1000); await U.drag(t[0], { x: t[0].x + by.x, y: t[0].y + by.y }, { hold: 200, steps: 25, rest: 400, ms: 1200 }); await U.shot('3moved');
  await go('Nursery 1'); t = await tag(); await U.shot('4next'); const at = await U.pt(W, L / 2 - 1000); U.ok(t.length === 1 && Math.abs(t[0].y - at.y) < 45, 'moved there too: tag at ' + (t[0] && t[0].y) + ', the place is ' + Math.round(at.y));
  await go('Nursery 2'); t = await tag(); await H.click(t[0], 900); await U.press('Delete door', 1200); await go('Nursery 1'); t = await tag(); await U.shot('5gone'); U.ok(!t.length, 'deleted in both: ' + t.map((x) => x.text));
  await U.key('Meta+z', 1500); t = await tag(); U.ok(t.length === 1, 'Undo in the next room: the door is there again'); await U.shot('6undo');
});
