// L19: a dot of a path that lies under the line at the bottom is taken by the hand, and the path is not let go
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uL19', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U); await U.page.setViewportSize({ width: 1180, height: 820 }); await U.farm(); await U.edit(); await U.press('Add path', 700); await U.at(330, 640, 500); await U.at(560, 740, 500); await U.press('Finish path', 900); await U.shot('path');
  const dots = () => U.peek(() => { const l = document.querySelector('[data-guide] > div').getBoundingClientRect(); return [...document.querySelectorAll('[data-pm],[data-ph],[data-pw]')].filter((e) => e.style.display !== 'none').map((e) => { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return { x: x, y: y, k: e.getAttributeNames().filter((n) => /^data-p[mhw]$/.test(n))[0], under: x > l.left && x < l.right && y > l.top && y < l.bottom }; }); });
  const D = await dots(), f = await H.fr(); U.say(JSON.stringify(D)); const d = D.find((q) => q.under && q.k === 'data-pm') || D.find((q) => q.under); if (!U.ok(!!d, 'a dot lies under the line')) return;
  const p0 = (await H.paths()).pop(), at = { x: f.x + d.x * f.k, y: f.y + d.y * f.k }; await U.drag(at, { x: at.x + 60, y: at.y - 180 }, { hold: 200, steps: 24, rest: 400, ms: 1300, mid: 'mid' }); await U.shot('dragged'); const p1 = (await H.paths()).pop();
  U.ok(p1 && JSON.stringify(p1) !== JSON.stringify(p0), 'the dot under the line was dragged: ' + JSON.stringify([p0.pts, p1 && p1.pts])); U.ok(await U.peek(() => !!window.__flow.pathSel), 'and the path is still picked'); await U.key('Meta+z', 1000); U.ok(JSON.stringify((await H.paths()).pop()) === JSON.stringify(p0), 'Undo');
});
