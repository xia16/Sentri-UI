// r9_view_patch.cjs: round 9, View. Puts the View work into a copy of the boards. Safe to run again (it never applies twice).
//   node tools/r9_view_patch.cjs <next dir> [<one dir> ...]
// For each dir:
//   1. pigs.module.js: the new pigs, copied in from flow/next unless the dir's own copy is already the new one and not older
//      view.r9.js: the same, for a dir with flow.ui.js (a "next" dir); other dirs get it pasted from flow/next's
//   2. ActLayout3JS.dc.html: its PIGS_MODULE block is rewritten from that pigs.module.js; view.r9.js is pasted between
//      "// VIEW-R9-BEGIN" and "// VIEW-R9-END" right after "// FLOW-UI-END" (flowui.cjs leaves it alone);
//      view.pens.js, view.devs.js and view.find.js follow it in the same block; all four, and the pigs, without comment lines and indentation (the canvas's size limit);
//      and six one-line hooks call it. Each hook is an exact text that must occur once (or is already there), else it stops.
// Run it after flowui.cjs / inline.cjs (they only rewrite their own blocks, so the order does not matter for them).
const fs = require('fs'), path = require('path');
const MINE = path.join(__dirname, '..', 'next'); // the working source; the r9/view/next scratch folder it came from is not in the repo
const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('usage: node tools/r9_view_patch.cjs <next dir> [<one dir> ...]'); process.exit(1); }

const HOOKS = [
  ['labels: the last pass hides what does not fit',
    "    const sel = {};\n    if (u.selKind === 'room') u.selIds.forEach((id) => { sel[id] = true; });\n    this.labels.forEach((L) => {\n      if (L.vis) {",
    "    if (this.vwDeclutter) this.vwDeclutter(cands, rectOf, u, roomView);\n    const sel = {};\n    if (u.selKind === 'room') u.selIds.forEach((id) => { sel[id] = true; });\n    this.labels.forEach((L) => {\n      if (L.vis) {"],
  ['labels: pen code stride with a little give',
    "          s = [1, 2, 5, 10, 25, 50].find((k) => k * pitch >= need) || 100;",
    "          s = this.vwStrideOf ? this.vwStrideOf(rm.id + ':' + ln.i + ':' + ru.k, pitch, need) : ([1, 2, 5, 10, 25, 50].find((k) => k * pitch >= need) || 100);"],
  ['models: the floor tint follows the tiles',
    "    if (this.flowOn(u) && rm.id === u.roomId && this.flDecoPaint) this.flDecoPaint(rm);",
    "    if (this.flowOn(u) && rm.id === u.roomId && this.flDecoPaint) this.flDecoPaint(rm);\n    if (this.vwKitPaint) this.vwKitPaint(rm);"],
  ['models: rise and fall with the zoom',
    "    this.renderer.render(this.scene, this.camera);\n    this.placeLabels();",
    "    if (this.vwTick) this.vwTick(u, dt);\n    this.renderer.render(this.scene, this.camera);\n    this.placeLabels();"],
  ['models: the hover frame sits on their floor',
    "    const y = this.Y.YF + 0.046, c = fr.children;",
    "    const y = this.Y.YF + 0.046 + (this.vwFy || 0), c = fr.children;"],
  ['models: the picked pens\' frames too',
    "y = this.Y.YF + 0.05, t = this.frameT || 0.06;",
    "y = this.Y.YF + 0.05 + (this.vwFy || 0), t = this.frameT || 0.06;"]
];

const count = (s, x) => { let n = 0, i = 0; for (;;) { i = s.indexOf(x, i); if (i < 0) return n; n++; i += x.length; } };
const lf = (s) => s.replace(/\r\n/g, '\n');

