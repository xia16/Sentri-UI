/* node build.cjs [out dir] [looks dir or file, ...] : the live phones. One test room in which every pen holds one of the pens of facts.cjs. Reads every look (looks/*.cjs) and writes kit.css, kit.js and phone-<id>.html for each. */
const fs = require('fs'), path = require('path'), D = __dirname, out = path.resolve(process.argv[2] || path.join(D, 'out')), SN = JSON.parse(fs.readFileSync(path.join(D, '../explore/snap.json'), 'utf8')), F = require('./facts.cjs'), at = (process.argv[3] || path.join(D, 'looks')).split(','), files = at.flatMap((p) => fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /\.c?js$/.test(f)).sort().map((f) => path.resolve(p, f)) : [path.resolve(p)]);
fs.mkdirSync(out, { recursive: true });
const icons = SN.icons, extra = fs.readFileSync(path.join(D, '../explore/render.cjs'), 'utf8'), WARN = extra.match(/Object\.assign\(IC, (\{[^\n]*\})\);/)[1], MAP = extra.match(/const MAP = (\{[^\n]*?\});/)[1];
/* the walk: up lane A, down B, up C, down D. The cases stand in that order; the one pen without a pig stays empty */
const names = [...SN[2].stage.matchAll(/data-part="pen"[^>]*data-a="([A-Z]\d+)"/g)].map((m) => m[1]), num = (p) => +p.slice(1), lane = (l) => names.filter((p) => p[0] === l).sort((x, y) => num(x) - num(y)), walk = [...lane('A'), ...lane('B').reverse(), ...lane('C'), ...lane('D').reverse()].filter((p) => p !== 'C13'), CASE = Object.fromEntries(walk.map((p, i) => [p, F[i].id])); if (walk.length !== F.length) throw new Error(walk.length + ' pens, ' + F.length + ' cases');
const kit = `/* made by build.cjs */
${icons};Object.assign(IC, ${WARN});
const MAP = ${MAP}, FACTS = ${JSON.stringify(F)}, CASE = ${JSON.stringify(CASE)}, BAR = ${JSON.stringify(SN.bar)}, HEAD = ${JSON.stringify(SN[2].head.replace(/Service 1/g, 'Test room'))}, STAGE = ${JSON.stringify(SN[2].stage)};
const BASE = ${JSON.stringify(extra.match(/const BASE = `([\s\S]*?)`;/)[1].replace(/\\n/g, ' '))};
${fs.readFileSync(path.join(D, 'draw.js'), 'utf8')}
${fs.readFileSync(path.join(D, 'phone.js'), 'utf8')}`;
fs.writeFileSync(path.join(out, 'kit.js'), kit);
fs.writeFileSync(path.join(out, 'kit.css'), SN.css + fs.readFileSync(path.join(D, 'phone.css'), 'utf8'));
/* a look (looks/*.cjs) gives colours to draw.js; a direction (dirs/*.js) brings its own drawing and is built in both colours */
const page = (id, title, look, own) => fs.writeFileSync(path.join(out, `phone-${id}.html`), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="kit.css"></head>
<body><script>window.LOOK = ${JSON.stringify(look).replace(/</g, '\\u003c')};</script>${own ? `<script>${own}</script>` : ''}<script src="kit.js"></script></body></html>`);
files.forEach((f) => { const id = path.basename(f).replace(/\.c?js$/, ''); if (/\.cjs$/.test(f)) { delete require.cache[f]; const m = require(f); return page(id, m.name, m); }
  const src = fs.readFileSync(f, 'utf8'), w = {}; require('vm').runInNewContext(src, { window: w, SUNK: () => ({}) }); for (const c of ['gray', 'green']) page(`${id}-${c}`, w.DIR.name, require('./looks/' + c + '.cjs'), src); });
console.log(files.map((f) => path.basename(f)).join(' '), '->', out, names.length, 'pens');
