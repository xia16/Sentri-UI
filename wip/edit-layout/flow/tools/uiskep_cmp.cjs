// node uiskep_cmp.cjs <a.png> <b.png> [diff.png]  -> % pixels differing (>16 per channel), bbox of diffs
const { chromium } = require(process.env.PW); const fs = require('fs');
(async () => {
  const [a, b, d] = process.argv.slice(2);
  const br = await chromium.launch(); const p = await br.newPage();
  const r = await p.evaluate(async ([A, B, wantDiff]) => {
    const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
    const ia = await load(A), ib = await load(B); const w = ia.width, h = ia.height;
    if (w !== ib.width || h !== ib.height) return { size: [w, h, ib.width, ib.height] };
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, w, h).data; x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, w, h);
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; const out = x.createImageData(w, h);
    for (let i = 0; i < da.length; i += 4) { const df = Math.max(Math.abs(da[i] - db.data[i]), Math.abs(da[i + 1] - db.data[i + 1]), Math.abs(da[i + 2] - db.data[i + 2]));
      const px = (i / 4) % w, py = Math.floor(i / 4 / w);
      if (df > 16) { n++; if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py; out.data[i] = 255; out.data[i + 3] = 255; } else { out.data[i] = da[i] * .3 + 170; out.data[i + 1] = da[i + 1] * .3 + 170; out.data[i + 2] = da[i + 2] * .3 + 170; out.data[i + 3] = 255; } }
    x.putImageData(out, 0, 0);
    return { pct: (100 * n / (w * h)).toFixed(3), n, bbox: n ? [x0, y0, x1, y1] : null, png: wantDiff ? c.toDataURL().split(',')[1] : null };
  }, [fs.readFileSync(a).toString('base64'), fs.readFileSync(b).toString('base64'), !!d]);
  if (d && r.png) fs.writeFileSync(d, Buffer.from(r.png, 'base64')); delete r.png; console.log(JSON.stringify(r)); await br.close();
})();
