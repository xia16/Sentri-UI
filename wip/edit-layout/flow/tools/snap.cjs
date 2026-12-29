// node snap.cjs Board tag "js to eval" [x0,y0,x1,y1]  -> shots/b/<tag>.png at 2x, optional clip
const H = require('./h.cjs');
(async () => {
  const [board, tag, js, clip] = process.argv.slice(2);
  const { page, close } = await H.open(board, tag, { dsf: 2 });
  if (js && js !== '-') console.log(JSON.stringify(await page.evaluate(js)));
  await page.waitForTimeout(1500);
  const f = require('path').join(H.OUT, tag + '.png');
  const o = { path: f }; if (clip) { const c = clip.split(',').map(Number); o.clip = { x: c[0], y: c[1], width: c[2] - c[0], height: c[3] - c[1] }; }
  await page.screenshot(o); console.log(f); await close();
})();
