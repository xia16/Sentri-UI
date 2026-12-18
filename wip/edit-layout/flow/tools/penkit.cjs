// builds the PEN_KIT block from PenTypes3D_ref and puts it in front of `class Component` of ActLayout3JS (idempotent)
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const ref = fs.readFileSync(path.join(dir, 'PenTypes3D_ref.dc.html'), 'utf8').split('\n');
const find = (re, from) => { for (let i = from || 0; i < ref.length; i++) if (re.test(ref[i])) return i; return -1; };
const a = find(/^function PenKit\(T\)/), b = find(/^  return \{ buildPen, M, isShared/, a) + 1;   // closing brace line after return
const c = find(/^const CR_R/), d = find(/^const FEED_LABEL/);
const kit = ref.slice(a, b + 1).join('\n');
const presets = ref.slice(c, d).join('\n');
const block = '// ---------- the pen models: one function per fitting, one buildPen(spec); the sixteen presets (from the last round\'s Pen types board) ----------\nconst PEN_KIT = (function () {\n' + kit + '\n' + presets + '\nconst mkSpec = (id, nid) => { const p = PRESETS.find((x) => x.id === id), sp = JSON.parse(JSON.stringify(p.spec)); sp.preset = id; sp.w = p.w; sp.l = p.l; let n = nid || 1; sp.feeders.forEach((f) => { f.id = \'f\' + (n++); }); sp.drinkers.forEach((x) => { x.id = \'d\' + (n++); }); return { spec: sp, nid: n }; };\nreturn { PenKit: PenKit, PRESETS: PRESETS, mkSpec: mkSpec };\n})();\n';
const pf = path.join(dir, 'ActLayout3JS.dc.html');
let page = fs.readFileSync(pf, 'utf8');
const s0 = page.indexOf('// ---------- the pen models:'), s1 = page.indexOf('class Component extends DCLogic {');
if (s1 < 0) { console.error('no class'); process.exit(2); }
if (s0 >= 0 && s0 < s1) page = page.slice(0, s0) + block + page.slice(s1); else page = page.slice(0, s1) + block + page.slice(s1);
fs.writeFileSync(pf, page);
console.log('penkit lines', kit.split('\n').length, 'presets lines', presets.split('\n').length);
