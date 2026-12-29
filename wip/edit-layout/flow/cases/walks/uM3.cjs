// uM3.cjs (parts and the walls): a farrowing pen typed narrower on the room's own card, then in the pen editor: the drinker does not stand in the crate; more stations, a copy and a turn do not either
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uM3', async (U) => {
  const lap = async () => { const e = await P.ed(U), d = await P.drawn(U); let m = 0, k = ''; d.forEach((a, i) => d.forEach((b, j) => { if (j <= i || !a.box || !b.box) return; const s = [e.parts[i].k, e.parts[j].k].sort().join(); if (/lamp|mat|area/.test(s) || (/crate/.test(s) && /front/.test(e.parts[i].at + e.parts[j].at)) || (e.parts[i].at === 'front' && e.parts[j].at === 'front')) return; const o = Math.min(Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]), Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1])); if (o > m) { m = o; k = s; } })); return { m: m, k: k, w: e.w }; };
  await U.farm(); await U.edit(); await U.tag('Room 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.tap('[data-fl-in="pz:w:0"]', 300); await U.type('1.1'); await U.key('Enter', 1500); await U.shot('room');
  await U.press('Edit pen', 2000); const q = await lap(); await U.shot('pen'); U.ok(q.w === 110 && q.m <= 4, 'the pen typed ' + q.w + ' cm wide in the room: deepest ' + q.m + ' cm ' + q.k);
});
