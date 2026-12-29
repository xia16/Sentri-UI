// the name of a door near the letter of a lane: pressed at either end and dragged it is the door that moves, also after a few steps of the wheel. A device beside a letter the same; the letter still moves its lane
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g26', async (U) => {
  const K = require('../hold_hand.cjs')(U), P = U.page; await U.farm(); await U.edit(); const lanes = () => U.peek(() => JSON.stringify(window.__flow.flGeom().lanes.map((l) => [l.name, Math.round(l.x0)]))), door = () => U.peek(() => { const d = window.__flow.flGeom().doors.find((x) => x.main); return Math.round(d.u) + ',' + Math.round(d.v); });
  for (const [room, wheel] of [['Room 1', 0], ['Room 1', 1], ['Room 3', 0], ['Nursery 1', 2]]) for (const end of [-1, 1]) {
    await U.tag(room, 'room', 1900); await P.mouse.move(700, 460); for (let i = 0; i < wheel; i++) { await P.mouse.wheel(0, 120); await U.wait(120); } await U.wait(700);
    const t = (await U.tags('door')).find((q) => /Main door/.test(q.text)), a = { x: t.x + end * (t.w / 2 - 14), y: t.y }, l0 = await lanes(), d0 = await door(), ax = [await U.pt(0, 0), await U.pt(150, 0)], n = room + ', ' + wheel + ' steps out, ' + (end < 0 ? 'left' : 'right') + ' end'; await K.hold(a, { x: a.x + (ax[1].x - ax[0].x) * end, y: a.y + (ax[1].y - ax[0].y) * end }, { shot: room === 'Room 1' && end > 0 ? 'held' + wheel : '' });
    U.ok((await lanes()) === l0, n + ': no lane moved'); U.ok((await door()) !== d0, n + ': the door did, ' + d0 + ' > ' + (await door())); U.ok(/door/.test(await K.card()), n + ': the card is the door’s'); await K.home();
  }
  await U.tag('Room 1', 'room', 1900); const b = (await U.tags('lane')).find((q) => q.text === 'B'), l0 = await lanes(), p0 = await U.pt(0, 0), p1 = await U.pt(60, 0); await K.hold(b, { x: b.x + p1.x - p0.x, y: b.y + p1.y - p0.y }); U.ok((await lanes()) !== l0, 'the letter B still moves lane B'); await U.shot('letter');
});
