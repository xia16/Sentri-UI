// Copies layout.engine.js into the LAYOUT_ENGINE block of ActLayout3JS.dc.html (exports stripped, one IIFE).
// usage: node inline.cjs <dir>   (dir holds both files)   add --check to only compare
const fs = require('fs'), path = require('path');
const dir = process.argv[2], check = process.argv.includes('--check');
const eng = fs.readFileSync(path.join(dir, 'layout.engine.js'), 'utf8');
const names = [];
const body = eng.replace(/^export (const|function|let|class) ([A-Za-z_$][\w$]*)/gm, (m, k, n) => { names.push(n); return k + ' ' + n; });
// (without its comment lines and indentation, as flowui.cjs does: the canvas shows no page over 2 MiB, and the source to read is layout.engine.js beside it)
if (/\\\r?\n/.test(body) || body.split('\n').some((l) => !/^\s*\/\//.test(l) && l.split('`').length % 2 === 0)) { console.error('layout.engine.js has a string over two lines: its indentation would be lost'); process.exit(2); }
const lean = body.replace(/^[ \t]*\/\/.*(\r?\n|$)/gm, '').replace(/ ?\/\* \([^*]*\) \*\/ ?/g, ' ').replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n').replace(/\s*$/, '');
const block = 'const LAYOUT_ENGINE = (function () {\n// Pasted in by tools/inline.cjs from layout.engine.js: edit that file, a change in here is lost with the next build\n' + lean + '\n\n\nreturn { ' + names.join(', ') + ' };\n})();\n';
const pf = path.join(dir, 'ActLayout3JS.dc.html');
const page = fs.readFileSync(pf, 'utf8');
const a = page.indexOf('const LAYOUT_ENGINE = (function () {'), b = page.indexOf('const PIGS_MODULE = (function () {');
if (a < 0 || b < 0) { console.error('markers not found'); process.exit(2); }
const old = page.slice(a, b);
if (check) { console.log(old === block ? 'in sync' : 'DIFFERENT (' + old.length + ' vs ' + block.length + ')'); process.exit(old === block ? 0 : 1); }
fs.writeFileSync(pf, page.slice(0, a) + block + page.slice(b));
console.log('inlined ' + names.length + ' exports');
