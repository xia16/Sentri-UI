const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ui.js', [
  [`const nw = F.newType && p.id === F.newType; return '<div ' + (pickM ? 'role="button" data-fl="np:pick:' + p.id + '"' : 'data-pre="' + p.id + '"') + '`, `const nw = F.newType && p.id === F.newType; return '<div data-hov="' + p.id + '" ' + (pickM ? 'role="button" data-fl="np:pick:' + p.id + '"' : 'data-pre="' + p.id + '"') + '`],
  [`return '<div role="button" data-fl="pickt:' + p.id + '" data-pre="' + p.id + '"`, `return '<div role="button" data-hov="' + p.id + '" data-fl="pickt:' + p.id + '" data-pre="' + p.id + '"`],
  [`const top = '<button type="button" data-fl="grp:' + k + '" aria-expanded`, `const top = '<button type="button" data-hov="' + esc(ru.type) + '" data-fl="grp:' + k + '" aria-expanded`],
  [`    if (this.flGhTick) this.flGhTick();\n`, `    if (this.flGhTick) this.flGhTick();\n    if (this.flHovBind) this.flHovBind();\n`]
]);
edit('flow.ed.js', [[`const tile = (p) => { const tu = this.flThumbUrl(p); return '<div role="button" data-fl="np:pick:' + p.id + '"`, `const tile = (p) => { const tu = this.flThumbUrl(p); return '<div role="button" data-hov="' + p.id + '" data-fl="np:pick:' + p.id + '"`]]);
console.log('ok');
