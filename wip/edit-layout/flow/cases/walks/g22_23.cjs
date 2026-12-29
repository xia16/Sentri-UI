// 22 and 23: a lane across is offered beside a lane that is as long as the room, and it takes as many pens as fit there; one of several rows across is deleted and the others stay
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require('../../tools/lanes2_lib.cjs'), K = H.K;
walk('g22', async (U) => { await U.farm(); await U.edit(); const L = (name, type, n, more) => Object.assign({ name: name, runs: [{ type: type, n: n }] }, more || {}), rows = (s) => s.rows2.map((q) => q.n + ' ' + q.v0 + '-' + q.v1 + ' (' + q.u0 + '-' + q.u1 + ')').join(', ');
  const room = (ends) => Object.assign({ name: 'Dry-sow room', lanes: [L('A', 'floor-2', 13), L('B', 'gest', 15, { gap: 120 }), L('C', 'gest', 13, { gap: 90 })], outline: H.box(1080, 2340), doors: [{ wall: 0, offset: 750, main: true, auto: true }], aisle: { wall: 0, left: 0, right: 150, front: 0, back: 0 } }, ends ? { ends: ends } : {});
  await H.start(U, room()); await U.press('Add lane', 1100); let s = await H.st(U), q = s.spots.find((x) => x.k === 'endrow:far'); await U.shot('spots'); U.say('+', s.spots.map((x) => x.k + ' ' + x.q));
  if (U.ok(!!q, 'a + for a lane across, although lane A is as long as the room')) {
    U.ok(q.q[0] >= 298 && q.q[1] <= 1082 && q.q[2] >= 975 && q.q[3] <= 2342, 'its outline lies on the free floor beside lane A: ' + q.q); await U.tap('[data-fl="endrow:far"]', 1200); s = await H.st(U); await U.shot('empty'); U.ok(s.rows2.length === 1 && !s.out && s.rows2[0].v1 <= 2345, 'it stands there: ' + rows(s));
    await U.press('Gestation stall', 1300); s = await H.st(U); await U.shot('pens'); U.say(K.brief(s), rows(s)); U.ok(s.rows[0].runs[0][0] >= 10 && !s.out && s.rows2[0].u0 >= 298 && s.rows2[0].v1 <= 2346, s.rows[0].runs[0][0] + ' stalls in it, no pens outside: ' + rows(s)); U.ok(s.W === 1080 && s.L === 2340 && H.x(s, 'A') === '0-300', 'the room and lane A stay'); }
  for (const n of ['E', 'D']) {
    await H.start(U, room(['D', 'E', 'F'].map((m) => ({ at: 'far', name: m, gap: 245, gapAuto: 245, runs: [{ type: 'gest', n: 10 }] })))); const was = await H.st(U); if (n === 'E') { await U.shot('three'); U.say(rows(was)); }
    await U.tag(n, 'lane', 900); await U.press('Delete lane', 1200); s = await H.st(U); await U.shot('no' + n); U.ok(s.rows2.length === 2 && s.rows2.every((x) => { const y = was.rows2.find((z) => z.n === x.n); return y && Math.abs(y.v0 - x.v0) < 2; }), n + ' deleted, the others stay: ' + rows(s)); await H.undo(U, 1); s = await H.st(U); U.ok(rows(s) === rows(was), 'Undo');
  }
});