// comment lines and indentation stay in the source files
const lean = (s) => { if (/`/.test(s)) throw new Error('a template literal: its lines cannot be trimmed'); return s.replace(/ ?\/\* \([^*]*\) \*\/ ?/g, ' ').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/^\s+/, '')).filter(Boolean).join('\n'); };

function pigsBlock(src) {
  const body = lean(lf(src).replace(/^export (?=(function|const|let|class) )/gm, ''));
  const names = []; lf(src).replace(/^export (?:function|const|let|class) ([A-Za-z_$][\w$]*)/gm, (m, n) => { names.push(n); return m; });
  if (names.indexOf('pigKit') < 0) throw new Error('pigs.module.js has no pigKit');
  return 'const PIGS_MODULE = (function () {\n' + body.replace(/\s+$/, '') + '\n\n\nreturn { ' + names.join(', ') + ' };\n})();';
}

function patchDir(dir) {
  dir = path.resolve(dir);
  const page = path.join(dir, 'ActLayout3JS.dc.html');
  if (!fs.existsSync(page)) throw new Error('no ActLayout3JS.dc.html in ' + dir);
  // 1. the owned files
  const pigT = path.join(dir, 'pigs.module.js'), pigM = path.join(MINE, 'pigs.module.js');
  // a dir's own copy wins only when it is already the new module and not older than flow/next's
  const older = (t, m) => !fs.existsSync(t) || fs.statSync(t).mtimeMs < fs.statSync(m).mtimeMs;
  if (path.resolve(pigT) !== path.resolve(pigM) && (!(fs.existsSync(pigT) && /export function penFill\(/.test(fs.readFileSync(pigT, 'utf8'))) || older(pigT, pigM))) { fs.copyFileSync(pigM, pigT); console.log('  copied pigs.module.js'); }
  const vwT = path.join(dir, 'view.r9.js'), vwM = path.join(MINE, 'view.r9.js');
  if (fs.existsSync(path.join(dir, 'flow.ui.js')) && path.resolve(vwT) !== path.resolve(vwM) && older(vwT, vwM)) { fs.copyFileSync(vwM, vwT); console.log('  copied view.r9.js'); }
  const vwSrc = lean(lf(fs.readFileSync(fs.existsSync(vwT) ? vwT : vwM, 'utf8')) + '\n' + ['view.pens.js', 'view.devs.js', 'view.find.js'].map((f) => lf(fs.readFileSync(path.join(MINE, f), 'utf8'))).join('\n'));
  let s = fs.readFileSync(page, 'utf8');
  const crlf = /\r\n/.test(s.slice(0, 4000));
  s = lf(s);
  // 2a. PIGS_MODULE
  const a = s.indexOf('const PIGS_MODULE = (function () {\n'), endMark = '\n})();\nconst FARM_DOCS';
  if (a < 0 || count(s, 'const PIGS_MODULE = (function () {\n') !== 1) throw new Error('PIGS_MODULE block not found once');
  const b = s.indexOf(endMark, a);
  if (b < 0) throw new Error('PIGS_MODULE end not found');
  s = s.slice(0, a) + pigsBlock(fs.readFileSync(pigT, 'utf8')) + s.slice(b + '\n})();'.length);
  // 2b. the View block
  const B = '// VIEW-R9-BEGIN\n', E = '// VIEW-R9-END\n', F = '// FLOW-UI-END\n';
  const blk = B + vwSrc + '\n' + E;
  if (s.indexOf(B) >= 0) { const i = s.indexOf(B), j = s.indexOf(E, i); if (j < 0) throw new Error('VIEW-R9-END missing'); s = s.slice(0, i) + blk + s.slice(j + E.length); }
  else { if (count(s, F) !== 1) throw new Error('FLOW-UI-END not found once'); const i = s.indexOf(F) + F.length; s = s.slice(0, i) + blk + s.slice(i); }
  // 2c. the hooks (outside both blocks)
  let applied = 0, had = 0;
  HOOKS.forEach((h) => {
    const [what, from, to] = h;
    if (count(s, to) === 1) { had++; return; }
    const n = count(s, from);
    if (n !== 1) throw new Error('hook "' + what + '": the old text occurs ' + n + ' times');
    s = s.replace(from, () => to); applied++;
  });
  fs.writeFileSync(page, crlf ? s.replace(/\n/g, '\r\n') : s);
  console.log('patched', page, '(hooks applied ' + applied + ', already there ' + had + ')');
}

dirs.forEach((d) => { console.log(d); patchDir(d); });
