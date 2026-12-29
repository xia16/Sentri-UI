// C19: Suggest paths on the sample farm: the corridor along the front of the rooms runs on one line, without a step at the Sick room and at Farrowing Room 1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC19', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.press('Add path', 900); await U.press('Suggest paths', 2000);
  const at = await U.peek(() => { const f = window.__flow, out = []; f.pathDoc().forEach((p) => f.pathPts(p).forEach((q, i, P) => { if (i && Math.abs(q.z - P[i - 1].z) < 0.02 && Math.abs(q.x - P[i - 1].x) > 2 && q.z > 0.2 && q.z < 2) out.push(+q.z.toFixed(2)); })); return out; });
  U.ok(at.length > 2 && Math.max(...at) - Math.min(...at) < 0.02, 'the pieces along the front lie at ' + at.join(', ') + ' m'); U.ok((await U.peek(() => window.__flow.pathNone().length)) === 1, 'every room but Gestation 3 has its path');
  await U.wait(7000); const p = await H.scr(58, 2); await U.page.mouse.move(p.x, p.y); for (let i = 0; i < 4; i++) { await U.page.mouse.wheel(0, -240); await U.wait(400); } await U.page.mouse.move(620, 200); await U.shot('near'); await U.press('3D', 1800); await U.shot('three');
}, { vw: 1280, vh: 720 });
