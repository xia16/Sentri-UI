// 7: a path that was just drawn, or is picked, where its card opens: the view slides until it stands beside the card, dots and all; one that lies elsewhere moves nothing
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g7', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), cam = () => U.peek(() => { const c = window.__flow.cam; return [c.tx, c.tz, c.dist]; });
  const under = () => U.peek(() => { const f = window.__flow, el = [...document.querySelectorAll('[data-pcard] > div')].find((e) => e.offsetParent), P = f.pathDoc().find((p) => p.id === f.pathSel); if (!el || !P) return null; const r = el.getBoundingClientRect(), pts = f.pathPts(P).map((q) => f.pathScr(q.x, q.z)); return { n: pts.length, dots: [...document.querySelectorAll('[data-ph]')].filter((e) => e.offsetParent).length, hid: pts.filter((q) => q.x > r.left - 8 && q.y < r.bottom + 8).length, at: pts.map((q) => [Math.round(q.x), Math.round(q.y)]) }; });
  await U.farm(); await U.edit(); const q1 = await H.box('Quarantine 1'), x = (q1.x0 + q1.x1) / 2, b = await H.box('Gestation 1');
  const p = await H.draw([[x, q1.z1 + 3], [x, q1.z0 - 3]]); await U.wait(900); let s = await under(); await U.shot('drawn'); U.say(s);
  U.ok(s && s.hid === 0, 'the path just drawn stands beside its card: ' + JSON.stringify(s && s.at)); U.ok(s && s.dots >= 2, 'its dots can be taken: ' + (s && s.dots));
  await U.key('Escape', 700); await U.press('Plan', 1500); await U.press('Fit to the screen', 900); /* (Plan keeps the part of the farm that was in view) */ const e = p.pts, i = e.findIndex((q, k) => k < e.length - 1 && Math.abs(q[0] - e[k + 1][0]) < 0.05 && Math.abs(q[1] - e[k + 1][1]) > 8);
  await H.click(await H.scr(e[i][0], e[i][1] * 0.75 + e[i + 1][1] * 0.25), 1600); s = await under(); await U.shot('plan'); U.say(s); U.ok(s && s.hid === 0, 'picked in Plan too: ' + JSON.stringify(s && s.at));
  await U.key('Escape', 700); await H.draw([[b.x0 + 4, b.z1 + 5], [b.x0 + 34, b.z1 + 5]]); await U.key('Escape', 700); const c0 = await cam(); await H.click(await H.scr(b.x0 + 27, b.z1 + 5), 1600); const c1 = await cam(); s = await under(); await U.shot('elsewhere'); U.say(s, c0, c1);
  U.ok(s && s.hid === 0 && c0.every((v, k) => Math.abs(v - c1[k]) < 0.01), 'a path that is not under the card moves nothing');
});
