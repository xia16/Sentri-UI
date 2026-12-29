// C16: a bend of a drawn path dragged on to the edge of a room: no leg goes to a place and back the same way
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC16', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), spur = (P) => { let n = 0; for (let i = 1; i < P.length - 1; i++) { const a = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], b = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], l = Math.hypot(...a) * Math.hypot(...b); if (l && (a[0] * b[0] + a[1] * b[1]) / l < -0.98) n++; } return n; };
  await U.farm(); await U.edit(); await U.press('Add path', 900); for (const [x, y] of [[372, 386], [340, 429], [651, 517], [674, 470]]) await H.click({ x, y }, 700); await U.key('Enter', 1200); await U.shot('drawn');
  const p0 = (await H.paths()).pop(); U.say(JSON.stringify(p0.pts)); await U.drag({ x: 490, y: 472 }, { x: 580, y: 336 }, { hold: 200, steps: 30, rest: 500, ms: 1500, mid: 'mid' }); await U.shot('dropped'); const p = (await H.paths()).pop(); U.say(JSON.stringify(p.pts));
  U.ok(!spur(p.pts), 'no leg goes there and back'); U.ok(!(await H.inside(p)), 'and none goes through a room');
  await U.drag({ x: 490, y: 472 }, { x: 440, y: 560 }, { hold: 200, steps: 20, rest: 400, ms: 1500 }); await U.shot('free'); const q = (await H.paths()).pop(); U.say(JSON.stringify(q.pts)); U.ok(JSON.stringify(q.pts) !== JSON.stringify(p.pts) && !spur(q.pts), 'on free ground the bend goes where it is put'); await U.key('Meta+z', 1200); U.ok(JSON.stringify((await H.paths()).pop().pts) === JSON.stringify(p.pts), 'Undo');
}, { vw: 1280, vh: 720 });
