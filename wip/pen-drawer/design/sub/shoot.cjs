// node sub/shoot.cjs <module.cjs> <out dir> : for a sandbox without a browser. Writes the cards as plain html data to <out>/cards.json,
// waits until the helper outside (sub/photograph.cjs) has made the pictures, then prints the faults and the picture files.
const fs = require('fs'), path = require('path'), [f, out] = process.argv.slice(2); if (!out) throw new Error('module and out dir, please');
if (fs.existsSync(path.join(out, 'cards.json'))) throw new Error('this out dir is used already, take a new one (r2, r3 ...)');
fs.mkdirSync(out, { recursive: true }); const cards = require(path.resolve(f)).map(({ v, n, w, h, m }) => ({ v, n, w, h, m }));
fs.writeFileSync(path.join(out, 'cards.tmp'), JSON.stringify(cards)); fs.renameSync(path.join(out, 'cards.tmp'), path.join(out, 'cards.json'));
const end = Date.now() + 90000, t = setInterval(() => { const d = path.join(out, 'done.txt'); if (fs.existsSync(d)) { clearInterval(t); console.log(fs.readFileSync(d, 'utf8')); fs.readdirSync(out).filter((x) => x.endsWith('.png')).forEach((x) => console.log(path.join(path.resolve(out), x))); } else if (Date.now() > end) { clearInterval(t); console.log('no pictures after 90 s'); process.exitCode = 1; } }, 300);
