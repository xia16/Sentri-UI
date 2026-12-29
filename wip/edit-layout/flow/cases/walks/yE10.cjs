// E10: Make this like another room, when it is already: it says so, and there is no step
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE10', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const J = () => U.peek(() => JSON.stringify([window.__flow.M().rooms.find((x) => x.name === 'Farrowing Room 1'), window.__flow.hist.past.length])), out = async () => { await H.home(); if (await U.has('[data-tw="no"]')) await U.tap('[data-tw="no"]', 900); };
  const like = async (a, b, n) => { await U.tag(a, 'room', 1800); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Make this like another room', 1500); await U.tag(b, 'room', 1200); const t = await H.text(); await U.shot(n); await out(); return t; };
  await U.farm(); await U.edit(); await U.tag('Room 2', 'room', 1800); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl^="rmturn:"]', 1600); await out(); const j = await J();
  let t = await like('Room 1', 'Room 2', '1'); U.ok(/is already the same as/.test(t) && (await J()) === j, 'Room 2 was only turned: ' + t);
  t = await like('Room 2', 'Room 1', '2'); U.ok(/is already the same as/.test(t) && JSON.parse(await J())[1] === JSON.parse(j)[1], 'and the other way round: ' + t);
  // one that is really different is still copied
  await U.tag('Room 2', 'room', 1800); await U.tag('A', 'lane', 900); await U.press('Delete lane', 1200); await out(); t = await like('Room 1', 'Room 2', '3'); U.ok(/is the same as Farrowing Room 2 now/.test(t) && JSON.parse(await J())[0].lanes.length === JSON.parse(j)[0].lanes.length - 1, 'a lane less: ' + t);
});
