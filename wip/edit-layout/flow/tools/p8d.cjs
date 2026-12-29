const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b, all]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = all ? s.split(a).join(b) : s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ui.js', [
  [`'np', 'newtype', 'edgroup',`, `'np', 'newtype', 'edgroup', 'edgrow',`],
  [`      if (at === 'edgroup') run('A', 'gstalls', 2);`, `      if (at === 'edgroup') run('A', 'gstalls', 2);
      if (at === 'edgrow') run('A', 'grow', 4);`],
  [`|| at === 'edgroup') { F.sel = { lane: 0, run: 0, jr:`, `|| at === 'edgroup' || at === 'edgrow') { F.sel = { lane: 0, run: 0, jr:`]
]);
edit('flow.ed.js', [[`    if (at === 'edgroup') F.sel = { lane: 0, run: 0, jr: 0 };`, `    if (at === 'edgroup' || at === 'edgrow') F.sel = { lane: 0, run: 0, jr: 0 };`]]);
edit('ActLayout3JS.dc.html', [[`"laysized"`, `"laysized", "layedgrow"`]]);
let b = fs.readFileSync(N + '/W_lay_edgroup.dc.html', 'utf8'); if (b.indexOf('start="layedgroup"') < 0) throw new Error('board'); fs.writeFileSync(N + '/W_lay_edgrow.dc.html', b.replace('start="layedgroup"', 'start="layedgrow"'));
console.log('ok');
