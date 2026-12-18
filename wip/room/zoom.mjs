// node zoom.mjs <png> <x> <y> <w> <h> <scale> <out.png>: a magnified crop of an image, to look closely at a detail.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const [png, x, y, w, h, k, out] = process.argv.slice(2);
const b = await playwright().chromium.launch();
const page = await b.newPage({ viewport: { width: Math.round(w * k), height: Math.round(h * k) } });
const tmp = path.resolve(out + '.html'); fs.writeFileSync(tmp, `<body style="margin:0;overflow:hidden"><img src="${pathToFileURL(path.resolve(png)).href}" style="position:absolute;left:${-x * k}px;top:${-y * k}px;transform-origin:0 0;transform:scale(${k});image-rendering:pixelated">`);
await page.goto(pathToFileURL(tmp).href);
await page.waitForTimeout(300);
await page.screenshot({ path: out });
await b.close();
