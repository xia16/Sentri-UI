/* node build.cjs [out dir] : the live phones. One test room in which every pen holds one of the pens of ../explore/facts.cjs, so that every pen can be tapped (also in the right lane) and back and on really walk.
   Reads t1.cjs t2.cjs t3.cjs (same form as the versions in ../explore, see ../explore/render.cjs) and writes kit.css, kit.js, phone-1.html ... phone-3.html. */
const fs = require('fs'), path = require('path'), D = __dirname, out = path.resolve(process.argv[2] || path.join(D, 'out')), SN = JSON.parse(fs.readFileSync(path.join(D, '../explore/snap.json'), 'utf8')), F = require('../explore/facts.cjs'), only = (process.argv[3] || 't1,t2,t3').split(',');
fs.mkdirSync(out, { recursive: true });
const icons = SN.icons, extra = fs.readFileSync(path.join(D, '../explore/render.cjs'), 'utf8'), WARN = extra.match(/Object\.assign\(IC, (\{[^\n]*\})\);/)[1], MAP = extra.match(/const MAP = (\{[^\n]*?\});/)[1];
/* which case stands in which pen: the walk along lane A goes from easy to hard, the other lanes mix them */
const names = [...SN[2].stage.matchAll(/data-part="pen"[^>]*data-a="([A-Z]\d+)"/g)].map((m) => m[1]), ordA = [1, 2, 4, 3, 5, 6, 8, 7, 11, 10, 9, 12, 1, 2, 3], ordB = [1, 7, 4, 1, 9, 2, 8, 1, 11, 6, 10, 2, 5, 12, 1], num = (p) => +p.slice(1), CASE = Object.fromEntries(names.map((p) => [p, p[0] === 'A' ? ordA[num(p) - 1] : p[0] === 'B' ? ordB[num(p) - 1] : [1, 2, 1, 3, 5, 1, 8, 2][(num(p) * 3 + p.charCodeAt(0)) % 8]]));
const kit = `/* made by build.cjs */
${icons};Object.assign(IC, ${WARN});
const MAP = ${MAP}, FACTS = ${JSON.stringify(F)}, CASE = ${JSON.stringify(CASE)}, BAR = ${JSON.stringify(SN.bar)}, HEAD = ${JSON.stringify(SN[2].head.replace(/Service 1/g, 'Test room'))}, STAGE = ${JSON.stringify(SN[2].stage)};
const BASE = ${JSON.stringify(extra.match(/const BASE = `([\s\S]*?)`;/)[1].replace(/\\n/g, ' '))};
${fs.readFileSync(path.join(D, 'phone.js'), 'utf8')}`;
fs.writeFileSync(path.join(out, 'kit.js'), kit);
fs.writeFileSync(path.join(out, 'kit.css'), SN.css + fs.readFileSync(path.join(D, 'phone.css'), 'utf8'));
only.forEach((t, i) => { const src = fs.readFileSync(path.join(D, t + '.cjs'), 'utf8'); if (/require\(/.test(src)) throw new Error(t + ' uses require'); const m = require(path.join(D, t + '.cjs'));
  fs.writeFileSync(path.join(out, `phone-${i + 1}.html`), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${m.name}</title><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="kit.css"></head>
<body><script>window.DRAWER = (function (module) {
${src}
return module.exports; })({});</script><script src="kit.js"></script></body></html>`); });
console.log(only.map((t) => require(path.join(D, t + '.cjs')).name).join(' | '), '->', out, names.length, 'pens');
