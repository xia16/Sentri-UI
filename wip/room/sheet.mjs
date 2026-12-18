// node sheet.mjs <dir> <out.png> <id,id,...> [width px per phone=390]: phones side by side with their ids, for a quick look
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { playwright } = await import(pathToFileURL(path.join(process.env.SENTRI_ROOT, 'scripts/playwright-path.mjs')).href);
const [dir, out, ids, w] = process.argv.slice(2);
const W = +(w || 390);
const cells = ids.split(',').map((id) => `<figure><figcaption>${id}</figcaption><img src="${pathToFileURL(path.resolve(dir, id + '.png')).href}" width="${W}"></figure>`).join('');
const html = `<body style="margin:0;background:#eceee8;font:600 15px system-ui"><div id="s" style="display:inline-flex;gap:16px;padding:14px">${cells}</div><style>figure{margin:0}figcaption{margin:0 0 6px}img{display:block;border-radius:14px}</style></body>`;
const tmp = path.resolve(dir, '_sheet.html');
fs.writeFileSync(tmp, html);
const b = await playwright().chromium.launch();
const pg = await b.newPage({ viewport: { width: 2400, height: 1000 }, deviceScaleFactor: 1 });
await pg.goto(pathToFileURL(tmp).href);
await pg.waitForTimeout(300);
await (await pg.$('#s')).screenshot({ path: out });
await b.close();
console.log('sheet', out);
