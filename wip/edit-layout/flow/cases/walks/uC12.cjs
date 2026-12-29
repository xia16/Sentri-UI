// C12: a room that was given another size is not the same as the others any more: it is not lit when another one changes, and keeps its size. A change of size only is asked about too.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC12', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), size = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((x) => x.name === n), g = f.Dv().room[r.id]; return [g.geom.W / 100, g.geom.L / 100, g.pens.length].join(' '); }, n);
  await U.farm(); await U.edit(); await U.tag('Room 2', 'room'); await U.tap('[data-fl="rsz:open"]', 900); await H.set('[data-fl-in="rmw"]', '13'); await H.set('[data-fl-in="rml"]', '55'); U.say(await size('Farrowing Room 2'));
  U.ok((await U.buttons()).some((b) => /Make other rooms like this/.test(b)), 'the card offers to make other rooms like this'); await H.up(); await U.wait(500);
  const q1 = await H.ask(); await U.shot('1size'); U.ok(/the (pens and )?size of Farrowing Room 2 too/.test(q1), 'a change of size is asked about: ' + q1); if (await U.has('[data-tw="no"]')) await U.tap('[data-tw="no"]', 800);
  await U.tag('Room 1', 'room'); await U.tag('A', 'lane', 900); await U.tap('[data-fl^="nminus"]', 1100); await U.key('Escape', 700); await H.up(); await U.wait(500);
  const q2 = await H.ask(); await U.shot('2pens'); U.ok(/Farrowing Room 3 and 4 the pens (and devices )?of Farrowing Room 1/.test(q2), 'Room 2 is not one of them: ' + q2);
  await U.tap('[data-tw="go"]', 2500); await U.shot('3done'); const s = await size('Farrowing Room 2'); U.ok(/^13 55 /.test(s), 'Room 2 keeps its size: ' + s); U.ok((await size('Farrowing Room 3')) === (await size('Farrowing Room 1')), 'Room 3 is like Room 1');
  // the same the other way round: from the card of Room 2, the words say that the size goes along
  await U.tag('Room 2', 'room'); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Make other rooms like this', 1500); const q3 = await H.ask(); await U.shot('4make'); U.ok(/size( and devices)? of Farrowing Room 2/.test(q3), 'asked for: ' + q3); await U.tap('[data-tw="cancel"],[data-tw="no"]', 900);
  await H.said(); await U.key('Meta+z', 1500); U.ok(/^9 49.6/.test(await size('Farrowing Room 3')), 'Undo of the change'); await U.shot('5undo');
}, { vw: 1280, vh: 720 });
