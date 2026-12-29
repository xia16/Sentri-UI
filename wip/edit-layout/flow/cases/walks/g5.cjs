// 5: a path that was drawn goes round a room that grows over it or is put down on it, and round the rooms it is dragged over. Its ends stay where they are. PART: a, b or c, all three when left out
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), part = process.env.PART || 'abc';
walk('g5', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), last = async () => (await H.paths()).pop(), at = (p) => JSON.stringify(p.pts);
  await U.farm(); await U.edit();
  if (part.includes('a')) { // Farrowing Room 4 grows over a path that goes round Nursery 1
    const n = await H.box('Nursery 1'), p0 = await H.draw([[n.x0 - 4.4, -20], [n.x0 - 4.4, -44.5], [126, -44.5]]); U.say(at(p0)); U.ok((await H.inside(p0)) === 0, 'drawn clear of the rooms'); await H.home();
    await U.tag('Room 4', 'room', 1800); const t = (await U.tags('lane')).find((x) => x.text === 'B'); await H.click(t, 1200);
    for (let k = 1; k < 3; k++) { await U.press('Duplicate lane', 1600); const p = await last(); U.say(k, at(p), await H.box('Farrowing Room 4')); U.ok((await H.inside(p)) === 0, 'one more lane, ' + k + ': the path is clear of the rooms (' + (await H.inside(p)) + ' m inside)'); }
    await H.home(); await U.wait(600); await U.shot('grown'); const p1 = await last(); U.ok(Math.hypot(p1.pts[p1.pts.length - 1][0] - 126, p1.pts[p1.pts.length - 1][1] + 44.4) < 0.4, 'its far end is where it was');
    await U.key('ControlOrMeta+z', 1500); await U.key('ControlOrMeta+z', 1500); U.ok(at(await last()) === at(p0), 'Undo twice: the path lies as it was drawn');
    await U.key('ControlOrMeta+z', 900);
  }
  if (part.includes('c')) { // a finished path is dragged from the front of the nurseries over them
    const p0 = await H.draw([[112, 3.4], [138.5, 3.4]]); await U.key('Escape', 500); const g = await H.scr(p0.pts[0][0] + 3, p0.pts[0][1]), to = await H.scr(p0.pts[0][0] + 3, -20);
    await U.drag(g, to, { steps: 20, rest: 600, mid: 'over', ms: 1300 }); const p = await last(); U.say(at(p0), at(p)); U.ok((await H.inside(p)) === 0, 'dragged over the nurseries it goes round them (' + (await H.inside(p)) + ' m inside)'); await U.shot('dragged');
    U.ok(Math.abs(p.pts[0][1] + 20) < 0.5 && Math.abs(p.pts[p.pts.length - 1][1] + 20) < 0.5, 'both ends are where they were let go'); await U.key('ControlOrMeta+z', 900); U.ok(at(await last()) === at(p0), 'Undo: back in front of them'); await U.key('ControlOrMeta+z', 900); await U.key('Escape', 400);
  }
  if (part.includes('b')) { // two rooms of one's own with a path between them: one is dragged onto it, or grows; and a new room is put down on a path
    for (const x of [20, 36]) { await U.press('Add room', 900); await H.click(await H.scr(x, 32), 2000); await H.home(); }
    const a = await H.box('Room 5'), b = await H.box('Room 6'), mx = (a.x1 + b.x0) / 2, p0 = await H.draw([[mx, 18], [mx, 47]]); await H.home(); await U.key('Escape', 400);
    await U.drag(await H.scr((b.x0 + b.x1) / 2, 40), await H.scr((b.x0 + b.x1) / 2 - 3.5, 40), { steps: 20, rest: 500, ms: 1500 }); const p1 = await last(), e = p1.pts[p1.pts.length - 1]; U.say(at(p0), at(p1)); U.ok((await H.inside(p1)) === 0, 'a room put down on the path: it goes round (' + (await H.inside(p1)) + ' m inside)'); await U.shot('moved');
    U.ok(p1.pts[0].join() === p0.pts[0].join() && e.join() === p0.pts[1].join(), 'both ends are where they were'); await U.key('ControlOrMeta+z', 1500); U.ok(at(await last()) === at(p0), 'Undo takes both back');
    await U.tag('Room 6', 'room', 1800); await U.press('Add the first lane of pens', 1400); await U.press('Group pen', 1500); for (let k = 0; k < 2; k++) { await U.press('Duplicate lane', 1600); if (await U.has('[data-fl="fitroom"]')) await U.tap('[data-fl="fitroom"]', 1000); }
    await H.home(); await U.wait(500); await U.shot('grown2'); const p2 = await last(); U.say(at(p2), await H.box('Room 6')); U.ok((await H.inside(p2)) === 0, 'the room grew: the path is clear of it (' + (await H.inside(p2)) + ' m inside)');
    const x = b.x1 + 11, p3 = await H.draw([[x, 16], [x, 48]]); await U.key('Escape', 400); await U.press('Add room', 900); await H.click(await H.scr(x, 32), 2000); await H.home(); await U.wait(400); await U.shot('added'); const p4 = await last(); U.say(at(p3), at(p4)); U.ok((await H.inside(p3)) > 5 && (await H.inside(p4)) === 0, 'a new room put down on a path: the path goes round it (' + (await H.inside(p4)) + ' m inside)');
  }
});
