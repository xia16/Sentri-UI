// Copies layout.engine.js into the LAYOUT_ENGINE block of ActLayout3JS.dc.html (exports stripped, one IIFE).
// usage: node inline.cjs <dir>   (dir holds both files)   add --check to only compare
const fs = require('fs'), path = require('path');
const dir = process.argv[2], check = process.argv.includes('--check');
const eng = fs.readFileSync(path.join(dir, 'layout.engine.js'), 'utf8');
const names = [];
const body = eng.replace(/^export (const|function|let|class) ([A-Za-z_$][\w$]*)/gm, (m, k, n) => { names.push(n); return k + ' ' + n; });
const block = 'const LAYOUT_ENGINE = (function () {\n' + body.replace(/\s*$/, '') + '\n\n\nreturn { ' + names.join(', ') + ' };\n})();\n';
const pf = path.join(dir, 'ActLayout3JS.dc.html');
const page = fs.readFileSync(pf, 'utf8');
const a = page.indexOf('const LAYOUT_ENGINE = (function () {'), b = page.indexOf('const PIGS_MODULE = (function () {');
if (a < 0 || b < 0) { console.error('markers not found'); process.exit(2); }
const old = page.slice(a, b);
if (check) { console.log(old === block ? 'in sync' : 'DIFFERENT (' + old.length + ' vs ' + block.length + ')'); process.exit(old === block ? 0 : 1); }
fs.writeFileSync(pf, page.slice(0, a) + block + page.slice(b));
console.log('inlined ' + names.length + ' exports');
