// read-only: is the FLOW-UI block in the board the same as flow.ui.js + flow.deco.js + flow.ed.js?
const fs = require('fs'), path = require('path'); const dir = process.argv[2];
const s = fs.readFileSync(path.join(dir, 'ActLayout3JS.dc.html'), 'utf8');
const ui = ['flow.ui.js', 'flow.deco.js', 'flow.ed.js'].filter((f) => fs.existsSync(path.join(dir, f))).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const B = '// FLOW-UI-BEGIN\n', E = '\n// FLOW-UI-END\n'; const a = s.indexOf(B), b = s.indexOf(E, a);
const cur = s.slice(a + B.length, b);
console.log(cur === ui ? 'flow ui in sync' : 'flow ui OUT OF SYNC (' + cur.length + ' vs ' + ui.length + ')');
