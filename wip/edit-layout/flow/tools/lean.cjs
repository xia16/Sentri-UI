// Writes the page that is shown, one/ActLayout3JS.dc.html, from the page that is edited, next/ActLayout3JS.dc.html: without comments, indentation and the spaces the language does not need.
// usage: node lean.cjs <from> <to>
// The canvas leaves a file over 2 MiB blank and says nothing. On 27 Dec 2026 the page was 1 KB under that, on 29 Dec 31 KB. A line break goes where it can mean nothing: after ; , { ( [ (up to 400 signs in one line,
// so an error still names a place that can be found). In the markup the blanks at the beginning of a line go: a break and blanks are one blank there. It stops when the markup has something in which they count.
// The script has no template literals and no strings over two lines; it stops when one comes in. The words and signs before and after are compared, so nothing but blanks and comments can go.
const fs = require('fs'), vm = require('vm'), [from, to] = process.argv.slice(2), s = fs.readFileSync(from, 'utf8');
const i = s.indexOf('>', s.indexOf('data-dc-script')) + 1, j = s.indexOf('</script>', i), js = s.slice(i, j);
const stop = (why, at) => { console.error('lean.cjs: ' + why + (at == null ? '' : ' near: ' + JSON.stringify(js.slice(at, at + 80)))); process.exit(2); };
const word = /[\w$\u0080-\uffff]/, BEFORE_RE = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof', 'yield', 'await']);
// the script as a list of tokens: [text, was there a line break before it, was there a blank before it]
function tokens(x) {
  const out = []; let k = 0, nl = false, sp = false, last = ''; const paren = []; let closed = false;
  const put = (t) => { out.push([t, nl, sp]); nl = sp = false; last = t; };
  while (k < x.length) {
    const c = x[k], d = x[k + 1];
    if (c === '\n') { nl = true; k++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { sp = true; k++; continue; }
    if (c === '/' && d === '/') { while (k < x.length && x[k] !== '\n') k++; continue; }
    if (c === '/' && d === '*') { const e = x.indexOf('*/', k + 2); if (e < 0) stop('a comment without an end', k); if (x.slice(k, e).includes('\n')) nl = true; sp = true; k = e + 2; continue; }
    if (c === '`') stop('the script has a template literal', k);
    if (c === "'" || c === '"') { let e = k + 1; while (x[e] !== c) { if (x[e] === '\\') e++; if (x[e] === '\n' || e >= x.length) stop('a string over two lines', k); e++; } put(x.slice(k, e + 1)); k = e + 1; continue; }
    // a slash starts a pattern where a value is due: after a sign, or after a word such as return; after ) only when that closed an if or a while
    if (c === '/' && (last === '' || (word.test(last[last.length - 1]) ? BEFORE_RE.has(last) : last === ')' ? closed : !/[\]}'"]$/.test(last) && !(last.length > 1 && last[0] === '/' && word.test('a'))))) {
      let e = k + 1, set = false; while (x[e] !== '/' || set) { if (x[e] === '\\') e++; else if (x[e] === '[') set = true; else if (x[e] === ']') set = false; if (x[e] === '\n' || e >= x.length) stop('a pattern without an end', k); e++; }
      e++; while (/[a-z]/.test(x[e] || '')) e++; put(x.slice(k, e)); last = ']'; k = e; continue;
    }
    if (word.test(c)) { let e = k; while (e < x.length && (word.test(x[e]) || (x[e] === '.' && /^\d[\d_]*$/.test(x.slice(k, e))) || (/[+-]/.test(x[e]) && /^[\d.]+[eE]$/.test(x.slice(k, e))))) e++; put(x.slice(k, e)); k = e; continue; }
    if (c === '(') paren.push(/^(if|while|for|with)$/.test(last)); if (c === ')') closed = paren.pop();
    put(c); k++;
  }
  return out;
}
const T = tokens(js); let code = '\n// Built by tools/lean.cjs from flow/next: edit the files there, a change in here is lost with the next build';
T.forEach(([t, nl, sp], n) => {
  if (nl && n && /^[;,{([]$/.test(T[n - 1][0]) && code.length - code.lastIndexOf('\n') < 400) { code += t; return; }
  if (nl || !n) { code += '\n' + t; return; }
  const p = T[n - 1][0], a = p[p.length - 1], b = t[0];
  // a blank stays between two words, and where two signs would become another one (+ +, - -, / /, a number and a dot)
  if (sp && ((word.test(a) && word.test(b)) || (a === b && /[+\-&|/<>=*?.]/.test(a)) || /^[+\-*/%&|^!=<>?.:]$/.test(p) && /^[+\-*/%&|^!=<>?.:]/.test(t) && !(p === ':' || p === '?' && t !== '.') || (/^\d/.test(p) && b === '.') || (a === '/' && word.test(b)))) code += ' ';
  code += t;
});
code += '\n';
const U = tokens(code); if (U.length !== T.length || U.some((u, n) => u[0] !== T[n][0] || (u[1] !== T[n][1] && n && !(T[n][1] && /^[;,{([]$/.test(T[n - 1][0]))))) stop('the shorter page does not say the same');
try { new vm.Script('(function(){' + code + '\n})'); } catch (e) { stop('the shorter page does not run: ' + e.message); }
const page = [s.slice(0, i), s.slice(j)].map((x) => { if (/<(pre|textarea)\b|white-space:\s*(pre|break-spaces)/i.test(x) || /="[^"]*\n[^"]*"/.test(x.replace(/>[^<]*</g, '><'))) stop('the markup has something in which blanks count'); return x.replace(/\n[ \t]+/g, '\n'); });
// Names that live inside one function are made short, by terser (it comes with the packages of this repository; run npm install): 135 KB. Names of methods, fields, classes and what stands at the top stay, and nothing is
// rewritten. Without terser the page is only longer, and the build says when it is over the limit.
let terser = null; try { terser = require('terser'); } catch (e) { console.log('lean: terser is not installed, the names inside functions stay long'); }
const done = (x) => { fs.writeFileSync(to, page[0] + x + page[1]); console.log('lean: ' + s.length + ' -> ' + (page[0].length + page[1].length + x.length)); };
if (!terser) done(code);
else terser.minify(code, { compress: false, mangle: true, keep_fnames: true, keep_classnames: true, ecma: 2020, parse: { bare_returns: true }, format: { max_line_len: 400, comments: false } })
  .then((r) => { new vm.Script('(function(){' + r.code + '\n})'); done(code.slice(0, code.indexOf('\n', 1) + 1) + r.code + '\n'); }).catch((e) => stop('terser: ' + e.message));
